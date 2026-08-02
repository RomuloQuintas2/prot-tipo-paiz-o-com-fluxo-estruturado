"use client";

import { useEffect, useMemo, useState } from "react";
import { PLANS, PlanId } from "@/lib/plans";
import { daysAndYearsSince, slugify } from "@/lib/dateSince";
import type { FatherFormData } from "./PaizaoFlow";
import styles from "./FormScreen.module.css";

interface FormScreenProps {
  plan: PlanId;
  form: FatherFormData;
  onChangeForm: (form: FatherFormData) => void;
  onBack: () => void;
}

export default function FormScreen({ plan, form, onChangeForm, onBack }: FormScreenProps) {
  const currentPlan = PLANS[plan];
  const [photoFiles, setPhotoFiles] = useState<(File | null)[]>(() =>
    currentPlan.photoSlots.map(() => null),
  );
  const [photoPreviews, setPhotoPreviews] = useState<(string | null)[]>(() =>
    currentPlan.photoSlots.map(() => null),
  );
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    setPhotoFiles(currentPlan.photoSlots.map(() => null));
    setPhotoPreviews(currentPlan.photoSlots.map(() => null));
    setCarouselIndex(0);
  }, [currentPlan.photoSlots]);

  const hasCarousel = photoPreviews.length > 1;

  useEffect(() => {
    if (!hasCarousel) return;
    const id = setInterval(() => {
      setCarouselIndex((i) => (i + 1) % photoPreviews.length);
    }, 5000);
    return () => clearInterval(id);
  }, [hasCarousel, photoPreviews.length]);

  function set<K extends keyof FatherFormData>(key: K, value: FatherFormData[K]) {
    onChangeForm({ ...form, [key]: value });
  }

  function handlePhotoPick(index: number, file: File | null) {
    setPhotoFiles((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
    setPhotoPreviews((prev) => {
      const next = [...prev];
      const old = next[index];
      if (old) URL.revokeObjectURL(old);
      next[index] = file ? URL.createObjectURL(file) : null;
      return next;
    });
  }

  const now = Date.now();
  const { days: daysSince, years: yearsSince } = useMemo(
    () => daysAndYearsSince(form.birthDate, now),
    [form.birthDate, now],
  );

  const childDisplay = form.childName || "seu filho(a)";
  const fatherDisplay = form.fatherName || "Seu Pai";
  const messageDisplay = form.message || "Obrigado por tudo que você fez por mim, sempre.";
  const childSlug = slugify(form.childName || "seu-pai");
  const activePhoto = photoPreviews[Math.min(carouselIndex, photoPreviews.length - 1)];

  async function handleSubmit() {
    setSubmitError(null);

    const selectedPhotos = photoFiles.filter((f): f is File => f !== null);
    if (selectedPhotos.length === 0) {
      setSubmitError("Envie pelo menos 1 foto antes de continuar.");
      return;
    }
    if (!form.fatherName.trim()) {
      setSubmitError("Conta pra gente o nome do seu pai.");
      return;
    }
    if (!form.email.trim()) {
      setSubmitError("Precisamos do seu e-mail pra enviar a página e o QR Code.");
      return;
    }

    setSubmitting(true);
    try {
      const body = new FormData();
      body.set("plan", plan);
      body.set("fatherName", form.fatherName);
      body.set("childName", form.childName);
      body.set("birthDate", form.birthDate);
      body.set("message", form.message);
      body.set("musicLink", form.musicLink);
      body.set("email", form.email);
      selectedPhotos.forEach((file) => body.append("photos", file));

      const res = await fetch("/api/checkout", { method: "POST", body });
      const json = await res.json();

      if (!res.ok || !json.checkoutUrl) {
        throw new Error(json.error || "Não deu pra iniciar o pagamento. Tenta de novo.");
      }

      window.location.href = json.checkoutUrl;
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Algo deu errado. Tenta de novo.");
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.headerRow}>
          <button className={styles.backBtn} onClick={onBack} aria-label="Voltar">
            ←
          </button>
          <div className={styles.title}>Conte a história de vocês</div>
        </div>

        <div className={styles.planBadge}>Plano {currentPlan.label}</div>

        <div className={styles.field}>
          <label className={styles.labelBig} htmlFor="fatherName">
            Nome do seu pai
          </label>
          <input
            id="fatherName"
            className={styles.inputUnderline}
            value={form.fatherName}
            onChange={(e) => set("fatherName", e.target.value)}
            placeholder="Ex: Seu Roberto"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="childName">
            Seu nome
          </label>
          <input
            id="childName"
            className={styles.input}
            value={form.childName}
            onChange={(e) => set("childName", e.target.value)}
            placeholder="Quem está criando a página"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="email">
            Seu e-mail
          </label>
          <div className={styles.hint}>É pra onde mandamos a página e o QR Code depois do pagamento</div>
          <input
            id="email"
            type="email"
            className={styles.input}
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="voce@email.com"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="birthDate">
            Sua data de nascimento
          </label>
          <div className={styles.hint}>Usamos pra contar há quanto tempo você é filho(a) dele</div>
          <input
            id="birthDate"
            type="date"
            className={styles.input}
            value={form.birthDate}
            onChange={(e) => set("birthDate", e.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Fotos</label>
          <div className={styles.photoRow}>
            {currentPlan.photoSlots.map((slotLabel, i) => (
              <label className={styles.photoSlot} key={`${slotLabel}-${i}`}>
                {photoPreviews[i] ? (
                  <img src={photoPreviews[i] as string} alt={slotLabel} />
                ) : (
                  <>
                    <div className={styles.photoSlotIcon} />
                    <div className={styles.photoSlotLabel}>{slotLabel}</div>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className={styles.hiddenFileInput}
                  onChange={(e) => handlePhotoPick(i, e.target.files?.[0] ?? null)}
                />
              </label>
            ))}
          </div>
          <div className={styles.hint}>
            Deu erro ao enviar? Tenta trocar por uma foto em JPG ou PNG, ou escolher outra.
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="message">
            O que você quer agradecer
          </label>
          <textarea
            id="message"
            className={styles.textarea}
            rows={4}
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
            placeholder="Obrigado por sempre..."
          />
        </div>

        {currentPlan.hasMusic && (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="musicLink">
              Uma música (link do YouTube)
            </label>
            <input
              id="musicLink"
              className={styles.input}
              value={form.musicLink}
              onChange={(e) => set("musicLink", e.target.value)}
              placeholder="https://youtube.com/..."
            />
          </div>
        )}

        <div className={styles.previewSection}>
          <div className={styles.previewLabel}>Como vai ficar 👇</div>
          <div className={styles.previewCard}>
            <div className={styles.browserBar}>
              <div className={styles.browserDots}>
                <div className={styles.browserDot} style={{ background: "oklch(58% 0.2 25)" }} />
                <div className={styles.browserDot} style={{ background: "var(--yellow)" }} />
                <div className={styles.browserDot} style={{ background: "oklch(60% 0.13 150)" }} />
              </div>
              <div className={styles.browserUrl}>meupaizao.com/{childSlug}</div>
            </div>

            <div className={styles.previewTitle}>De {childDisplay} para meu Paizão</div>

            <div className={styles.carousel}>
              <div className={styles.carouselFrame}>
                {activePhoto ? (
                  <img src={activePhoto} alt="Prévia da foto" />
                ) : (
                  <div className={styles.carouselPlaceholder}>{currentPlan.photoSlots[Math.min(carouselIndex, currentPlan.photoSlots.length - 1)]}</div>
                )}
              </div>
              {hasCarousel && (
                <div className={styles.carouselDots}>
                  {photoPreviews.map((_, i) => (
                    <button
                      key={i}
                      className={styles.carouselDot}
                      style={{ background: i === carouselIndex ? "var(--yellow)" : "oklch(55% 0.02 259)" }}
                      onClick={() => setCarouselIndex(i)}
                      aria-label={`Ver foto ${i + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className={styles.previewFooter}>
              <div className={styles.previewFatherName}>{fatherDisplay}</div>
              <div className={styles.previewCounter}>
                há {daysSince} dias · {yearsSince} anos que você é meu pai
              </div>
            </div>
            <div className={styles.divider} />
            <div className={styles.previewMessage}>&ldquo;{messageDisplay}&rdquo;</div>
          </div>
        </div>

        {submitError && <div className={styles.errorMessage}>{submitError}</div>}

        <button className={styles.ctaPrimary} onClick={handleSubmit} disabled={submitting}>
          {submitting ? "Enviando..." : "Criar site"}
        </button>
      </div>
    </main>
  );
}
