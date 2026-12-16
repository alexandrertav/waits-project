import type { Category, Part, PartId } from './component-catalog.ts';

export type PartText = Pick<Part, 'name' | 'purpose' | 'evidence' | 'quantity' | 'placement' | 'visual'> & {
  summary?: string;
  sourceLabel?: string;
  evidenceSourceLabel?: string;
  photoAlt?: string;
};

export const categoriesPt = {
  enclosure: 'Caixa e fixação', power: 'Alimentação', control: 'Controle e rádio',
  circuits: 'Circuitos de medição', probes: 'Sondas',
} satisfies Record<Category, string>;

const circuitEvidence = (color: string, position: string) =>
  `Com a alça voltada para você, a placa ${color} fica no encaixe ${position} na Tentacle Shield. A identificação e a posição relativa seguem as fotos internas do WAITS e as ilustrações de circuitos da Atlas Scientific. A atribuição dos canais UART e o trajeto dos cabos precisam ser conferidos na bancada.`;

const probe = (position: number, name: string, summary: string) => ({
  name,
  summary,
  purpose: `${summary} A sonda fica sob a caixa, onde pode entrar em contato com a água. Os circuitos EZO ficam na Tentacle Shield dentro da caixa e processam os sinais das sondas.`,
  evidence: `Posição ${position} da esquerda para a direita, com a alça voltada para você. A aparência segue a foto frontal do WAITS com as sondas. O modelo exato, o tipo de sensor e a conexão com o circuito ainda precisam ser verificados.`,
});

type MeasurementProbeText = Pick<Part, 'name' | 'purpose' | 'evidence'> & {
  quantity: string;
  signal?: string;
  circuit: string;
};

function measurementProbe({ signal, circuit, ...text }: MeasurementProbeText) {
  return {
    ...text, placement: 'Posição exata a confirmar',
    sourceLabel: 'Documentação da sonda de referência da Atlas Scientific',
    visual: {
      steps: ['Amostra de água', text.name, ...(signal ? [signal] : []), circuit],
      caption: 'Trajeto do sinal da amostra de água até o circuito.',
    },
  };
}

