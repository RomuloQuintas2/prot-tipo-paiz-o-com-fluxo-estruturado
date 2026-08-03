// app/api/checkout/route.ts
//
// Recebe o formulário preenchido (multipart/form-data), grava o pedido e as fotos
// no Supabase (status "pendente") e abre uma preference de pagamento no Mercado
// Pago. O front-end redireciona o navegador pro `checkoutUrl` retornado. Quando o
// pagamento é confirmado, quem atualiza o pedido pra "pago" é o webhook em
// app/api/webhooks/mercadopago/route.ts (usando o `external_reference` = slug).

import { NextRequest, NextResponse } from 'next/server'
import { PLANS, PlanId } from '@/lib/plans'
import { generateOrderSlug } from '@/lib/slug'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getPreferenceClient } from '@/lib/mercadopago'

const STORAGE_BUCKET = 'meupaizao-fotos'
const MAX_SLUG_ATTEMPTS = 5

function isValidPlanId(value: FormDataEntryValue | null): value is PlanId {
  return value === 'annual' || value === 'forever'
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export async function POST(req: NextRequest) {
  try {
    return await handleCheckout(req)
  } catch (err) {
    console.error('[checkout] erro inesperado', err)
    return NextResponse.json(
      { error: 'Algo deu errado do nosso lado. Tenta de novo em instantes.' },
      { status: 500 },
    )
  }
}

async function handleCheckout(req: NextRequest) {
  if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
    console.error('[checkout] MERCADOPAGO_ACCESS_TOKEN não configurada')
    return NextResponse.json(
      { error: 'Pagamento indisponível no momento. Tenta de novo em instantes.' },
      { status: 500 },
    )
  }

  const form = await req.formData()

  const planId = form.get('plan')
  if (!isValidPlanId(planId)) {
    return NextResponse.json({ error: 'plano inválido' }, { status: 400 })
  }
  const plan = PLANS[planId]

  const fatherName = String(form.get('fatherName') ?? '').trim()
  const childName = String(form.get('childName') ?? '').trim()
  const birthDate = String(form.get('birthDate') ?? '').trim()
  const message = String(form.get('message') ?? '').trim()
  const musicLink = String(form.get('musicLink') ?? '').trim()
  const email = String(form.get('email') ?? '').trim()

  if (!fatherName) {
    return NextResponse.json({ error: 'nome do pai é obrigatório' }, { status: 400 })
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'e-mail inválido' }, { status: 400 })
  }
  if (birthDate && !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    return NextResponse.json({ error: 'data de nascimento inválida' }, { status: 400 })
  }

  const photos = form.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0)
  if (photos.length === 0) {
    return NextResponse.json({ error: 'envie pelo menos 1 foto' }, { status: 400 })
  }
  if (photos.length > plan.photoSlots.length) {
    return NextResponse.json(
      { error: `o plano ${plan.label} aceita no máximo ${plan.photoSlots.length} foto(s)` },
      { status: 400 },
    )
  }

  const supabaseAdmin = getSupabaseAdmin()

  // Se o visitante chegou com ?ref=CODIGO (ver middleware.ts), atribui o
  // pedido ao parceiro correspondente. Código inválido/cookie ausente = null,
  // pedido segue normal sem afiliação.
  let partnerId: string | null = null
  const refCode = req.cookies.get('paizao_ref')?.value
  if (refCode) {
    const { data: partner } = await supabaseAdmin
      .from('partners')
      .select('id')
      .eq('codigo', refCode)
      .maybeSingle()
    partnerId = partner?.id ?? null
  }

  // 1. Cria o pedido (status "pendente"), tentando de novo se o slug colidir.
  let orderId: string | null = null
  let slug = ''
  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
    slug = generateOrderSlug(fatherName)
    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .insert({
        slug,
        plano: plan.dbValue,
        status: 'pendente',
        nome_pai: fatherName,
        remetente: childName || null,
        data_nascimento_filho: birthDate || null,
        mensagem: message || null,
        musica_url: plan.hasMusic && musicLink ? musicLink : null,
        email_cliente: email,
        valor_centavos: plan.priceCents,
        partner_id: partnerId,
      })
      .select('id')
      .single()

    if (!error && order) {
      orderId = order.id
      break
    }

    // 23505 = unique_violation (slug já existe) — tenta outro slug.
    if (error && error.code !== '23505') {
      console.error('[checkout] erro ao criar pedido', error)
      return NextResponse.json({ error: 'falha ao criar pedido' }, { status: 500 })
    }
  }

  if (!orderId) {
    console.error('[checkout] não foi possível gerar um slug único após várias tentativas')
    return NextResponse.json({ error: 'falha ao criar pedido' }, { status: 500 })
  }

  // 2. Sobe as fotos pro bucket privado e registra em order_photos.
  // `url` guarda o path dentro do bucket (não é pública) — gerar signed URL
  // sob demanda na hora de montar a página final / o e-mail.
  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i]
    const ext = photo.name.split('.').pop() || 'jpg'
    const path = `${orderId}/${i}.${ext}`

    const { error: uploadError } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .upload(path, photo, { contentType: photo.type || undefined, upsert: true })

    if (uploadError) {
      console.error('[checkout] erro ao subir foto', uploadError)
      return NextResponse.json({ error: 'falha ao enviar fotos' }, { status: 500 })
    }

    const { error: photoRowError } = await supabaseAdmin
      .from('order_photos')
      .insert({ order_id: orderId, url: path, ordem: i })

    if (photoRowError) {
      console.error('[checkout] erro ao registrar foto', photoRowError)
      return NextResponse.json({ error: 'falha ao enviar fotos' }, { status: 500 })
    }
  }

  // 3. Abre a preference de pagamento no Mercado Pago.
  const origin = req.nextUrl.origin
  const completionUrl = `${origin}/?slug=${slug}&pago=1`
  const isHttps = origin.startsWith('https://')

  try {
    const preference = await getPreferenceClient().create({
      body: {
        items: [
          {
            id: plan.id,
            title: `Meu Paizão — ${plan.label}`,
            quantity: 1,
            unit_price: plan.priceCents / 100,
            currency_id: 'BRL',
          },
        ],
        external_reference: slug,
        payer: { email },
        back_urls: {
          success: completionUrl,
          pending: completionUrl,
          failure: `${origin}/?voltou=1`,
        },
        // auto_return exige URL https — em dev local (http) deixamos o usuário
        // clicar pra voltar manualmente.
        ...(isHttps ? { auto_return: 'approved' } : {}),
        notification_url: `${origin}/api/webhooks/mercadopago`,
      },
    })

    const checkoutUrl = preference.init_point ?? preference.sandbox_init_point
    if (!checkoutUrl) {
      console.error('[checkout] preference sem init_point', preference)
      return NextResponse.json({ error: 'falha ao iniciar pagamento' }, { status: 502 })
    }

    return NextResponse.json({ checkoutUrl, slug })
  } catch (mpError) {
    console.error('[checkout] erro ao criar preference no Mercado Pago', mpError)
    return NextResponse.json({ error: 'falha ao iniciar pagamento' }, { status: 502 })
  }
}
