"use client";

import { useRouter } from "next/navigation";
import type { PartnerWithStats } from "@/lib/partners";
import PartnerForm from "./PartnerForm";
import PartnersTable from "./PartnersTable";
import styles from "./PartnersAdmin.module.css";

interface PartnersAdminProps {
  partners: PartnerWithStats[];
}

export default function PartnersAdmin({ partners }: PartnersAdminProps) {
  const router = useRouter();

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.title}>Parceiros</div>

        <PartnerForm onCreated={() => router.refresh()} />

        <div className={styles.card}>
          <div className={styles.cardTitle}>Parceiros cadastrados</div>
          <PartnersTable partners={partners} onChanged={() => router.refresh()} />
        </div>
      </div>
    </main>
  );
}
