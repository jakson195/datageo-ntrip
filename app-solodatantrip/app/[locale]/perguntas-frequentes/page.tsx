import { ResourcePage } from "@/components/resource-page";

export const metadata = {
  title: "Perguntas frequentes | DATAGEONTRIP",
  description: "Dúvidas sobre correção RTK, precisão, cobertura, trial, pagamento e equipamentos compatíveis.",
};

const groups = [
  {
    title: "Serviço",
    items: [
      {
        q: "O que é a correção RTK via NTRIP?",
        a: "É um fluxo de correções enviado pela internet ao seu receptor GNSS. Com ele, a precisão passa de alguns metros para poucos centímetros, sem precisar montar uma base própria.",
      },
      {
        q: "Qual precisão vou ter?",
        a: "Nas áreas de 2 cm do mapa de cobertura, precisão centimétrica com solução FIX. Nas áreas de 10 cm, precisão decimétrica. O resultado também depende do receptor e do céu no local.",
      },
      {
        q: "Funciona no meu equipamento?",
        a: "Funciona em qualquer receptor, drone ou app com cliente NTRIP e correções RTCM 3.x. Veja os guias da Central de Integração.",
      },
      {
        q: "Quanta internet consome?",
        a: "Pouco: a correção usa poucos megabytes por hora. Um plano de dados comum de celular costuma bastar.",
      },
      {
        q: "Em qual referencial vêm as coordenadas?",
        a: "O mountpoint SMART é o padrão. Há variantes em ITRF2020, ITRF2014 e WGS84. Para trabalhos em SIRGAS2000, fale com o suporte.",
      },
    ],
  },
  {
    title: "Conta e trial",
    items: [
      {
        q: "Como funciona o trial grátis?",
        a: "São 30 dias com 1 conexão, ativados no cadastro, sem cartão. Cada e-mail pode usar o trial uma vez.",
      },
      {
        q: "Onde encontro meu usuário e senha RTK?",
        a: "Na Área do cliente, em Credenciais RTK. Use o botão Copiar para não errar ao digitar.",
      },
      {
        q: "Posso trocar meu usuário ou senha RTK?",
        a: "As credenciais são geradas na criação da licença e não podem ser trocadas pelo site. Se precisar, fale com o suporte.",
      },
      {
        q: "Posso usar em dois equipamentos ao mesmo tempo?",
        a: "Depende do número de conexões simultâneas do seu plano, mostrado no Painel. Para mais equipamentos, fale com a gente.",
      },
    ],
  },
  {
    title: "Pagamento",
    items: [
      {
        q: "Quais formas de pagamento?",
        a: "PIX e cartão de crédito, pela Área do cliente, processados pelo Mercado Pago.",
      },
      {
        q: "Quando a licença é liberada depois do pagamento?",
        a: "Assim que o pagamento é aprovado — no PIX, normalmente em poucos segundos.",
      },
      {
        q: "Se eu vier do trial, minhas credenciais mudam?",
        a: "Não. Ao assinar, o trial vira licença paga com o mesmo usuário e senha.",
      },
      {
        q: "Como renovo ou cancelo?",
        a: "Em Área do cliente → Comprar assinatura. Ao renovar, o novo período é somado à sua licença.",
      },
    ],
  },
];

export default function PerguntasFrequentesPage() {
  return (
    <ResourcePage
      eyebrow="Perguntas frequentes"
      title="Dúvidas comuns sobre a DATAGEONTRIP"
      intro="Serviço, conta, trial e pagamento — respostas rápidas para as perguntas que mais recebemos."
    >
      <div className="space-y-10">
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="text-xl font-bold">{g.title}</h2>
            <div className="mt-4 space-y-3">
              {g.items.map((item) => (
                <details key={item.q} className="group rounded-2xl border border-card-border bg-card p-5">
                  <summary className="cursor-pointer list-none font-semibold marker:hidden">
                    <span className="mr-2 text-brand-geo group-open:hidden">+</span>
                    <span className="mr-2 hidden text-brand-geo group-open:inline">−</span>
                    {item.q}
                  </summary>
                  <p className="mt-3 text-sm text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </ResourcePage>
  );
}
