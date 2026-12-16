import Link from 'next/link';
import { localizedText } from '../../src/i18n/localized-text';
import ReferencePage from '../_components/reference-page';
import { pageTitle, requestLanguage } from '../request-language';
import './about.css';

const fieldReport = 'https://eventos.ifrs.edu.br/index.php/MostraPoA/mostrapoa2024/paper/view/17012/0';
const projectRecord = 'https://integra.ifrs.edu.br/ecossistema/pessoas/andre-peres';

export const generateMetadata = () => pageTitle('About WAITS', 'Sobre o WAITS');

export default async function AboutPage() {
  const t = localizedText(await requestLanguage());
  const partners = [
    {
      name: 'IFRS Campus Porto Alegre',
      role: t('Research and prototyping', 'Pesquisa e prototipagem'),
      text: t('Computing and environmental science researchers develop the station together. At POALAB, the campus fabrication lab, the team adapts the enclosure so the electronics can be serviced in the field.',
        'Pesquisadores de informática e ciências ambientais desenvolvem a estação em conjunto. No POALAB, laboratório de fabricação do campus, a equipe adapta a caixa para facilitar a manutenção dos circuitos em campo.'),
    },
    {
      name: 'Cégep de Sherbrooke',
      role: t('International cooperation', 'Cooperação internacional'),
      text: t('Since 2012, students and faculty from Québec, Canada, have worked with the IFRS team on sensors, data transmission and ways to display the readings.',
        'Desde 2012, estudantes e docentes do Québec, no Canadá, colaboram com a equipe do IFRS no desenvolvimento de sensores, na transmissão de dados e na visualização das leituras.'),
    },
    {
      name: 'Grêmio Náutico União',
      role: t('Field site', 'Pesquisa em campo'),
      text: t('The club’s Ilha do Pavão site gives the team access to the waterfront for sampling and tests with the floating prototype.',
        'A sede do clube na Ilha do Pavão dá à equipe acesso à margem para as coletas de água e os ensaios com o protótipo flutuante.'),
    },
  ];

  return <ReferencePage className="about-page" current="/about/">
    <header className="about-hero">
      <div>
        <p className="about-label">Water Quality Information System</p>
        <h1>{t('About WAITS', 'Sobre o WAITS')}</h1>
        <p className="about-lead">{t('A floating station for studying water quality in the Jacuí Delta. Its solar panel powers four sensors and a radio that sends their readings back to shore.',
          'Uma estação flutuante para estudar a qualidade da água no Delta do Jacuí. O painel solar alimenta quatro sensores e um rádio que transmite as leituras até a margem.')}</p>
        <Link className="about-action" href="/?view=assembly">{t('Explore the prototype in 3D', 'Explorar o protótipo em 3D')}</Link>
      </div>
    </header>

    <section className="about-field">
      <div className="about-story">
        <p className="about-label">{t('Field research', 'Pesquisa de campo')}</p>
        <h2>{t('At the Ilha do Pavão dock', 'No cais da Ilha do Pavão')}</h2>
        <p>{t('The team tests the prototype at the Grêmio Náutico União (GNU) dock in Porto Alegre, southern Brazil. A float keeps the solar panel above the surface while the probes measure temperature, pH, conductivity and dissolved oxygen in the water below.',
          'A equipe testa o protótipo no cais do Grêmio Náutico União (GNU), em Porto Alegre. O flutuador mantém o painel solar acima da superfície enquanto as sondas medem temperatura, pH, condutividade e oxigênio dissolvido na água.')}</p>
        <p>{t('The research asks whether a low-cost station can reliably track changes in the water. During sampling campaigns, the team also takes readings with portable instruments to check the prototype’s results.',
          'A pesquisa investiga se uma estação de baixo custo consegue acompanhar com precisão as mudanças na água. Nas campanhas de coleta, a equipe também faz medições com instrumentos portáteis para conferir os resultados do protótipo.')}</p>
        <a href={fieldReport}>{t('Read the field report', 'Ler o relato de campo')}</a>
      </div>
      <figure>
        <img src="/about/waits-prototype-water.webp" width="700" height="1243" alt={t('Yellow WAITS enclosure on a blue float, with its solar panel above water beside the dock.', 'Caixa amarela do WAITS sobre um flutuador azul, com o painel solar acima da água junto ao cais.')} />
        <figcaption>{t('Field test · WAITS project collection', 'Teste em campo · Acervo do projeto WAITS')}</figcaption>
      </figure>
    </section>

    <section className="about-section">
      <h2>{t('Project partners', 'Parcerias do projeto')}</h2>
      <ul className="about-partners">{partners.map(({ name, role, text }) => <li key={name}>
        <p className="about-label">{role}</p><h3>{name}</h3><p>{text}</p>
      </li>)}</ul>
    </section>

    <section className="about-team">
      <div>
        <p className="about-label">{t('Research project · 2025', 'Projeto de pesquisa · 2025')}</p>
        <h2 lang="pt-BR">Monitoramento da qualidade da água superficial: teste e validação do protótipo de coleta multiparâmetros de baixo custo operacional</h2>
        <a href={projectRecord}>{t('Project record at Integra IFRS', 'Registro no Integra IFRS')}</a>
      </div>
      <div>
        <h3>{t('Research team', 'Equipe de pesquisa')}</h3>
        <p><strong>IFRS Campus Porto Alegre</strong><br />André Peres, Evandro Manara Miletto {t('and', 'e')} Simone Caterina Kapusta</p>
        <p><strong>Cégep de Sherbrooke</strong><br />Julie Gagnon</p>
        <p>{t('Salomão Jeremias Figueredo de Santana and Talia Motta de Oliveira co-authored the 2024 field report with the researchers.',
          'Salomão Jeremias Figueredo de Santana e Talia Motta de Oliveira assinam com os pesquisadores o relato de campo de 2024.')}</p>
      </div>
    </section>

    <section className="about-section about-references" id="references">
      <h2>{t('Inside the Explorer', 'Por dentro do Explorer')}</h2>
      <p>{t('The Explorer recreates the WAITS transmitter in 3D from the project’s photographs. Alexandre Rodrigues Tavares is credited in the Explorer version history.',
        'O Explorer recria o transmissor WAITS em 3D a partir das fotografias do projeto. O histórico de versões do Explorer registra a contribuição de Alexandre Rodrigues Tavares.')}</p>
      <div id="exterior"><h3>{t('Exterior and mounting', 'Exterior e fixação')}</h3>
        <p>{t('Front, side, rear and underside photographs document the solar frame, hinge and probe fittings. Dimensions and clearances in the 3D model are estimates.',
          'As fotos da frente, das laterais, da traseira e da base orientam a posição do painel solar, da dobradiça e dos passantes das sondas. As dimensões e folgas no modelo 3D são estimativas.')}</p>
      </div>
      <div id="interior"><h3>{t('Interior and measurement', 'Interior e medição')}</h3>
        <p>{t('Interior and bench photos show four Atlas Scientific circuits on the Whitebox Labs Tentacle Shield. With the handle facing you, they measure temperature, dissolved oxygen, conductivity and pH from left to right.',
          'As fotos do interior e da bancada mostram quatro circuitos da Atlas Scientific na Tentacle Shield da Whitebox Labs. Com a alça voltada para você, eles medem, da esquerda para a direita, temperatura, oxigênio dissolvido, condutividade e pH.')} <a href="https://github.com/whitebox-labs/tentacle">{t('Shield documentation', 'Documentação da placa')}</a></p>
      </div>
      <div id="control"><h3>{t('Sender and receiver', 'Transmissor e receptor')}</h3>
        <p>{t('The ESP32 selects each sensor channel and sends the readings by LoRa radio to a separate receiver. The Explorer follows the firmware in ', 'O ESP32 seleciona o canal de cada sensor e envia as leituras por rádio LoRa a um receptor separado. O Explorer segue o firmware em ')}<code>esp32/ezo_sensor_bus.cpp</code> {t('and', 'e')} <code>esp32/main.cpp</code>. <Link href="/components/lora-receiver/">{t('Explore the receiver', 'Conhecer o receptor')}</Link></p>
      </div>
    </section>
  </ReferencePage>;
}
