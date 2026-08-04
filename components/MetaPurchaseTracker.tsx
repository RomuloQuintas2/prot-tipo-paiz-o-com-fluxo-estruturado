"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

interface MetaPurchaseTrackerProps {
  slug: string;
}

// Dispara o evento "Purchase" do Pixel na tela de conclusão. O valor vem sempre
// do backend (nunca de query params) pra não poder ser forjado, e usa um
// eventID estável (pur_<slug>) pra deduplicar com o evento equivalente disparado
// pela Conversions API no webhook do Mercado Pago — ver lib/metaConversions.ts.
export default function MetaPurchaseTracker({ slug }: MetaPurchaseTrackerProps) {
  useEffect(() => {
    if (!slug) return;

    const dedupeKey = `meta_purchase_tracked_${slug}`;
    if (sessionStorage.getItem(dedupeKey)) return;

    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`/api/orders/${slug}/purchase-info`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !window.fbq) return;

        window.fbq(
          "track",
          "Purchase",
          { value: data.value, currency: data.currency },
          { eventID: `pur_${slug}` },
        );
        sessionStorage.setItem(dedupeKey, "1");
      } catch (err) {
        console.error("[meta-pixel] falha ao rastrear Purchase", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  return null;
}
