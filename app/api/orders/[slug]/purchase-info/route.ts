// app/api/orders/[slug]/purchase-info/route.ts
//
// Endpoint mínimo consumido pelo Pixel do Meta na tela de conclusão pra disparar
// o evento "Purchase" com o valor real da venda. Só devolve dado de pedido pago
// (nunca de pendente/cancelado) e nada além do necessário pro evento — sem nome,
// e-mail, mensagem ou fotos.

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!slug) {
    return NextResponse.json({ error: "missing slug" }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("valor_centavos")
    .eq("slug", slug)
    .eq("status", "pago")
    .single();

  if (error || !order) {
    return NextResponse.json({ error: "order not found" }, { status: 404 });
  }

  return NextResponse.json({
    value: order.valor_centavos / 100,
    currency: "BRL",
  });
}
