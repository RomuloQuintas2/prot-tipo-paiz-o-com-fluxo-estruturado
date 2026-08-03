"use client";

import { useState } from "react";
import styles from "./PartnersAdmin.module.css";

interface PartnerFormProps {
  onCreated: () => void;
}

const EMPTY = { nome: "", instagram: "", codigo: "", pix: "", comissaoPercentual: "10" };

export default function PartnerForm({ onCreated }: PartnerFormProps) {
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof EMPTY>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit() {
    setError(null);

    if (!form.nome.trim()) return setError("Preenche o nome do parceiro.");
    if (!form.codigo.trim()) return setError("Preenche o código do parceiro.");

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: form.nome,
          instagram: form.instagram,
          codigo: form.codigo,
          pix: form.pix,
          comissaoPercentual: Number(form.comissaoPercentual),
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Não deu pra cadastrar o parceiro.");
      }

      setForm(EMPTY);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo deu errado.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.card}>
      <div className={styles.cardTitle}>Cadastrar parceiro</div>

      <div className={styles.formGrid}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="nome">
            Nome
          </label>
          <input
            id="nome"
            className={styles.input}
            value={form.nome}
            onChange={(e) => set("nome", e.target.value)}
            placeholder="Ana Silva"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="instagram">
            Instagram
          </label>
          <input
            id="instagram"
            className={styles.input}
            value={form.instagram}
            onChange={(e) => set("instagram", e.target.value)}
            placeholder="@ana"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="codigo">
            Código
          </label>
          <input
            id="codigo"
            className={styles.input}
            value={form.codigo}
            onChange={(e) => set("codigo", e.target.value.toLowerCase())}
            placeholder="ana"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="pix">
            PIX
          </label>
          <input
            id="pix"
            className={styles.input}
            value={form.pix}
            onChange={(e) => set("pix", e.target.value)}
            placeholder="chave pix"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="comissao">
            Comissão (%)
          </label>
          <input
            id="comissao"
            type="number"
            min="0"
            max="100"
            step="0.1"
            className={styles.input}
            value={form.comissaoPercentual}
            onChange={(e) => set("comissaoPercentual", e.target.value)}
          />
        </div>
      </div>

      {error && <div className={styles.errorMessage}>{error}</div>}

      <button className={styles.ctaGold} onClick={handleSubmit} disabled={submitting}>
        {submitting ? "Cadastrando..." : "Cadastrar Parceiro"}
      </button>
    </div>
  );
}
