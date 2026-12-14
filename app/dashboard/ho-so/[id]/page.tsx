import { canAccessOwned } from "@/lib/data-access";
import { notFound } from "next/navigation";
import { CertificateForm } from "@/components/CertificateForm";
import { getCertificate } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function EditCertificatePage({ params }: { params: { id: string } }) {
  const item = await getCertificate(Number(params.id));
  const user = getSession();
  if (!user || !item || !canAccessOwned(user, item.created_by)) notFound();
  return <CertificateForm key={item.id} initial={item} role={user?.role} />;
}
