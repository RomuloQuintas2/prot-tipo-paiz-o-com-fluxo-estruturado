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

        <div className={styles.title}>Muito obrigado!</div>
        <div className={styles.subtitle}>
          Assim que a gente confirmar seu pagamento, vamos te enviar por e-mail o link da página
          do seu pai e o QR Code, prontos pra imprimir ou compartilhar.
        </div>

        <div className={styles.actions}>
          <button className={styles.ctaGhost} onClick={onCreateAnother}>
            Criar outra página
          </button>
        </div>
      </div>
    </main>
  );
}
