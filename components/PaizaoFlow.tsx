"use client";

import { useCallback, useEffect, useState } from "react";
import { PlanId } from "@/lib/plans";
import HomeScreen from "./HomeScreen";
import FormScreen from "./FormScreen";
import ResultScreen from "./ResultScreen";
import MetaPurchaseTracker from "./MetaPurchaseTracker";

export type Screen = "home" | "form" | "result";

export interface FatherFormData {
  fatherName: string;
  childName: string;
  birthDate: string;
  message: string;
  musicLink: string;
  email: string;
}

const EMPTY_FORM: FatherFormData = {
  fatherName: "",
  childName: "",
  birthDate: "",
  message: "",
  musicLink: "",
  email: "",
};

export default function PaizaoFlow() {
  const [screen, setScreen] = useState<Screen>("home");
  const [plan, setPlan] = useState<PlanId>("forever");
  const [form, setForm] = useState<FatherFormData>(EMPTY_FORM);
  const [paidSlug, setPaidSlug] = useState<string | null>(null);

  // Volta do Mercado Pago: back_urls.success aponta pra "/?slug=...&pago=1".
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug");
    if (params.get("pago") === "1" && slug) {
      setPaidSlug(slug);
      setScreen("result");
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const goTo = useCallback((next: Screen) => {
    setScreen(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const reset = useCallback(() => {
    setForm(EMPTY_FORM);
    setPlan("forever");
    goTo("home");
  }, [goTo]);

  if (screen === "form") {
    return <FormScreen plan={plan} form={form} onChangeForm={setForm} onBack={() => goTo("home")} />;
  }

  if (screen === "result") {
    return (
      <>
        {paidSlug && <MetaPurchaseTracker slug={paidSlug} />}
        <ResultScreen onCreateAnother={reset} />
      </>
    );
  }

  return <HomeScreen plan={plan} onSelectPlan={setPlan} onStart={() => goTo("form")} />;
}
