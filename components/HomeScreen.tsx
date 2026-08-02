"use client";

import { useState } from "react";
import { Plan, PLANS, PlanId } from "@/lib/plans";
import { STEPS, FAQS } from "@/lib/content";
import { useCountdown } from "@/lib/useCountdown";
import styles from "./HomeScreen.module.css";

const LOGO_SRC = "/assets/logo-meu-paizao.png";
const HERO_PHONE_SRC = "/assets/hero-phone-mock-cropped.png";

interface HomeScreenProps {
  plan: PlanId;
  onSelectPlan: (plan: PlanId) => void;
  onStart: () => void;
}

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function HomeScreen({ plan, onSelectPlan, onStart }: HomeScreenProps) {
  const countdownUnits = useCountdown();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const currentPlan = PLANS[plan];

  function renderPlanFeatures(p: Plan) {
    return (
      <div className={styles.planFeatures}>
        {p.features.map((f) => (
          <div className={styles.planFeature} key={f}>
            <div className={styles.planFeatureDot} />
            {f}
          </div>
        ))}
      </div>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.heroGrid}>
          <div className={styles.heroContent}>
            <div className={styles.heroHeader}>
              <img src={LOGO_SRC} alt="Meu Paizão" className={styles.heroLogo} />
              <div className={styles.heroTitle}>
                O presente que
                <br />
                <span className={styles.highlight}>dura para sempre</span>
              </div>
            </div>
            <div className={styles.heroSubtitle}>
              O <span className={styles.highlight}>contador desde que você nasceu</span>, as fotos
              de vocês dois e tudo que quer agradecer — pronta em{" "}
              <span className={styles.highlight}>5 minutos</span>, com{" "}
              <span className={styles.highlight}>QR Code</span>.
            </div>
            <button className={styles.ctaPrimary} onClick={() => scrollToId("precos")}>
              Criar a página do meu pai
            </button>
          </div>

          <div className={styles.heroVisual}>
            <div className={styles.heroImageRow}>
              <img src={HERO_PHONE_SRC} alt="Mockup do celular" className={styles.heroImage} />
            </div>

            <div className={styles.countdown}>
              <div className={styles.countdownLabelRow}>
                <div className={styles.countdownDot} />
                <div className={styles.countdownLabel}>Faltam para o Dia dos Pais</div>
              </div>
              <div className={styles.countdownUnits} suppressHydrationWarning>
                {countdownUnits.map((u) => (
                  <div className={styles.countdownUnit} key={u.label}>
                    <div className={styles.countdownValue} suppressHydrationWarning>
                      {u.value}
                    </div>
                    <div className={styles.countdownUnitLabel}>{u.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div id="como-funciona" className={styles.section}>
          <div className={styles.sectionTitle}>Como fazer?</div>
          <div className={styles.stepsGrid}>
            {STEPS.map((step) => (
              <div className={styles.step} key={step.n}>
                <div className={styles.stepNumber}>{step.n}</div>
                <div className={styles.stepBody}>
                  <div className={styles.stepTitle}>{step.title}</div>
                  <div className={styles.stepDesc}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div id="precos" className={`${styles.section} ${styles.extraTopSpace}`}>
          <div className={styles.sectionTitle}>Preços</div>

          {/* Mobile: pill toggle + single highlighted card */}
          <div className={styles.pricingMobile}>
            <div className={styles.planToggle}>
              <button
                className={`${styles.planToggleBtn} ${plan === "annual" ? styles.active : ""}`}
                onClick={() => onSelectPlan("annual")}
              >
                1 ano
              </button>
              <button
                className={`${styles.planToggleBtn} ${plan === "forever" ? styles.active : ""}`}
                onClick={() => onSelectPlan("forever")}
              >
                Para sempre
              </button>
            </div>

            <div className={styles.planCard}>
              <div className={styles.planBadge}>Comece aqui</div>
              <div className={styles.planHeader}>
                <div className={styles.planLabel}>{currentPlan.label}</div>
                <div className={styles.planPrice}>{currentPlan.price}</div>
              </div>
              <div className={styles.planDuration}>{currentPlan.duration}</div>
              {renderPlanFeatures(currentPlan)}
              <button className={styles.ctaGold} onClick={onStart}>
                Criar a página do meu pai
              </button>
            </div>
          </div>

          {/* Desktop: both plans side by side */}
          <div className={styles.pricingDesktop}>
            {Object.values(PLANS).map((p) => {
              const selected = p.id === plan;
              return (
                <div
                  key={p.id}
                  className={`${styles.planCard} ${styles.planCardDesktop} ${
                    selected ? "" : styles.planCardMuted
                  }`}
                  onClick={() => onSelectPlan(p.id)}
                >
                  {selected && <div className={styles.planBadge}>Comece aqui</div>}
                  <div className={styles.planHeader}>
                    <div className={styles.planLabel}>{p.label}</div>
                    <div className={styles.planPrice}>{p.price}</div>
                  </div>
                  <div className={styles.planDuration}>{p.duration}</div>
                  {renderPlanFeatures(p)}
                  <button
                    className={styles.ctaGold}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPlan(p.id);
                      onStart();
                    }}
                  >
                    Criar a página do meu pai
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`${styles.faqSection} ${styles.extraTopSpace}`}>
          <div className={styles.sectionTitle}>Perguntas frequentes</div>
          {FAQS.map((faq, i) => {
            const isOpen = openFaq === i;
            return (
              <div className={styles.faqItem} key={faq.q}>
                <button
                  className={styles.faqQuestion}
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  aria-expanded={isOpen}
                >
                  <span className={styles.faqQuestionText}>{faq.q}</span>
                  <span
                    className={`${styles.faqToggleIcon} ${!isOpen ? styles.closed : ""}`}
                  />
                </button>
                {isOpen && <div className={styles.faqAnswer}>{faq.a}</div>}
              </div>
            );
          })}
        </div>

        <div className={`${styles.closingCard} ${styles.extraTopSpace}`}>
          <div className={styles.closingTitle}>Vamos fazer essa surpresa pro seu pai?</div>
          <div className={styles.closingSubtitle}>Demora menos de 5 minutos. É sério!</div>
          <button className={styles.ctaGold} style={{ width: "100%" }} onClick={() => scrollToId("precos")}>
            Criar a página do meu pai
          </button>
        </div>

        <div className={styles.footer}>
          <div className={styles.footerBrandRow}>
            <img src={LOGO_SRC} alt="Meu Paizão" className={styles.footerLogo} />
            <div className={styles.footerBrandName}>Meu Paizão</div>
          </div>
          <div className={styles.footerTagline}>
            Uma homenagem simples pra quem sempre esteve ali.
          </div>
          <div className={styles.footerCopyright}>
            Copyright © 2026 — Todos os direitos reservados
          </div>
        </div>
      </div>
    </main>
  );
}
