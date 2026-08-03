import { getPartnersWithStats } from "@/lib/partners";
import PartnersAdmin from "@/components/admin/PartnersAdmin";

export const dynamic = "force-dynamic";

export default async function AdminParceirosPage() {
  const partners = await getPartnersWithStats();
  return <PartnersAdmin partners={partners} />;
}