export const partsPt = {
  'probe-ph': measurementProbe({
    name: 'Sonda de pH',
    quantity: 'pH (acidez ou alcalinidade)',
    purpose: 'A ponta sensível da sonda entra em contato com a água e produz uma pequena tensão que varia com o pH da amostra. O sinal chega ao circuito EZO de pH dentro do gabinete, onde é convertido em uma leitura digital.',
    evidence: 'As fotos mostram vários passantes sob o gabinete. Confira o modelo da sonda de pH e por qual passante passa o cabo. A Atlas Scientific ENV-40-pH é um exemplo documentado desse tipo de sonda.',
    circuit: 'Circuito EZO de pH',
  }),
  'probe-do': measurementProbe({
    name: 'Sonda de oxigênio dissolvido (DO)',
    quantity: 'Concentração de oxigênio dissolvido (mg/L)',
    purpose: 'Na sonda galvânica usada como exemplo, o oxigênio dissolvido atravessa uma membrana e produz um sinal elétrico. O circuito EZO de DO usa esse sinal para calcular a concentração.',
    evidence: 'A Atlas Scientific ENV-40-DOX exemplifica esse tipo de sonda. Confira o código da sonda instalada e o passante correspondente.',
    signal: 'Sinal elétrico',
    circuit: 'Circuito EZO de DO',
  }),
  'probe-ec': measurementProbe({
    name: 'Sonda de condutividade (EC)',
    quantity: 'Condutividade elétrica (µS/cm)',
    purpose: 'Os eletrodos da sonda entram em contato com a amostra. O circuito EZO de EC usa a resposta elétrica e a constante de célula da sonda para calcular a condutividade.',
    evidence: 'A Atlas Scientific ENV-40-EC-K1.0 exemplifica esse tipo de sonda. Confira o código da sonda instalada, a constante de célula e o passante correspondente.',
    signal: 'Resposta dos eletrodos',
    circuit: 'Circuito EZO de EC',
  }),
  'probe-rtd': measurementProbe({
    name: 'Sonda de temperatura (RTD)',
    quantity: 'Temperatura da água (°C)',
    purpose: 'A resistência elétrica do elemento sensível de um detector resistivo de temperatura (RTD) varia com a temperatura. O circuito EZO de RTD mede a resistência para determinar a temperatura da água.',
    evidence: 'A Atlas Scientific PT-ST exemplifica esse tipo de sonda. Confira o código da sonda instalada, o tipo de RTD e o passante correspondente.',
    signal: 'Resistência variável com a temperatura',
    circuit: 'Circuito EZO de RTD',
  }),
  'ezo-orp': {
    name: 'Circuito EZO de potencial de oxirredução (ORP)', quantity: 'Potencial de oxirredução (mV)',
    purpose: 'O circuito mede a tensão da sonda de ORP em relação ao eletrodo de referência. A leitura indica a tendência da amostra a oxidar ou reduzir substâncias.',
    placement: 'Exemplo compatível · instalação a confirmar',
    evidence: 'O firmware do transmissor WAITS reconhece o EZO de ORP. A Tentacle Shield fotografada mostra os circuitos de pH, EC, DO e RTD.',
    evidenceSourceLabel: 'Referências do firmware do transmissor WAITS', sourceLabel: 'Documentação do circuito de ORP da Atlas Scientific',
    visual: { steps: ['Amostra de água', 'Sonda de ORP', 'Circuito EZO de ORP'], caption: 'Trajeto ilustrativo do sinal para uma medição de ORP.' },
  },
  'uart-multiplexing': {
    name: 'Multiplexação UART', placement: 'Função lógica · posição física a confirmar',
    purpose: 'O ESP32 compartilha uma interface serial UART entre os circuitos EZO. O firmware seleciona um canal, troca comandos e leituras com o circuito e pode passar a outro canal.',
    evidence: 'O firmware do transmissor documenta a seleção do canal. As fotos mostram a posição da placa e dos circuitos. O encapsulamento do multiplexador, sua montagem e a correspondência entre encaixes e canais ainda precisam ser identificados no protótipo.',
    sourceLabel: 'Referências do firmware do transmissor',
    visual: { label: 'Caminho lógico da UART', steps: ['UART do ESP32', 'Canal selecionado', 'Um circuito EZO'], caption: 'Diagrama lógico baseado no firmware do transmissor. Ele descreve a comunicação sem indicar uma posição física para o multiplexador.' },
  },
  'lora-receiver': {
    name: 'Receptor LoRa', placement: 'Aparelho separado · fora do gabinete do transmissor',
    purpose: 'O receptor escuta os pacotes LoRa do transmissor e encaminha os dados recebidos. O transmissor fica junto aos sensores de qualidade da água. O receptor opera em outro local dentro do alcance do rádio.',
    evidence: 'O receptor tem placa e firmware próprios. Seu local de operação depende da instalação. O gabinete fotografado corresponde ao transmissor do enlace de rádio.',
    sourceLabel: 'Referências do firmware do receptor',
    visual: { label: 'Caminho do sinal LoRa', steps: ['Transmissor WAITS', 'Enlace de rádio LoRa', 'Receptor separado'], caption: 'Diagrama baseado nos repositórios do transmissor e do receptor. A distância entre eles é ilustrativa.' },
  },
  'ezo-ph': {
    name: 'Circuito EZO de pH',
    summary: 'Converte a tensão da sonda de pH em uma leitura digital de pH.',
    purpose: 'Dentro da caixa, o circuito converte a pequena tensão da sonda de pH em uma leitura digital. A leitura indica se a água é ácida ou alcalina e em que grau. O firmware do WAITS seleciona um canal do multiplexador UART e solicita a leitura para o transmissor ESP32.',
    evidence: circuitEvidence('vermelha', 'primeiro à direita'),
    sourceLabel: 'Documentação do circuito da Atlas Scientific',
    photoAlt: 'Circuito EZO de pH vermelho ao lado do circuito verde na Tentacle Shield, acima dos conectores das sondas',
  },
  'ezo-ec': {
    name: 'Circuito EZO de condutividade (EC)',
    summary: 'Converte a resposta dos eletrodos da sonda de EC em uma leitura digital de condutividade.',
    purpose: 'O circuito usa a resposta dos eletrodos da sonda de EC para medir a capacidade da água de conduzir eletricidade. Os íons dissolvidos contribuem para essa condutividade.',
    evidence: circuitEvidence('verde', 'segundo da direita para a esquerda'),
    sourceLabel: 'Documentação do circuito de condutividade da Atlas Scientific',
  },
  'ezo-do': {
    name: 'Circuito EZO de oxigênio dissolvido (DO)',
    summary: 'Converte o sinal da sonda de DO em uma leitura digital de oxigênio dissolvido.',
    purpose: 'O circuito converte o sinal elétrico de uma sonda compatível em uma leitura da quantidade de oxigênio dissolvido na água.',
    evidence: circuitEvidence('amarela', 'segundo da esquerda para a direita'),
    sourceLabel: 'Documentação do circuito de oxigênio dissolvido da Atlas Scientific',
  },
  'ezo-rtd': {
    name: 'Circuito EZO de temperatura (RTD)',
    summary: 'Converte a resistência da sonda RTD em uma leitura digital de temperatura.',
    purpose: 'O circuito mede a resistência de um sensor de temperatura resistivo (RTD) compatível e a converte em temperatura segundo a relação entre resistência e temperatura do sensor.',
    evidence: circuitEvidence('cinza-escura', 'primeiro à esquerda'),
    sourceLabel: 'Documentação do circuito de temperatura da Atlas Scientific',
  },
  'enclosure-base': {
    name: 'Base da caixa',
    summary: 'A base sustenta os componentes eletrônicos e tem aberturas para as conexões das sondas.',
    purpose: 'A base recebe a placa de montagem e mantém os componentes eletrônicos no lugar. A alça e as travas ficam à frente. As conexões das sondas passam pelo fundo da caixa para alcançar a água.',
    evidence: 'As fotos frontais, laterais e inferiores mostram o contorno da caixa e a posição das conexões. A etiqueta da caixa, a posição dos furos e as dimensões precisam ser conferidas na bancada.',
  },
  'enclosure-lid': {
    name: 'Tampa da caixa',
    summary: 'A tampa protege os componentes eletrônicos e sustenta o painel solar e a antena.',
    purpose: 'A tampa se abre para dar acesso aos componentes eletrônicos. O painel solar e a antena são fixados nela e se movem junto com ela. Cabos flexíveis atravessam a região da dobradiça para manter os dois conectados durante a abertura.',
    evidence: 'As fotos da caixa aberta e fechada mostram a tampa amarela e a entrada traseira dos cabos. O contato da vedação, o ângulo de abertura e a folga dos cabos no modelo são estimativas.',
  },
  'rear-hinge': {
    name: 'Dobradiça traseira',
    summary: 'A dobradiça permite que a tampa gire enquanto as peças da base ficam no lugar.',
    purpose: 'Os pinos e os segmentos da dobradiça formam o eixo de rotação da tampa na traseira da caixa. Os cabos de alimentação e da antena passam por perto e têm folga para acompanhar o movimento.',
    evidence: 'As fotos da traseira e da caixa aberta mostram a dobradiça e os cabos. O modelo usa um limite provisório de 108 graus e posições aproximadas para os pinos.',
  },
  'solar-mounts': {
    name: 'Suportes do painel solar',
    summary: 'Abas dianteiras e suportes curvos traseiros fixam a moldura do painel à tampa.',
    purpose: 'As abas dianteiras se apoiam nas áreas reforçadas da tampa. Os suportes curvos ligam a borda traseira da moldura à tampa. Assim, o painel se move junto com a tampa.',
    evidence: 'As fotos frontais, laterais e traseiras mostram o assentamento do painel e o formato dos suportes. A espessura, os fixadores e os pontos de ancoragem são aproximados.',
  },
  'solar-panel': {
    name: 'Painel solar',
    summary: 'O painel na tampa converte luz solar em energia para o sistema de carregamento.',
    purpose: 'As células fotovoltaicas convertem luz solar em eletricidade. O sistema usa essa energia para recarregar a bateria quando há luz suficiente.',
    evidence: 'O painel avança além da borda dianteira da tampa. A foto traseira mostra os cabos entrando por um prensa-cabo na tampa. As especificações do painel, as dimensões da moldura e as terminações dos cabos precisam ser verificadas.',
  },
  'charge-controller': {
    name: 'Controlador de carga solar',
    summary: 'O controlador azul regula a carga da bateria a partir do painel solar.',
    purpose: 'O controlador gerencia o uso da energia do painel para carregar a bateria. A tela e os botões permitem operar o próprio controlador.',
    evidence: 'Com a alça voltada para você, o controlador azul fica junto à parede direita. A foto interna mostra a tela, os botões, as portas USB e os terminais. O modelo, a ordem dos terminais e as conexões dos cabos precisam ser conferidos na unidade.',
  },
  battery: {
    name: 'Bateria',
    summary: 'A bateria armazena energia para o WAITS funcionar quando há pouca luz solar.',
    purpose: 'A energia armazenada mantém os componentes eletrônicos em funcionamento com pouca luz e à noite. A bateria fotografada tem a marcação Elgin 12 V AGM. A autonomia depende da capacidade, da carga e do consumo do sistema.',
    evidence: 'A bateria fica perto do centro da parte traseira da base. O modelo mostra os terminais visíveis. O código completo do modelo, a capacidade e as conexões precisam ser conferidos na bancada.',
  },
  'tentacle-shield': {
    name: 'Tentacle Shield',
    summary: 'A placa recebe os circuitos de medição EZO e oferece conexões para os cabos das sondas.',
    purpose: 'A placa da Whitebox Labs oferece encaixes e conexões isoladas para até quatro circuitos Atlas Scientific EZO. Os circuitos convertem os sinais das sondas em leituras digitais que o ESP32 pode solicitar.',
    evidence: 'Vista a partir da alça, a placa fica à esquerda. O modelo representa os circuitos na ordem RTD, oxigênio dissolvido, condutividade e pH. Uma foto de bancada mostra a marcação T1.16. A revisão da placa instalada e o percurso dos canais UART precisam ser conferidos na unidade.',
  },
  'esp32-sender': {
    name: 'Transmissor ESP32',
    summary: 'O transmissor solicita leituras dos circuitos EZO e as envia por LoRa.',
    purpose: 'O ESP32 seleciona um canal EZO, solicita uma leitura por UART e envia os dados dos sensores pelo rádio LoRa. A antena transmite o sinal a um receptor separado.',
    evidence: 'À frente da Tentacle Shield está a placa pequena com tela OLED e conector USB metálico. A revisão da placa, a disposição dos pinos e o percurso dos cabos são aproximados ou ainda precisam ser verificados.',
  },
  antenna: {
    name: 'Antena',
    summary: 'A antena fixada à tampa irradia o sinal LoRa do transmissor em direção ao receptor separado.',
    purpose: 'A antena irradia o sinal de rádio que transporta as leituras por LoRa. A mola e a base se movem junto com a tampa. Um cabo liga a antena ao rádio dentro da caixa.',
    evidence: 'As fotos mostram a antena com mola perto da traseira da tampa. As especificações da antena, as conexões e o percurso completo do cabo precisam ser conferidos na bancada.',
  },
  'underside-probe-1': probe(1, 'Sonda com capa vermelha', 'A sonda mais à esquerda tem uma capa vermelha e uma ponta metálica exposta.'),
  'underside-probe-2': probe(2, 'Sonda cinza curta', 'Na segunda posição há um tubo cinza curto sob a caixa.'),
  'underside-probe-3': probe(3, 'Sonda preta', 'Na terceira posição há um corpo cilíndrico preto e comprido.'),
  'underside-probe-4': probe(4, 'Sonda âmbar', 'A sonda mais à direita tem corpo âmbar e uma peça branca na extremidade.'),
} satisfies Record<PartId, PartText>;
