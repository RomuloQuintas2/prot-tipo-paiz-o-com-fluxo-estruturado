// app/api/webhooks/mercadopago/route.ts
//
// Endpoint que o Mercado Pago chama quando um pagamento muda de status.
// A notificação só traz um `data.id` (id do pagamento) — buscamos os detalhes
// completos via API antes de decidir o que fazer.
//
// Segurança: validamos o header `x-signature` com o SDK oficial
// (WebhookSignatureValidator), usando o "assinatura secreta" configurado em
// Suas integrações > Webhooks no painel do Mercado Pago.

import { NextRequest, NextResponse } from 'next/server'
import { WebhookSignatureValidator, InvalidWebhookSignatureError } from 'mercadopago'
import { getSupabaseAdmin } from '@/lib/supabase'
import { planByDbValue } from '@/lib/plans'
import { sendConfirmationEmail } from '@/lib/email'
import { sendPurchaseEvent } from '@/lib/metaConversions'
import { getPaymentClient } from '@/lib/mercadopago'

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000

export async function POST(req: NextRequest) {
  try {
    return await handleWebhook(req)
  } catch (err) {
    console.error('[mercadopago-webhook] erro inesperado', err)
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}

async function handleWebhook(req: NextRequest) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET
  if (!secret) {
    console.error('[mercadopago-webhook] MERCADOPAGO_WEBHOOK_SECRET não configurada')
    return NextResponse.json({ error: 'webhook not configured' }, { status: 500 })
  }

  const dataId = req.nextUrl.searchParams.get('data.id')

  try {
    WebhookSignatureValidator.validate({
      xSignature: req.headers.get('x-signature'),
      xRequestId: req.headers.get('x-request-id'),
      dataId,
      secret,
    })
  } catch (err) {
    if (err instanceof InvalidWebhookSignatureError) {
      console.warn('[mercadopago-webhook] assinatura inválida', err.reason)
      return NextResponse.json({ error: 'invalid signature' }, { status: 401 })
    }
    throw err
  }

  const body = await req.json().catch(() => null)
  const type = body?.type as string | undefined

  // Só processamos notificações de pagamento — outros tipos (ex: "orders") ignoramos.
  if (type !== 'payment' || !dataId) {
    return NextResponse.json({ received: true })
  }

  const payment = await getPaymentClient().get({ id: dataId })
  const orderSlug = payment.external_reference

  if (!orderSlug) {
    console.error('[mercadopago-webhook] pagamento sem external_reference', payment.id)
    return NextResponse.json({ error: 'missing order reference' }, { status: 400 })
  }

  const supabaseAdmin = getSupabaseAdmin()

  if (payment.status === 'approved') {
    const { data: existingOrder, error: fetchError } = await supabaseAdmin
      .from('orders')
      .select('plano, partner_id, valor_centavos')
      .eq('slug', orderSlug)
      .single()

    if (fetchError || !existingOrder) {
      console.error('[mercadopago-webhook] pedido não encontrado', orderSlug, fetchError)
      return NextResponse.json({ error: 'order not found' }, { status: 404 })
    }

    const paidAt = new Date()
    const plan = planByDbValue(existingOrder.plano)
    // Plano "1 ano" expira 1 ano após o pagamento; "para sempre" fica null (vitalício).
    const expiraEm =
      plan?.id === 'annual' ? new Date(paidAt.getTime() + ONE_YEAR_MS).toISOString() : null

    const { data: order, error: updateError } = await supabaseAdmin
      .from('orders')
      .update({
        status: 'pago',
        paid_at: paidAt.toISOString(),
        expira_em: expiraEm,
        payment_id: String(payment.id ?? ''),
        payment_method_id: payment.payment_method_id ?? null,
      })
      .eq('slug', orderSlug)
      .select()
      .single()

    if (updateError) {
      console.error('[mercadopago-webhook] erro ao atualizar pedido', updateError)
      return NextResponse.json({ error: 'db update failed' }, { status: 500 })
    }

    try {
      await sendConfirmationEmail({
        toEmail: order.email_cliente,
        fatherName: order.nome_pai,
        slug: order.slug,
      })
    } catch (emailError) {
      // Não falha o webhook por causa do e-mail — o pedido já está marcado como pago.
      console.error('[mercadopago-webhook] erro ao enviar e-mail de confirmação', emailError)
    }

    if (existingOrder.partner_id) {
      await registerPartnerSale(supabaseAdmin, {
        partnerId: existingOrder.partner_id,
        orderId: order.id,
        valorVenda: existingOrder.valor_centavos,
      })
    }

    try {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
      await sendPurchaseEvent({
        slug: order.slug,
        valueCents: existingOrder.valor_centavos,
        customerEmail: order.email_cliente,
        eventSourceUrl: `${siteUrl}/p/${order.slug}`,
      })
    } catch (metaError) {
      // Não falha o webhook por causa do tracking — o pedido já está marcado como pago.
      console.error('[mercadopago-webhook] erro ao enviar evento pro Meta', metaError)
    }

    console.log(`[mercadopago-webhook] pedido ${orderSlug} marcado como pago`)
  } else if (payment.status === 'rejected' || payment.status === 'cancelled') {
    await supabaseAdmin
      .from('orders')
      .update({ status: 'cancelado', payment_id: String(payment.id ?? '') })
      .eq('slug', orderSlug)
  } else {
    console.log(`[mercadopago-webhook] pagamento ${payment.id} com status ${payment.status}, ignorando`)
  }

  return NextResponse.json({ received: true })
}

// `partner_sales.order_id` tem UNIQUE — se o Mercado Pago reenviar a mesma
// notificação (retry) a segunda inserção esbarra na constraint e é ignorada,
// evitando contar a mesma venda duas vezes pro parceiro.
async function registerPartnerSale(
  supabaseAdmin: ReturnType<typeof getSupabaseAdmin>,
  params: { partnerId: string; orderId: string; valorVenda: number },
) {
  const { data: partner, error: partnerError } = await supabaseAdmin
    .from('partners')
    .select('comissao_percentual')
    .eq('id', params.partnerId)
    .single()

  if (partnerError || !partner) {
    console.error('[mercadopago-webhook] parceiro não encontrado', params.partnerId, partnerError)
    return
  }

  const valorComissao = Math.round((params.valorVenda * partner.comissao_percentual) / 100)

  const { error: saleError } = await supabaseAdmin.from('partner_sales').insert({
    partner_id: params.partnerId,
    order_id: params.orderId,
    valor_venda: params.valorVenda,
    valor_comissao: valorComissao,
    status: 'PENDENTE',
  })

  // 23505 = unique_violation (venda já registrada nesse pedido) — não é erro.
  if (saleError && saleError.code !== '23505') {
    console.error('[mercadopago-webhook] erro ao registrar venda do parceiro', saleError)
  }
}
