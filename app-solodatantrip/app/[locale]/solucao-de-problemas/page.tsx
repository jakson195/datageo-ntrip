import { ResourcePage } from "@/components/resource-page";

export const metadata = {
  title: "Solução de problemas NTRIP | DATAGEONTRIP",
  description: "Erros comuns ao conectar na correção RTK e como resolver: credenciais, Float, sem correção, mountpoint e mais.",
};

const problems = [
  {
    symptom: "Erro de autenticação (401, usuário ou senha inválidos)",
    fixes: [
      "Copie usuário e senha de novo em Área do cliente → Credenciais RTK, com o botão Copiar.",
      "Confira se não sobrou espaço no começo ou no fim ao colar.",
      "Veja se a licença está Ativa no Painel: trial vencido ou assinatura suspensa bloqueiam o acesso.",
    ],
  },
  {
    symptom: "Conecta, mas a correção não chega (solução fica em Single)",
    fixes: [
      "Ative o envio de posição NMEA GGA ao caster — o mountpoint SMART precisa dela.",
      "Confira se o receptor ou o celular tem internet de verdade (abra um site no celular).",
      "Verifique se o mountpoint está escrito exatamente SMART, em maiúsculas.",
    ],
  },
  {
    symptom: "Fica em Float e não chega ao FIX",
    fixes: [
      "Procure céu mais aberto: árvores, prédios e paredes atrapalham.",
      "Espere alguns minutos parado; a primeira fixação pode demorar mais.",
      "No mapa de cobertura, veja se o local está na área de 2 cm. Na de 10 cm o FIX pode não acontecer.",
      "Confira a idade da correção (age): se passar de alguns segundos, a internet está instável.",
    ],
  },
  {
    symptom: "Mountpoint não encontrado / lista de mountpoints vazia",
    fixes: [
      "Digite SMART manualmente no campo de mountpoint.",
      "Confira servidor caster.rtkdata.com e porta 2101.",
    ],
  },
  {
    symptom: "Não conecta em rede de empresa ou hotel",
    fixes: [
      "Algumas redes bloqueiam a porta 2101. Use a internet móvel do celular (roteador/hotspot).",
    ],
  },
  {
    symptom: "Conexão recusada com dois equipamentos ao mesmo tempo",
    fixes: [
      "Cada plano tem um número de conexões simultâneas (o Painel mostra em Fluxos simultâneos).",
      "Desconecte o outro equipamento ou fale com a gente para ampliar o plano.",
    ],
  },
  {
    symptom: "Coordenadas deslocadas em relação ao projeto",
    fixes: [
      "Confira o referencial do projeto e do software de campo.",
      "Use a variante de mountpoint do referencial certo (ex.: SMART_ITRF2020) ou fale com o suporte para orientação sobre SIRGAS2000.",
    ],
  },
  {
    symptom: "Drone DJI não ativa o RTK",
    fixes: [
      "Confirme que o controle está com internet antes de abrir a câmera.",
      "Em tipo de serviço, use Rede RTK personalizada (Custom Network RTK), não o serviço da DJI.",
      "Aguarde o status FIX antes de decolar.",
    ],
  },
];

export default function SolucaoDeProblemasPage() {
  return (
    <ResourcePage
      eyebrow="Solução de problemas"
      title="Algo não funcionou? Comece por aqui"
      intro="Os problemas mais comuns ao conectar na correção RTK e o que fazer em cada caso."
    >
      <div className="space-y-4">
        {problems.map((p) => (
          <details key={p.symptom} className="group rounded-2xl border border-card-border bg-card p-5">
            <summary className="cursor-pointer list-none font-semibold marker:hidden">
              <span className="mr-2 text-brand-geo group-open:hidden">+</span>
              <span className="mr-2 hidden text-brand-geo group-open:inline">−</span>
              {p.symptom}
            </summary>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
              {p.fixes.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </ResourcePage>
  );
}
