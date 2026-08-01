const DIACRITICS_RE = new RegExp("[\\u0300-\\u036f]", "g");

function baseSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFD")
      .replace(DIACRITICS_RE, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "meu-pai"
  );
}

// Sufixo curto pra reduzir chance de colisão com o slug de outro pedido;
// a rota que insere no banco ainda trata violação de unicidade tentando de novo.
export function generateOrderSlug(fatherName: string): string {
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${baseSlug(fatherName)}-${suffix}`;
}
