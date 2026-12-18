import Link from "next/link";
import { ResourcePage } from "@/components/resource-page";

export const metadata = {
  title: "Como começar | DATAGEONTRIP",
  description: "Do cadastro ao FIX RTK: os passos para começar a usar a correção NTRIP da DATAGEONTRIP.",
};

const steps = [
  {
    title: "Crie sua conta e ganhe o trial",
    text: "Cadastre-se com nome, e-mail e senha. O trial grátis de 30 dias é ativado na hora e o seu usuário e senha RTK aparecem na Área do cliente. Não pedimos cartão para o trial.",
    href: "/cadastro",
    cta: "Criar conta",
  },
  {
    title: "Confira a cobertura no seu local",
    text: "Abra o mapa e pesquise a cidade ou a área do trabalho. Nas áreas de 2 cm a precisão é centimétrica; nas de 10 cm, decimétrica.",
    href: "/cobertura",
    cta: "Abrir mapa",
  },
  {
    title: "Configure o equipamento",
    text: "Coloque servidor, porta, usuário, senha e mountpoint no seu receptor, drone ou app. A Central de Integração tem o passo a passo por marca.",
    href: "/integracao",
    cta: "Ver guias",
  },
  {
    title: "Valide o FIX em campo",
    text: "Vá para um local com céu aberto, conecte e aguarde a solução FIX. Meça um ponto conhecido para conferir a precisão antes do trabalho.",
    href: "/solucao-de-problemas",
    cta: "Se não fixar, veja as soluções",
  },
  {
    title: "Assine quando estiver pronto",
    text: "Escolha o plano mensal, trimestral ou anual e pague por PIX ou cartão na Área do cliente. Quem vem do trial continua com o mesmo usuário e senha.",
    href: "/area-cliente/assinatura",
    cta: "Ver planos",
  },
];

export default function ComoComecarPage() {
  return (
    <ResourcePage
      eyebrow="Como começar"
      title="Do cadastro ao FIX RTK em 5 passos"
      intro="Tudo o que você precisa para sair do zero e trabalhar com correção centimétrica — sem estação base própria."
    >
      <ol className="space-y-4">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-4 rounded-2xl border border-card-border bg-card p-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-geo/15 font-semibold text-brand-geo">
              {i + 1}
            </span>
            <div>
              <h2 className="font-semibold">{step.title}</h2>
              <p className="mt-1 text-sm text-muted">{step.text}</p>
              <Link href={step.href} className="mt-2 inline-block text-sm font-medium text-brand-geo hover:underline">
                {step.cta} →
              </Link>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-10 rounded-2xl border border-card-border bg-card p-6">
        <h2 className="text-lg font-semibold">O que você precisa ter</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Receptor GNSS, drone ou app com cliente NTRIP (RTCM 3.x).</li>
          <li>Internet no receptor ou no celular/coletora durante o trabalho.</li>
          <li>Céu aberto no ponto de medição para conseguir o FIX.</li>
        </ul>
      </section>
    </ResourcePage>
  );
}
