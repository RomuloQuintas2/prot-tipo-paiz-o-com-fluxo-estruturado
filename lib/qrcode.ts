import QRCode from "qrcode";

export async function generateQrCodePng(url: string): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: "png",
    width: 480,
    margin: 2,
    color: { dark: "#1d3a6e", light: "#ffffff" },
  });
}
