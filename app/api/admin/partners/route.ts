// app/api/admin/partners/route.ts
//
// Protegido pelo middleware (Basic Auth em /api/admin/*) — só o admin chega aqui.

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

function isValidCodigo(value: string): boolean {
  return /^[a-z0-9-]+$/.test(value);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const nome = String(body.nome ?? "").trim();
    const instagram = String(body.instagram ?? "").trim();
    const codigo = String(body.codigo ?? "")
      .trim()
      .toLowerCase();
    const pix = String(body.pix ?? "").trim();
    const comissaoPercentual = Number(body.comissaoPercentual);

    if (!nome) {
      return NextResponse.json({ error: "Nome é obrigatório" }, { status: 400 });
    }
    if (!codigo || !isValidCodigo(codigo)) {
      return NextResponse.json(
        { error: "Código deve ter só letras minúsculas, números e hífen" },
        { status: 400 },
      );
    }
    if (!Number.isFinite(comissaoPercentual) || comissaoPercentual <= 0 || comissaoPercentual > 100) {
      return NextResponse.json({ error: "Comissão deve ser entre 0 e 100%" }, { status: 400 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin.from("partners").insert({
      nome,
      instagram: instagram || null,
      codigo,
      pix: pix || null,
      comissao_percentual: comissaoPercentual,
    });

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "Já existe um parceiro com esse código" }, { status: 409 });
      }
      console.error("[admin/partners] erro ao criar parceiro", error);
      return NextResponse.json({ error: "Falha ao criar parceiro" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/partners] erro inesperado", err);
    return NextResponse.json({ error: "Algo deu errado" }, { status: 500 });
  }
}
