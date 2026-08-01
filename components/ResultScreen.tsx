"use client";

import styles from "./ResultScreen.module.css";

interface ResultScreenProps {
  onCreateAnother: () => void;
}

export default function ResultScreen({ onCreateAnother }: ResultScreenProps) {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.checkCircle}>
          <div className={styles.checkMark} />
        </div>

        <div className={styles.title}>Prontinho!</div>
        <div className={styles.subtitle}>
          A página do seu pai já foi enviada para o seu e-mail, com o QR Code pronto pra imprimir
          ou compartilhar.
        </div>

        <div className={styles.qrBox}>
          <div className={styles.qrLabel}>QR CODE</div>
        </div>

        <div className={styles.qrHint}>Escaneie ou envie o link direto pro seu pai.</div>

        <div className={styles.actions}>
          <button
            className={styles.ctaGold}
            disabled
            title="Disponível quando a geração real de QR Code estiver integrada"
          >
            Baixar QR Code
          </button>
          <button className={styles.ctaGhost} onClick={onCreateAnother}>
            Criar outra página
          </button>
        </div>
      </div>
    </main>
  );
}
