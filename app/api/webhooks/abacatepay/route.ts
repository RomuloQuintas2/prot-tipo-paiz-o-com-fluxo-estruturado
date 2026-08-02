// app/api/webhooks/abacatepay/route.ts
//
// Endpoint que a AbacatePay chama quando um evento de pagamento acontece.
//
// A AbacatePay usa duas camadas de verificação (docs.abacatepay.com/pages/webhooks):
//   1. Secret na query string, escolhido por você ao cadastrar o webhook no dashboard.
//      É a camada de autenticação de verdade — cadastre o endpoint como:
//        https://SEU_DOMINIO/api/webhooks/abacatepay?webhookSecret=<ABACATEPAY_WEBHOOK_SECRET>
//   2. Assinatura HMAC-SHA256 (base64) no header `X-Webhook-Signature`, calculada com uma
//      "chave pública" fixa que a AbacatePay publica na própria documentação — funciona mais
//      como checagem de integridade do corpo do que autenticação por conta.
//      Essa camada só é aplicada se ABACATEPAY_HMAC_PUBLIC_KEY estiver definida (ver TODO
//      abaixo); sem ela, a checagem da query string sozinha já barra chamadas não autorizadas.
//
// TODO antes de produção: abra https://docs.abacatepay.com/pages/webhooks, copie o valor
// exato da "Public HMAC key" mostrado lá e cole em ABACATEPAY_HMAC_PUBLIC_KEY (.env.local
// e Vercel) para habilitar a checagem de assinatura. Copiei o texto durante a pesquisa mas
// prefiro não fixar esse valor no código sem você conferir contra a doc oficial.

import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase'
import { planByDbValue } from '@/lib/plans'
import { sendConfirmationEmail } from '@/lib/email'

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000

const WEBHOOK_SECRET = process.env.ABACATEPAY_WEBHOOK_SECRET
const HMAC_PUBLIC_KEY = process.env.ABACATEPAY_HMAC_PUBLIC_KEY

const SIGNATURE_HEADER = 'x-webhook-signature'

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

function isQuerySecretValid(req: NextRequest): boolean {
  if (!WEBHOOK_SECRET) return false
  const provided = req.nextUrl.searchParams.get('webhookSecret')
  if (!provided) return false
  return safeEqual(provided, WEBHOOK_SECRET)
}

function isHmacSignatureValid(rawBody: string, signatureHeader: string | null): boolean {
  // Camada opcional: só valida se a chave pública tiver sido configurada.
  if (!HMAC_PUBLIC_KEY) return true
  if (!signatureHeader) return false

  const expected = createHmac('sha256', HMAC_PUBLIC_KEY).update(rawBody, 'utf8').digest('base64')
  return safeEqual(expected, signatureHeader)
}

export async function POST(req: NextRequest) {
  if (!WEBHOOK_SECRET) {
    console.error('[abacatepay-webhook] ABACATEPAY_WEBHOOK_SECRET não configurada')
    return NextResponse.json({ error: 'webhook not configured' }, { status: 500 })
  }

  if (!isQuerySecretValid(req)) {
    console.warn('[abacatepay-webhook] webhookSecret ausente ou inválido na query string')
    return NextResponse.json({ error: 'invalid webhook secret' }, { status: 401 })
  }

  const rawBody = await req.text()
  const signature = req.headers.get(SIGNATURE_HEADER)

  if (!isHmacSignatureValid(rawBody, signature)) {
    console.warn('[abacatepay-webhook] assinatura HMAC inválida ou ausente')
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 })
  }

  const payload = JSON.parse(rawBody)
  const event = payload.event as string
  const data = payload.data

  const supabaseAdmin = getSupabaseAdmin()

  switch (event) {
    case 'checkout.completed': {
      // Confirmado na doc: a AbacatePay ecoa o `externalId` que enviamos ao criar o
      // checkout (ver app/api/checkout/route.ts) — usamos ele pra achar o pedido.
      // `metadata.slug` fica como fallback caso algum evento não traga externalId.
      const orderSlug = data?.externalId ?? data?.metadata?.slug

      if (!orderSlug) {
        console.error('[abacatepay-webhook] checkout.completed sem referência de pedido', data)
        return NextResponse.json({ error: 'missing order reference' }, { status: 400 })
      }

      const { data: existingOrder, error: fetchError } = await supabaseAdmin
        .from('orders')
        .select('plano')
        .eq('slug', orderSlug)
        .single()

      if (fetchError || !existingOrder) {
        console.error('[abacatepay-webhook] pedido não encontrado', orderSlug, fetchError)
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
          abacatepay_checkout_id: data?.id ?? null,
        })
        .eq('slug', orderSlug)
        .select()
        .single()

      if (updateError) {
        console.error('[abacatepay-webhook] erro ao atualizar pedido', updateError)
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
        console.error('[abacatepay-webhook] erro ao enviar e-mail de confirmação', emailError)
      }

      console.log(`[abacatepay-webhook] pedido ${orderSlug} marcado como pago`)
      break
    }

    case 'checkout.refunded':
    case 'checkout.disputed':
    case 'checkout.lost': {
      const orderSlug = data?.externalId ?? data?.metadata?.slug
      if (orderSlug) {
        await supabaseAdmin.from('orders').update({ status: 'cancelado' }).eq('slug', orderSlug)
      }
      break
    }

    default:
      // Evento que não tratamos ainda — não é erro, só ignoramos.
      console.log(`[abacatepay-webhook] evento não tratado: ${event}`)
  }

  return NextResponse.json({ received: true })
}
