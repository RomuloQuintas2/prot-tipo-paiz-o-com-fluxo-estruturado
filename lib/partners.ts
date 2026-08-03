import { getSupabaseAdmin } from "./supabase";

export interface PartnerWithStats {
  id: string;
  nome: string;
  instagram: string | null;
  codigo: string;
  pix: string | null;
  comissaoPercentual: number;
  numeroVendas: number;
  valorTotalVendidoCentavos: number;
  comissaoPendenteCentavos: number;
  temPendencia: boolean;
}

export async function getPartnersWithStats(): Promise<PartnerWithStats[]> {
  const supabaseAdmin = getSupabaseAdmin();

  const { data: partners, error: partnersError } = await supabaseAdmin
    .from("partners")
    .select("id, nome, instagram, codigo, pix, comissao_percentual")
    .order("created_at", { ascending: false });

  if (partnersError || !partners) {
    console.error("[partners] erro ao listar parceiros", partnersError);
    return [];
  }

  const { data: sales } = await supabaseAdmin
    .from("partner_sales")
    .select("partner_id, valor_venda, valor_comissao, status");

  return partners.map((p) => {
    const partnerSales = (sales ?? []).filter((s) => s.partner_id === p.id);
    const valorTotalVendidoCentavos = partnerSales.reduce((sum, s) => sum + s.valor_venda, 0);
    const comissaoPendenteCentavos = partnerSales
      .filter((s) => s.status === "PENDENTE")
      .reduce((sum, s) => sum + s.valor_comissao, 0);

    return {
      id: p.id,
      nome: p.nome,
      instagram: p.instagram,
      codigo: p.codigo,
      pix: p.pix,
      comissaoPercentual: Number(p.comissao_percentual),
      numeroVendas: partnerSales.length,
      valorTotalVendidoCentavos,
      comissaoPendenteCentavos,
      temPendencia: comissaoPendenteCentavos > 0,
    };
  });
}
