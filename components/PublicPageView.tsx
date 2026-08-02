"use client";

import { useEffect, useState } from "react";
import { extractYoutubeId } from "@/lib/youtube";
import styles from "./PublicPageView.module.css";

const LOGO_SRC = "/assets/logo-meu-paizao.png";

interface PublicPageViewProps {
  fatherName: string;
  senderName: string;
  message: string;
  musicUrl: string | null;
  photos: string[];
  daysSince: number;
  yearsSince: number;
  hasBirthDate: boolean;
}

export default function PublicPageView({
  fatherName,
  senderName,
  message,
  musicUrl,
  photos,
  daysSince,
  yearsSince,
  hasBirthDate,
}: PublicPageViewProps) {
  const [index, setIndex] = useState(0);
  const hasCarousel = photos.length > 1;

  useEffect(() => {
    if (!hasCarousel) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % photos.length), 5000);
    return () => clearInterval(id);
  }, [hasCarousel, photos.length]);

  const youtubeId = musicUrl ? extractYoutubeId(musicUrl) : null;

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <img src={LOGO_SRC} alt="Meu Paizão" className={styles.logo} />

        <div className={styles.title}>
          De {senderName} para <span className={styles.highlight}>meu Paizão</span>
        </div>

        <div className={styles.photoFrame}>
          {photos.length > 0 ? (
            <img src={photos[index]} alt={fatherName} className={styles.photo} />
          ) : (
            <div className={styles.photoPlaceholder}>💙</div>
          )}
        </div>

        {hasCarousel && (
          <div className={styles.dots}>
            {photos.map((_, i) => (
              <button
                key={i}
                className={styles.dot}
                style={{ background: i === index ? "var(--yellow)" : "oklch(55% 0.02 259)" }}
                onClick={() => setIndex(i)}
                aria-label={`Ver foto ${i + 1}`}
              />
            ))}
          </div>
        )}

        <div className={styles.fatherName}>{fatherName}</div>
        {hasBirthDate && (
          <div className={styles.counter}>
            há {daysSince} dias · {yearsSince} anos que você é meu pai
          </div>
        )}

        <div className={styles.divider} />

        <div className={styles.message}>&ldquo;{message}&rdquo;</div>

        {youtubeId && (
          <div className={styles.musicWrapper}>
            <iframe
              className={styles.musicFrame}
              src={`https://www.youtube.com/embed/${youtubeId}`}
              title="Música"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        <div className={styles.footer}>
          <img src={LOGO_SRC} alt="Meu Paizão" className={styles.footerLogo} />
          <div className={styles.footerText}>Feito com carinho em Meu Paizão</div>
        </div>
      </div>
    </main>
  );
}
