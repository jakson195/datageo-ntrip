import { ClientPlaceholderPage } from "@/components/dashboard/client-placeholder-page";

export const metadata = { title: "Editar endereço | DATAGEONTRIP" };

export default function EnderecoPage() {
  return (
    <ClientPlaceholderPage
      title="Editar endereço"
      description="Atualize endereço de faturamento e correspondência."
    />
  );
}
