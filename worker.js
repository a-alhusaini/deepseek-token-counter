import { Tokenizer } from './vendor/tokenizers-wasm/index.js';

let tokenizer = null;

async function loadTokenizer() {
  const url = new URL('./assets/tokenizer.json', import.meta.url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load tokenizer.json (HTTP ${response.status})`);
  }
  const json = await response.text();
  tokenizer = Tokenizer.fromJson(json);
}

loadTokenizer()
  .then(() => {
    self.postMessage({ type: 'ready' });
  })
  .catch((error) => {
    self.postMessage({
      type: 'fatal',
      message: error && error.message ? error.message : String(error),
    });
  });

self.onmessage = (event) => {
  const data = event.data;
  if (!data || data.type !== 'tokenize') return;

  const { id, text } = data;

  if (!tokenizer) {
    self.postMessage({ type: 'error', id, message: 'Tokenizer is not ready yet.' });
    return;
  }

  try {
    const encoding = tokenizer.encode(text, { addSpecialTokens: false });
    const ids = Array.from(encoding.ids);

    // Decode each token individually so the UI can display its actual text.
    // Byte-level tokens that split a UTF-8 sequence fall back to their raw
    // vocabulary spelling.
    let rawPieces = null;
    const tokens = ids.map((tokenId, index) => {
      let piece = tokenizer.decode(new Uint32Array([tokenId]), false);
      if (piece.includes('\uFFFD')) {
        if (!rawPieces) {
          rawPieces = tokenizer.decodeTokens(new Uint32Array(ids), false);
        }
        piece = rawPieces[index] ?? piece;
      }
      return { id: tokenId, text: piece };
    });

    self.postMessage({ type: 'result', id, tokens });
  } catch (error) {
    self.postMessage({
      type: 'error',
      id,
      message: error && error.message ? error.message : String(error),
    });
  }
};
