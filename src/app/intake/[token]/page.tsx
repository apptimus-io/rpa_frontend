import { notFound } from "next/navigation";
import { PublicIntakeForm } from "@/components/intake/public-intake-form";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api";

export default async function IntakePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const response = await fetch(`${API_BASE_URL}/public/intake/${token}`, {
    cache: "no-store",
    headers: { accept: "application/json" }
  });
  if (!response.ok) notFound();
  const payload = await response.json() as { data: Parameters<typeof PublicIntakeForm>[0] };
  return <PublicIntakeForm token={token} customer={payload.data.customer} coverageType={payload.data.coverageType} template={payload.data.template} />;
}
