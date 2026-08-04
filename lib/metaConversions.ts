// lib/metaConversions.ts
//
// Envia o evento "Purchase" pro Meta via Conversions API (server-side), como
// reforço do Pixel client-side (que pode ser bloqueado por ad blocker ou
// perdido se o usuário fechar a aba antes de carregar). Usa o mesmo eventID
// (`pur_<slug>`) do disparo client-side em components/MetaPurchaseTracker.tsx
// pro Meta deduplicar os dois e não contar a venda em dobro.

import { createHash } from "crypto";

const GRAPH_API_VERSION = "v21.0";

function hashEmail(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export async function sendPurchaseEvent(params: {
  slug: string;
  valueCents: number;
  customerEmail: string;
  eventSourceUrl: string;
}): Promise<void> {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const accessToken = process.env.META_CONVERSIONS_API_TOKEN;

  if (!pixelId || !accessToken) {
    console.log("[meta-conversions] Pixel ID ou access token não configurados — pulando envio");
    return;
  }

  const payload = {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(Date.now() / 1000),
        event_id: `pur_${params.slug}`,
        event_source_url: params.eventSourceUrl,
        action_source: "website",
        user_data: {
          em: [hashEmail(params.customerEmail)],
        },
        custom_data: {
          value: params.valueCents / 100,
          currency: "BRL",
        },
      },
    ],
    ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
  };

  const res = await fetch(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/${pixelId}/events?access_token=${accessToken}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("[meta-conversions] falha ao enviar evento Purchase", res.status, body);
  }
}
