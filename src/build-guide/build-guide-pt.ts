import type { Language } from '../i18n/languages';
import type { ComponentId } from '../catalog/component-catalog';
import { buildSensors, buildStages, type BuildStage, type InventoryId } from './build-guide';
import { partsPt } from '../catalog/parts-pt.ts';

type StageCopy = Record<Exclude<keyof BuildStage, 'id' | 'parts' | 'source'> | 'sourceLabel', string>;

const stages = {
  enclosure: {
    title: 'Preparar o gabinete',
    purpose: 'Identifique onde o gabinete sustenta a tampa, protege a eletrônica e oferece passagens para os cabos e as sondas.',
    prerequisites: 'Confira a etiqueta do gabinete e examine a base, a tampa, a junta de vedação e a dobradiça com a caixa vazia e sem alimentação.',
    tools: 'Paquímetro, régua reta e etiquetas removíveis para registrar as medidas.',
    procedure: 'Com a alça voltada para você, localize a dobradiça traseira, a entrada de cabos da tampa, os suportes laterais e os quatro passantes inferiores. Registre as posições e compare com o gabinete e a tampa que pretende usar.',
    outcome: 'Um esboço identifica as faces de referência e distingue as aberturas existentes dos pontos que ainda precisam ser medidos.',
    evidence: 'As fotos externas mostram as posições relativas. Ainda é preciso medir os centros dos furos, o prensa-cabo, os passantes e os suportes, verificar a vedação e contar os fixadores.',
    sourceLabel: 'Fotos do exterior e da fixação',
  },
  mounting: {
    title: 'Montar a eletrônica',
    purpose: 'Planeje a posição da Tentacle Shield e do transmissor para que a tampa se mova e as placas fiquem acessíveis.',
    prerequisites: 'Identifique as marcações das placas e meça o espaço disponível, incluindo a altura dos conectores e a folga da tampa.',
    tools: 'Paquímetro, régua e papel para desenhar em tamanho real.',
    procedure: 'Use a alça como referência da frente. Desenhe a Tentacle Shield à esquerda e o transmissor com tela OLED à frente dela. Use o contorno de cada peça para conferir o acesso aos conectores e o espaço sob a tampa fechada.',
    outcome: 'O desenho registra as posições das placas, o acesso aos conectores e os pontos de fixação que ainda exigem um teste de encaixe.',
    evidence: 'A foto interna mostra as posições relativas das placas. Confira o tamanho e a quantidade de espaçadores, a posição dos furos, a fiação e as folgas.',
    sourceLabel: 'Fotos internas e de bancada',
  },
  power: {
    title: 'Planejar a montagem da alimentação',
    purpose: 'Localize o painel e o sistema de carga e identifique as folgas para as peças fixadas à tampa.',
    prerequisites: 'Registre as etiquetas do painel, do controlador e da bateria. Consulte os manuais dos modelos identificados antes de selecionar as peças elétricas.',
    tools: 'Paquímetro, régua e etiquetas para registrar nomes e posições nas peças desenergizadas.',
    procedure: 'Desenhe o painel e seus suportes na tampa, o controlador junto à parede direita e a bateria perto do centro da traseira. Inclua a antena na traseira da tampa para verificar o espaço de seu cabo e dos cabos do painel perto da dobradiça.',
    outcome: 'Um desenho das posições e uma lista das especificações, funções dos terminais e folgas dos cabos a verificar antes da ligação.',
    evidence: 'As fotos mostram as posições aproximadas e os cabos junto à dobradiça. A compatibilidade elétrica, a fiação, a polaridade, a bitola dos cabos e o encaixe das peças ainda precisam de revisão.',
    sourceLabel: 'Fotos de referência do interior',
  },
  probes: {
    title: 'Ajustar e identificar as sondas',
    purpose: 'Planeje como cada sonda chegará à água e se conectará ao circuito EZO correspondente.',
    prerequisites: 'Identifique as marcações dos circuitos, os modelos das sondas, os conectores e os passantes inferiores antes de escolher os adaptadores.',
    tools: 'Paquímetro, etiquetas removíveis para os cabos e uma folha para registrar as conexões.',
    procedure: 'Registre o modelo, o passante, o circuito e o canal UART de cada sonda. Compare a ordem dos encaixes na foto com a placa na bancada. Deixe pendentes o passante e o canal até acompanhar fisicamente cada conexão.',
    outcome: 'O inventário relaciona sondas e circuitos e identifica quais conexões e medidas ainda precisam ser verificadas antes do encaixe.',
    evidence: 'As fotos mostram quatro posições de circuitos EZO e quatro passantes inferiores. Ainda é preciso conferir a quantidade de sondas por tipo, os códigos dos modelos, o encaixe dos adaptadores, o trajeto dos cabos e os canais UART.',
    sourceLabel: 'Identificação dos circuitos e referências da face inferior',
  },
} satisfies Record<BuildStage['id'], StageCopy>;

const fittings: Partial<Record<InventoryId, string>> = {
  'side-supports': 'Suportes laterais',
  'lid-cable-gland': 'Prensa-cabo da tampa',
  'board-mounting-hardware': 'Fixadores das placas',
  'power-leads': 'Cabos de alimentação',
  'underside-fittings': 'Passantes inferiores das sondas',
} satisfies Record<Exclude<InventoryId, ComponentId>, string>;

