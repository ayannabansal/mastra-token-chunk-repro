// Applies the proposed change to a copy of the published build, runs the checks
// against it, and restores the original file.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const file = 'node_modules/@mastra/rag/dist/index.js';
const original = fs.readFileSync(file, 'utf8');
const start = original.indexOf('function splitTextOnTokens');
const end = original.indexOf('var TokenTransformer = class');
if (start < 0 || end < 0) throw new Error('splitTextOnTokens not found in ' + file);

const fixed = `function splitTextOnTokens({ text, tokenizer }) {
	const splits = [];
	const inputIds = tokenizer.encode(text);
	// A window is clean when it does not start or end inside a multi-byte character.
	const endsMidCharacter = (from, to) => to < inputIds.length && tokenizer.decode(inputIds.slice(from, to)).endsWith("\\uFFFD");
	const startsMidCharacter = (from) => tokenizer.decode(inputIds.slice(from, from + 1)).startsWith("\\uFFFD");
	let startIdx = 0;
	while (startIdx < inputIds.length) {
		let curIdx = Math.min(startIdx + tokenizer.tokensPerChunk, inputIds.length);
		while (curIdx > startIdx + 1 && endsMidCharacter(startIdx, curIdx)) curIdx--;
		splits.push(tokenizer.decode(inputIds.slice(startIdx, curIdx)));
		if (curIdx === inputIds.length) break;
		startIdx = Math.max(startIdx + 1, curIdx - tokenizer.overlap);
		while (startIdx < curIdx && startsMidCharacter(startIdx)) startIdx++;
	}
	return splits;
}
`;

const checks = `
import { MDocument } from '@mastra/rag';
import { getEncoding } from 'js-tiktoken';
const enc = getEncoding('cl100k_base');
const texts = {
  English: 'The quick brown fox jumps over the lazy dog. '.repeat(4),
  Chinese: '你好世界，今天天气很好。我们一起去公园玩吧。'.repeat(3),
  Hindi: 'नमस्ते दुनिया, आज मौसम बहुत अच्छा है। '.repeat(3),
  Emoji: '😀😁😂🤣😃😄😅😆😉😊'.repeat(2),
  Mixed: 'Café déjà vu 👋 こんにちは世界 — Привет, мир! '.repeat(4),
};
for (const [name, text] of Object.entries(texts)) {
  for (const [maxSize, overlap] of [[7, 0], [7, 2], [3, 0], [50, 10]]) {
    const chunks = (await MDocument.fromText(text).chunk({ strategy: 'token', maxSize, overlap, stripWhitespace: false })).map(c => c.text);
    const broken = chunks.filter(t => t.includes('\\uFFFD')).length;
    const tooBig = chunks.filter(t => enc.encode(t).length > maxSize).length;
    const lossless = overlap === 0 ? String(chunks.join('') === text) : 'n/a';
    console.log(\`\${name} maxSize=\${maxSize} overlap=\${overlap}: chunks=\${chunks.length} broken=\${broken} overMaxSize=\${tooBig} lossless=\${lossless}\`);
  }
}
`;
fs.writeFileSync('.checks.mjs', checks);
const run = () => execFileSync('node', ['.checks.mjs'], { encoding: 'utf8' }) + '\n' + execFileSync('node', ['realistic.mjs'], { encoding: 'utf8' });
try {
  console.log('--- published build ---');
  console.log(run());
  fs.writeFileSync(file, original.slice(0, start) + fixed + original.slice(end));
  console.log('--- with the proposed change ---');
  console.log(run());
} finally {
  fs.writeFileSync(file, original);
  fs.rmSync('.checks.mjs');
}
