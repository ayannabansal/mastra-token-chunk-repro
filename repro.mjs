import { MDocument } from '@mastra/rag';

const cases = {
  'English (control)': 'The quick brown fox jumps over the lazy dog. '.repeat(4),
  Chinese: '你好世界，今天天气很好。我们一起去公园玩吧。'.repeat(3),
  Hindi: 'नमस्ते दुनिया, आज मौसम बहुत अच्छा है। '.repeat(3),
  Emoji: '😀😁😂🤣😃😄😅😆😉😊'.repeat(2),
};

for (const [name, text] of Object.entries(cases)) {
  const chunks = await MDocument.fromText(text).chunk({
    strategy: 'token',
    maxSize: 7,
    overlap: 0,
    stripWhitespace: false,
  });
  const texts = chunks.map(c => c.text);
  const broken = texts.filter(t => t.includes('�'));
  console.log(
    `${name}: ${texts.length} chunks, ${broken.length} contain U+FFFD, rejoined text equals input: ${texts.join('') === text}`,
  );
  if (broken.length) console.log('   e.g.', JSON.stringify(broken[0]));
}
