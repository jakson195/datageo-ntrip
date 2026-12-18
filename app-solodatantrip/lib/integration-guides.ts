/**
 * Central de Integração DATAGEONTRIP — guias de configuração NTRIP.
 * Conteúdo próprio; os dados de conexão são os da rede RTKdata usada pelo site.
 */

export const NTRIP_CONNECTION = {
  host: "caster.rtkdata.com",
  port: "2101",
  defaultMountpoint: "SMART",
  mountpoints: [
    { name: "SMART", note: "Padrão. Escolhe automaticamente a melhor base perto de você." },
    { name: "SMART_ITRF2020", note: "Mesma rede, com coordenadas no referencial ITRF2020." },
    { name: "SMART_ITRF2014", note: "Mesma rede, com coordenadas no referencial ITRF2014." },
    { name: "SMART_WGS84", note: "Mesma rede, com coordenadas em WGS84." },
  ],
} as const;

export type GuideStep = { title: string; text: string };

export type IntegrationGuide = {
  slug: string;
  title: string;
  short: string;
  devices: string[];
  intro: string;
  requirements: string[];
  steps: GuideStep[];
  tips: string[];
};

export const INTEGRATION_GUIDES: IntegrationGuide[] = [
  {
    slug: "emlid",
    title: "Emlid Reach + Emlid Flow",
    short: "Reach RS2+, RS3, RS4 e Reach RX configurados pelo app Emlid Flow.",
    devices: ["Reach RS2+", "Reach RS3", "Reach RS4", "Reach RX", "Emlid Flow (Android/iOS)"],
    intro:
      "Nos receptores Emlid a correção RTK é configurada no app Emlid Flow. O receptor pode receber a correção pela própria internet (chip ou Wi‑Fi) ou através do celular onde o Emlid Flow está aberto.",
    requirements: [
      "Credenciais ativas na Área do cliente (usuário e senha RTK).",
      "Internet no receptor (chip/Wi‑Fi) ou no celular conectado a ele.",
      "Emlid Flow atualizado e receptor com firmware recente.",
    ],
    steps: [
      {
        title: "Conecte o app ao receptor",
        text: "Abra o Emlid Flow, conecte-se ao seu Reach e aguarde a tela de status carregar.",
      },
      {
        title: "Abra a entrada de correções",
        text: "Vá em Configurações do receptor → Entrada de correções (Correction input) e escolha NTRIP.",
      },
      {
        title: "Preencha os dados de conexão",
        text: "Endereço: caster.rtkdata.com · Porta: 2101 · Usuário e senha: os da sua Área do cliente · Ponto de montagem (mountpoint): SMART.",
      },
      {
        title: "Escolha por onde chega a internet",
        text: "Se o receptor tiver chip ou Wi‑Fi, deixe a conexão no próprio receptor. Se não tiver (como o Reach RX), use a opção de receber as correções pelo celular no Emlid Flow e mantenha o app aberto.",
      },
      {
        title: "Salve e confira o FIX",
        text: "Salve e volte para a tela de status. Em poucos segundos a solução deve passar de Single/Float para FIX. A idade da correção (age of differential) deve ficar baixa, normalmente abaixo de 2–3 s.",
      },
    ],
    tips: [
      "Comece a coleta só depois do FIX estável por alguns segundos.",
      "Se ficar em Float por muito tempo, procure céu mais aberto e confira a máscara de elevação.",
      "O mountpoint SMART usa a posição que o receptor envia (GGA); o Emlid envia isso automaticamente.",
    ],
  },
  {
    slug: "dji",
    title: "DJI — drones com RTK",
    short: "Mavic 3 Enterprise, Matrice 300/350/4, Phantom 4 RTK e controles RC Plus/RC Pro.",
    devices: [
      "Mavic 3E / 3T / 3M (DJI Pilot 2)",
      "Matrice 300, 350 e série 4 (DJI Pilot 2)",
      "Phantom 4 RTK (GS RTK)",
      "Controles DJI RC Plus e RC Pro Enterprise",
    ],
    intro:
      "Nos drones DJI a correção vem pela opção de rede RTK personalizada (Custom Network RTK). O controle precisa de internet, que pode vir do Wi‑Fi do celular, de um roteador ou do dongle 4G da DJI.",
    requirements: [
      "Drone com módulo RTK instalado ou integrado.",
      "Internet no controle remoto (Wi‑Fi/hotspot ou dongle 4G DJI).",
      "Credenciais ativas na Área do cliente.",
    ],
    steps: [
      {
        title: "Conecte o controle à internet",
        text: "Ligue o hotspot do celular ou outro Wi‑Fi e conecte o controle remoto a ele antes de abrir a câmera.",
      },
      {
        title: "Abra as configurações de RTK",
        text: "No DJI Pilot 2, entre na visão de voo e abra as configurações do RTK (ícone RTK ou menu ··· → RTK). No Phantom 4 RTK, use o app GS RTK.",
      },
      {
        title: "Ative o RTK e escolha a rede personalizada",
        text: "Ative o posicionamento RTK e, em tipo de serviço, escolha Rede RTK personalizada (Custom Network RTK).",
      },
      {
        title: "Preencha os dados NTRIP",
        text: "Host: caster.rtkdata.com · Porta: 2101 · Conta e senha: as da Área do cliente · Mountpoint: SMART. Salve ou toque em Conectar.",
      },
      {
        title: "Aguarde o status FIX antes de decolar",
        text: "O status do RTK deve ficar FIX (verde). Só inicie a missão depois disso, para que as fotos saiam com posição RTK.",
      },
    ],
    tips: [
      "Se a conexão cair no ar, o drone segue o voo; verifique nos metadados se as fotos ficaram com RTK.",
      "Ative a opção de manter a precisão de posicionamento, quando existir, para evitar trocas de base no meio do voo.",
      "Em áreas sem sinal de celular, considere gravar logs para PPK.",
    ],
  },
  {
    slug: "android",
    title: "Coletoras e apps Android",
    short: "SW Maps, Lefebure NTRIP Client e outros apps com cliente NTRIP.",
    devices: ["SW Maps", "Lefebure NTRIP Client", "Mobile Topographer", "Field Genius e apps de GIS"],
    intro:
      "Receptores GNSS ligados por Bluetooth a um celular ou coletora Android recebem a correção por um app com cliente NTRIP. O app baixa a correção pela internet do aparelho e repassa ao receptor.",
    requirements: [
      "Receptor GNSS pareado por Bluetooth (ou USB) com o aparelho.",
      "Internet móvel ou Wi‑Fi no celular/coletora.",
      "Credenciais ativas na Área do cliente.",
    ],
    steps: [
      {
        title: "Conecte o receptor ao app",
        text: "Pareie o receptor no Bluetooth do Android e, no app, escolha esse receptor como fonte GNSS.",
      },
      {
        title: "Abra o cliente NTRIP",
        text: "No SW Maps: menu → Cliente NTRIP. No Lefebure: Configurações → NTRIP. Em outros apps, procure por NTRIP, CORS ou Correções.",
      },
      {
        title: "Preencha os dados",
        text: "Servidor/caster: caster.rtkdata.com · Porta: 2101 · Usuário e senha: os da Área do cliente · Mountpoint/stream: SMART.",
      },
      {
        title: "Ative o envio de posição (GGA)",
        text: "Marque a opção de enviar a posição NMEA GGA ao caster. O mountpoint SMART precisa dela para escolher a base mais próxima.",
      },
      {
        title: "Conecte e confira",
        text: "Toque em Conectar. O status do receptor deve passar a RTK Fixed (ou FIX) em alguns segundos.",
      },
    ],
    tips: [
      "Se o app pedir para escolher o mountpoint numa lista, use Obter lista/Sourcetable e selecione SMART.",
      "Desative a economia de bateria para o app, senão o Android pode cortar a conexão em segundo plano.",
    ],
  },
  {
    slug: "receptores-gnss",
    title: "Receptores GNSS de topografia",
    short: "CHC, Stonex, South, Trimble, Leica, Topcon, Hi-Target e similares.",
    devices: [
      "CHC (LandStar)",
      "Stonex (Cube-a)",
      "South (SurvStar)",
      "Trimble (Access)",
      "Leica (Captivate)",
      "Topcon (Magnet Field)",
      "Hi-Target (Hi-Survey)",
    ],
    intro:
      "Nos receptores de topografia a configuração é feita no software de campo da coletora, num perfil de Rover com link de dados pela internet (NTRIP/CORS). A internet pode vir do modem interno do receptor (chip) ou da coletora.",
    requirements: [
      "Coletora com o software de campo do fabricante.",
      "Internet no receptor (chip) ou na coletora.",
      "Credenciais ativas na Área do cliente.",
    ],
    steps: [
      {
        title: "Crie ou edite o perfil de Rover",
        text: "No software de campo, abra a configuração do Rover (ex.: Dispositivo → Rover, ou Estilo de levantamento → RTK).",
      },
      {
        title: "Escolha o link de dados pela internet",
        text: "Em Link de dados, selecione Rede/Internet via coletora (celular) ou via modem interno do receptor, com protocolo NTRIP (às vezes chamado CORS).",
      },
      {
        title: "Preencha os dados NTRIP",
        text: "Endereço/IP: caster.rtkdata.com · Porta: 2101 · Usuário e senha: os da Área do cliente.",
      },
      {
        title: "Selecione o mountpoint",
        text: "Toque em Obter/Atualizar lista de mountpoints e escolha SMART. Mantenha ativado o envio de GGA (posição) ao caster.",
      },
      {
        title: "Aplique e aguarde a solução Fixa",
        text: "Inicie o rover. A solução deve passar para Fixa (Fixed) em poucos segundos. Confira o PDOP e o número de satélites antes de medir.",
      },
    ],
    tips: [
      "Os nomes dos menus mudam entre marcas e versões; procure sempre por Rover, Link de dados e NTRIP/CORS.",
      "Use o mesmo referencial do projeto: se trabalhar num referencial específico, escolha a variante de mountpoint correspondente ou fale com o suporte.",
      "Redes corporativas às vezes bloqueiam a porta 2101; nesse caso use a internet do celular.",
    ],
  },
];

export function findGuide(slug: string): IntegrationGuide | undefined {
  return INTEGRATION_GUIDES.find((g) => g.slug === slug);
}
