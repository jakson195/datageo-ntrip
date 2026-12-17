import { redirect } from "next/navigation";
import { PageHeading } from "@/components/dashboard/page-heading";
import { RtkCredentialsPanel } from "@/components/dashboard/rtk-credentials-panel";
import { SubscriptionCard } from "@/components/dashboard/subscription-card";
import { getSession } from "@/lib/auth";
import { findStoredUserById, userDtoToDashboardSession } from "@/lib/users-store";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export const metadata = {
  title: "Painel | Datageo Ntrip",
};

export default async function AreaClienteHomePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  // O cookie guarda a senha mascarada; para exibir a senha real, lê do banco
  // (igual à página Credenciais RTK).
  const stored = await findStoredUserById(session.id);
  const user = stored ? userDtoToDashboardSession(stored) : session;

  return (
    <main className="flex-1 bg-[#f3f4f6] p-4 sm:p-8">
      <PageHeading
        title={`Olá, ${user.name.split(" ")[0]}`}
        description="Visão geral da sua conta RTK e assinatura."
      />
      <div className="space-y-6">
        <RtkCredentialsPanel user={user} />
        <SubscriptionCard subscription={user.subscription} />
      </div>
    </main>
  );
}
