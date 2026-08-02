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

        <div className={styles.headerGroup}>
          <div className={styles.title}>Pagamento confirmado!</div>
          <div className={styles.thanks}>Muito obrigado por essa homenagem. 💙</div>
        </div>
        <div className={styles.subtitle}>
          Em instantes você recebe no seu e-mail o link da página do seu pai e o QR Code,
          prontos pra imprimir ou compartilhar essa surpresa.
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
