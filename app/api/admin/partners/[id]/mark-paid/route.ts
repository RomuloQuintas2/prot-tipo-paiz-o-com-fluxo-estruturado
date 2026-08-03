// app/api/admin/partners/[id]/mark-paid/route.ts
//
// Marca todas as comissões PENDENTE de um parceiro como PAGO.
// Protegido pelo middleware (Basic Auth em /api/admin/*).

import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabaseAdmin = getSupabaseAdmin();

    const { error } = await supabaseAdmin
      .from("partner_sales")
      .update({ status: "PAGO" })
      .eq("partner_id", id)
      .eq("status", "PENDENTE");

    if (error) {
      console.error("[admin/partners/mark-paid] erro", error);
      return NextResponse.json({ error: "Falha ao marcar como pago" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/partners/mark-paid] erro inesperado", err);
    return NextResponse.json({ error: "Algo deu errado" }, { status: 500 });
  }
}
