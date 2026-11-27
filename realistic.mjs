// Long natural-language documents at ordinary chunk sizes.
import { MDocument } from '@mastra/rag';

const docs = {
  'English (control)':
    'Artificial intelligence is changing how we work. More companies use large language models to process documents and answer customer questions. ',
  Hindi:
    'भारत एक विशाल देश है जहाँ अनेक भाषाएँ बोली जाती हैं। यहाँ की संस्कृति बहुत पुरानी और समृद्ध है। लोग अलग-अलग त्योहार मिलकर मनाते हैं। ',
  Chinese:
    '人工智能正在改变我们的工作方式。越来越多的公司开始使用大型语言模型来处理文档和回答客户的问题。检索增强生成是其中最常见的方法之一。',
  Japanese:
    '人工知能は私たちの働き方を変えています。多くの企業が文書の処理や顧客対応に大規模言語モデルを使い始めています。',
};

for (const [name, paragraph] of Object.entries(docs)) {
  const text = paragraph.repeat(200);
  for (const options of [
    { maxSize: 512, overlap: 50 },
    { maxSize: 256, overlap: 0 },
  ]) {
    const chunks = await MDocument.fromText(text).chunk({ strategy: 'token', ...options });
    const broken = chunks.filter(c => c.text.includes('�')).length;
    console.log(`${name}, maxSize ${options.maxSize}, overlap ${options.overlap}: ${broken} of ${chunks.length} chunks contain U+FFFD`);
  }
}
