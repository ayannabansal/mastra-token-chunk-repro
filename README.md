# @mastra/rag token chunking reproduction

The `token` chunking strategy can cut a chunk in the middle of a multi-byte character. The two halves decode to U+FFFD (the replacement character), so the chunk text is corrupted and the original text cannot be rebuilt from the chunks.

Reproduced against `@mastra/rag` 2.8.2. No model or API key is needed.

```
npm install
npm run repro      # English, Chinese, Hindi and emoji with maxSize 7
npm run realistic  # long documents at maxSize 512 / overlap 50 and 256 / 0
npm run check      # all of the above, before and after the proposed change
```

`proposed-fix-check.mjs` applies the proposed change to a copy of the published build, runs the checks, and restores the original file.
