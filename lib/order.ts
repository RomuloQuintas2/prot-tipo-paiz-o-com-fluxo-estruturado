import { getSupabaseAdmin } from "./supabase";
import { planByDbValue } from "./plans";

const STORAGE_BUCKET = "meupaizao-fotos";
const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1h — a página é renderizada a cada acesso, então regenera sozinha

export interface PublicOrderData {
  slug: string;
  fatherName: string;
  senderName: string;
  message: string;
  musicUrl: string | null;
  birthDate: string | null;
  planLabel: string;
  photos: string[];
}

// Usado tanto pela página pública (app/p/[slug]/page.tsx) quanto pelo envio de e-mail —
// só retorna pedidos com status "pago" (evita expor dados de pedido pendente).
export async function getPublicOrder(slug: string): Promise<PublicOrderData | null> {
  const supabaseAdmin = getSupabaseAdmin();

  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("id,slug,status,plano,nome_pai,remetente,mensagem,musica_url,data_nascimento_filho")
    .eq("slug", slug)
    .eq("status", "pago")
    .single();

  if (error || !order) return null;

  const { data: photoRows } = await supabaseAdmin
    .from("order_photos")
    .select("url,ordem")
    .eq("order_id", order.id)
    .order("ordem", { ascending: true });

  const photos: string[] = [];
  for (const row of photoRows ?? []) {
    const { data: signed } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(row.url, SIGNED_URL_TTL_SECONDS);
    if (signed?.signedUrl) photos.push(signed.signedUrl);
  }

  const plan = planByDbValue(order.plano);

  return {
    slug: order.slug,
    fatherName: order.nome_pai,
    senderName: order.remetente || "seu filho(a)",
    message: order.mensagem || "Obrigado por tudo que você fez por mim, sempre.",
    musicUrl: order.musica_url,
    birthDate: order.data_nascimento_filho,
    planLabel: plan?.label ?? order.plano,
    photos,
  };
}
