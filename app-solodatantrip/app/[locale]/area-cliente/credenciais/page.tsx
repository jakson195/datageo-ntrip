import { redirect } from "next/navigation";
import { PageHeading } from "@/components/dashboard/page-heading";
import { RtkCredentialsPanel } from "@/components/dashboard/rtk-credentials-panel";
import { getSession } from "@/lib/auth";
import { findStoredUserById, userDtoToDashboardSession } from "@/lib/users-store";
import { syncCredentialsFromRtk } from "@/lib/rtk/sync-credentials";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export const metadata = {
  title: "Credenciais RTK | DATAGEONTRIP",
};

export default async function CredenciaisPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const stored = await findStoredUserById(session.id);
  // Confere com a RTKdata (fonte oficial) e corrige usuário/senha se divergirem.
  const synced = stored ? await syncCredentialsFromRtk(stored) : null;
  const user = synced ? userDtoToDashboardSession(synced) : session;

  return (
    <main className="flex-1 bg-[#f3f4f6] p-4 sm:p-8">
      <PageHeading
        title="Credenciais RTK"
        description="Copie usuário, senha e configuração do servidor para o seu equipamento."
      />
      <RtkCredentialsPanel user={user} />
    </main>
  );
}