type SensorPartId = typeof buildSensors[number]['id' | 'probeId'];
type PartNotes = readonly [compatibility: string, evidence: string];

const partNotes: Partial<Record<InventoryId, PartNotes>> = {
  'enclosure-base': ['Confira o encaixe da base com a tampa e a junta. Pelican/Peli 1450 é uma identificação possível.', 'Base fotografada. Falta confirmar o modelo, as dimensões e o padrão de furação.'],
  'enclosure-lid': ['Confira o encaixe da tampa e da vedação na base. Verifique a folga do painel e dos cabos fixados à tampa.', 'Tampa fotografada. Especificação da vedação e folgas pendentes.'],
  'rear-hinge': ['Confira se a dobradiça é compatível com o gabinete. Verifique a posição do pivô e a folga de abertura.', 'Dobradiça traseira fotografada. Dimensões do pino e limite de abertura pendentes.'],
  'side-supports': ['Compare os suportes laterais com a base e seus pontos de fixação.', 'Suportes fotografados. Quantidade, espessura e distância entre furos a confirmar.'],
  'lid-cable-gland': ['Compare o prensa-cabo com o diâmetro do cabo e a abertura da tampa.', 'Uma entrada de cabos visível na traseira da tampa. Confira a rosca, a vedação e os diâmetros de cabo aceitos.'],
  'tentacle-shield': ['A foto de bancada mostra a marcação Whitebox Labs T1.16. Compare a revisão e os encaixes dos circuitos com a placa física.', 'Placa fotografada. Confirme a revisão na unidade e meça a disposição dos furos de montagem.'],
  'esp32-sender': ['Confira a revisão impressa na placa e a disposição dos conectores antes de escolher os suportes ou o cabo da antena.', 'Placa com tela OLED fotografada. Revisão exata e pinagem a confirmar.'],
  'board-mounting-hardware': ['Compare a placa de montagem, os espaçadores e os fixadores com os furos das placas e a profundidade útil do gabinete.', 'Suportes das placas visíveis. Detalhes da montagem, quantidade e dimensões dos fixadores pendentes.'],
  'solar-panel': ['Compare as especificações do painel com a entrada fotovoltaica do controlador e a moldura com os suportes da tampa.', 'Painel fotografado. Especificações elétricas e dimensões da moldura a confirmar.'],
  'solar-mounts': ['Confira as abas dianteiras e as tiras traseiras na moldura e no gabinete. Verifique a folga em todo o movimento da tampa.', 'Formato dos suportes fotografado. Quantidade, dimensões e pontos de ancoragem dos fixadores pendentes.'],
  'charge-controller': ['Compare os limites da entrada fotovoltaica e o perfil de carga do controlador com os manuais do painel e da bateria escolhidos.', 'Controlador fotografado. Modelo, especificações e terminais a confirmar.'],
  battery: ['A marcação Elgin 12 V AGM está visível. Verifique se o controlador atende aos requisitos de carga da bateria.', 'Bateria fotografada. Modelo completo, capacidade e compatibilidade dos terminais pendentes.'],
  antenna: ['Confira a faixa de frequência e o conector da antena em relação ao rádio do transmissor.', 'Antena de haste na tampa fotografada. Modelo, faixa de frequência e conector pendentes.'],
  'power-leads': ['Identifique as especificações dos componentes, os conectores e a folga dos cabos durante o movimento da dobradiça antes de escolher os cabos.', 'Há cabos visíveis junto à dobradiça e dentro do gabinete. Quantidade, comprimentos, bitolas e terminações pendentes.'],
  'underside-fittings': ['Compare cada passante com a abertura do gabinete e com o diâmetro medido da sonda ou do adaptador.', 'Quatro passantes visíveis. Dimensões, rosca, vedação e associação com as sondas a confirmar.'],
} satisfies Record<Exclude<InventoryId, SensorPartId>, PartNotes>;

for (const { id, label, probeId } of buildSensors) {
  partNotes[id] = [`Use uma sonda de ${label} compatível com as especificações do fabricante do circuito.`, 'Um circuito identificado pela foto e pelas ilustrações da Atlas Scientific. Confira a marcação da placa e o canal UART.'];
  partNotes[probeId] = [`Consulte os requisitos do circuito EZO de ${label} para verificar o tipo de sonda, o conector e o passante.`, 'Tipo de sonda compatível documentado. Modelo instalado, quantidade e passante correspondente pendentes.'];
}

export function localizedBuildStages(language: Language) {
  if (language !== 'pt') return buildStages;
  return buildStages.map(stage => {
    const { sourceLabel, ...text } = stages[stage.id];
    return {
      ...stage, ...text, source: [sourceLabel, stage.source[1]] as const,
      parts: stage.parts.map(part => {
        const notes = partNotes[part.id];
        if (!notes) throw new Error(`Missing Portuguese inventory notes for ${part.id}`);
        const [compatibility, evidence] = notes;
        return { ...part, name: fittings[part.id] ?? partsPt[part.component.id].name, compatibility, evidence };
      }),
    };
  });
}
