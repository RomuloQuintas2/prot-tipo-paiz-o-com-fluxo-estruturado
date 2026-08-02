import { Resend } from "resend";
import { generateQrCodePng } from "./qrcode";

function buildHtml(fatherName: string, pageUrl: string): string {
  return `
  <div style="background:#1d3a6e;padding:40px 20px;font-family:sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#254a8a;border-radius:18px;padding:32px 28px;text-align:center;">
      <div style="font-size:22px;font-weight:700;color:#ffffff;margin-bottom:8px;">
        A página do ${fatherName} está pronta! 🎉
      </div>
      <p style="font-size:15px;line-height:1.6;color:#d7e0f5;margin:0 0 24px;">
        Seu pagamento foi confirmado. Segue o link da página e o QR Code (em anexo) prontos
        pra imprimir ou compartilhar direto com ele.
      </p>
      <a href="${pageUrl}"
         style="display:inline-block;background:#fcd520;color:#1d2a4a;font-weight:800;
                padding:14px 28px;border-radius:14px;text-decoration:none;font-size:15px;">
        Ver a página
      </a>
      <p style="font-size:12px;color:#9fb0d8;margin-top:24px;word-break:break-all;">
        ${pageUrl}
      </p>
    </div>
    <p style="text-align:center;font-size:11px;color:#9fb0d8;margin-top:20px;">
      Meu Paizão — uma homenagem simples pra quem sempre esteve ali.
    </p>
  </div>`;
}

export async function sendConfirmationEmail(params: {
  toEmail: string;
  fatherName: string;
  slug: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[email] RESEND_API_KEY não configurada — pulando envio");
    return;
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const pageUrl = `${siteUrl}/p/${params.slug}`;
  const qrPng = await generateQrCodePng(pageUrl);

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM || "Meu Paizão <onboarding@resend.dev>",
    to: params.toEmail,
    subject: `A página do ${params.fatherName} já está pronta! 🎉`,
    html: buildHtml(params.fatherName, pageUrl),
    attachments: [{ filename: "qrcode-meu-paizao.png", content: qrPng }],
  });

  if (error) {
    console.error("[email] falha ao enviar e-mail de confirmação", error);
  }
}
