// Refresh the local copy of the sender's exported calibration application.
// npm run import:sender-panel -- ../WAITS/frontend/out
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const source = process.argv[2];
if (!source) throw new Error('Pass the path to the sender frontend/out directory.');
const destination = new URL('../public/sender-panel/', import.meta.url);
const html = await readFile(path.join(source, 'index.html'), 'utf8');
const assets = new Set([...html.matchAll(/(?:src|href)="(\/_next\/[^"#]+)"/g)].map(match => match[1]));
// Match the bundled export with either LF or CRLF in the upstream checkout.
const preparePanelText = (text: string) => text.replaceAll('/_next/', '/sender-panel/assets/').replace(/\r?\n/g, '\r\n');
for (const asset of assets) {
  const input = path.join(source, asset);
  const output = new URL(asset.replace('/_next/', 'assets/'), destination);
  await mkdir(new URL('.', output), { recursive: true });
  if (/\.(?:css|js|svg)$/.test(asset)) {
    await writeFile(output, preparePanelText(await readFile(input, 'utf8')));
  } else {
    await copyFile(input, output);
  }
}
const offline = '<meta http-equiv="Content-Security-Policy" content="connect-src \'none\'; form-action \'none\'; object-src \'none\'"><script src="/sender-panel/device.js"></script>';
const practiceStyle = '<link rel="stylesheet" href="/sender-panel/practice.css">';
await writeFile(new URL('index.html', destination), preparePanelText(html).replace('<head>', '<head>' + offline).replace('</head>', practiceStyle + '</head>'));
