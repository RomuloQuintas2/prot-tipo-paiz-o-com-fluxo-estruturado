import type { Metadata } from "next";
import { getPublicOrder } from "@/lib/order";
import { daysAndYearsSince } from "@/lib/dateSince";
import PublicPageView from "@/components/PublicPageView";
import styles from "./page.module.css";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const order = await getPublicOrder(slug);
  if (!order) return { title: "Página não encontrada — Meu Paizão" };
  return {
    title: `Para ${order.fatherName} — Meu Paizão`,
    description: `Uma homenagem de ${order.senderName} para ${order.fatherName}.`,
  };
}

export default async function PublicOrderPage({ params }: PageProps) {
  const { slug } = await params;
  const order = await getPublicOrder(slug);

  if (!order) {
    return (
      <main className={styles.notFoundPage}>
        <div className={styles.notFoundTitle}>Página não encontrada</div>
        <div className={styles.notFoundText}>
          Esse link não existe ou o pagamento ainda não foi confirmado.
        </div>
      </main>
    );
  }

  const { days: daysSince, years: yearsSince } = daysAndYearsSince(
    order.birthDate ?? "",
    Date.now(),
  );

  return (
    <PublicPageView
      fatherName={order.fatherName}
      senderName={order.senderName}
      message={order.message}
      musicUrl={order.musicUrl}
      photos={order.photos}
      daysSince={daysSince}
      yearsSince={yearsSince}
      hasBirthDate={Boolean(order.birthDate)}
    />
  );
}
