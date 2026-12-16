// Emit a classic script for the dashboard's synchronous script tag.
import { readFile, writeFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('./sender-device.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, newLine: ts.NewLineKind.LineFeed },
});
const banner = '// Generated from scripts/sender-device.ts by npm run build:sender-device.\n';
await writeFile(new URL('../public/sender-panel/device.js', import.meta.url), banner + outputText);
