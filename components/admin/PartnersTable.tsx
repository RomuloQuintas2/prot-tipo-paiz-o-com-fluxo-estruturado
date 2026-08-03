"use client";

import { useState } from "react";
import type { PartnerWithStats } from "@/lib/partners";
import { formatBRL } from "@/lib/format";
import styles from "./PartnersAdmin.module.css";

interface PartnersTableProps {
  partners: PartnerWithStats[];
  onChanged: () => void;
}

export default function PartnersTable({ partners, onChanged }: PartnersTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function linkFor(codigo: string): string {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/?ref=${codigo}`;
  }

  async function copyLink(partner: PartnerWithStats) {
    await navigator.clipboard.writeText(linkFor(partner.codigo));
    setCopiedId(partner.id);
    setTimeout(() => setCopiedId((id) => (id === partner.id ? null : id)), 2000);
  }

  async function markAsPaid(partner: PartnerWithStats) {
    setError(null);
    setPayingId(partner.id);
    try {
      const res = await fetch(`/api/admin/partners/${partner.id}/mark-paid`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Falha ao marcar como pago.");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo deu errado.");
    } finally {
      setPayingId(null);
    }
  }

  if (partners.length === 0) {
    return <div className={styles.emptyState}>Nenhum parceiro cadastrado ainda.</div>;
  }

  return (
    <div>
      {error && <div className={styles.errorMessage}>{error}</div>}
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Instagram</th>
              <th>Código</th>
              <th>Link</th>
              <th>Vendas</th>
              <th>Total vendido</th>
              <th>Comissão pendente</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {partners.map((p) => (
              <tr key={p.id}>
                <td>{p.nome}</td>
                <td>{p.instagram || "—"}</td>
                <td>{p.codigo}</td>
                <td>
                  <button className={styles.ctaGhost} onClick={() => copyLink(p)}>
                    {copiedId === p.id ? "Copiado!" : "Copiar Link"}
                  </button>
                </td>
                <td>{p.numeroVendas}</td>
                <td>{formatBRL(p.valorTotalVendidoCentavos)}</td>
                <td>{formatBRL(p.comissaoPendenteCentavos)}</td>
                <td>
                  <span className={`${styles.badge} ${p.temPendencia ? styles.badgePendente : styles.badgeEmDia}`}>
                    {p.temPendencia ? "Pendente" : "Em dia"}
                  </span>
                </td>
                <td>
                  <button
                    className={styles.ctaGhost}
                    onClick={() => markAsPaid(p)}
                    disabled={!p.temPendencia || payingId === p.id}
                  >
                    {payingId === p.id ? "Marcando..." : "Marcar como Pago"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
