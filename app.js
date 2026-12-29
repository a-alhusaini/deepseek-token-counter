const MAX_RENDERED_TOKENS = 1000;
const DEBOUNCE_MS = 100;

const $ = (id) => document.getElementById(id);

const input = $('input');
const clearBtn = $('clear');
const statusEl = $('status');
const statusText = $('status-text');
const tokensEl = $('tokens');
const emptyNote = $('empty-note');
const breakdownCount = $('breakdown-count');

const statTokens = $('stat-tokens');
const statChars = $('stat-chars');
const statNonSpace = $('stat-nonspace');
const statWords = $('stat-words');
const statBytes = $('stat-bytes');

const numberFormat = new Intl.NumberFormat('en-US');
const encoder = new TextEncoder();

let worker = null;
let workerReady = false;
let requestId = 0;
let debounceTimer = null;

function setStatus(state, text) {
  statusEl.dataset.state = state;
  statusText.textContent = text;
}

function formatCount(n) {
  return numberFormat.format(n);
}

function detectDirection(text) {
  const firstLetter = text.match(/\p{L}/u);
  if (!firstLetter) return 'ltr';
  return /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(firstLetter[0]) ? 'rtl' : 'ltr';
}

function visibleWhitespace(piece) {
  if (piece === '') return '∅';
  return piece
    .replace(/\n/g, '⏎')
    .replace(/\t/g, '⇥')
    .replace(/\r/g, '␍')
    .replace(/ /g, '␣');
}

function updateTextStats() {
  const text = input.value;
  const codePoints = Array.from(text);
  const nonSpace = codePoints.filter((ch) => !/\s/u.test(ch)).length;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/u).length : 0;
  const bytes = encoder.encode(text).length;

  statChars.textContent = formatCount(codePoints.length);
  statNonSpace.textContent = formatCount(nonSpace);
  statWords.textContent = formatCount(words);
  statBytes.textContent = formatCount(bytes);
}

function clearTokenDisplay() {
  tokensEl.replaceChildren();
}

function renderTokens(tokens) {
  const fragment = document.createDocumentFragment();
  const shown = Math.min(tokens.length, MAX_RENDERED_TOKENS);

  for (let i = 0; i < shown; i += 1) {
    const token = tokens[i];
    const chip = document.createElement('span');
    chip.className = 'token';
    chip.title = `Token ID ${token.id}`;

    const textEl = document.createElement('span');
    textEl.className = 'token-text';
    textEl.dir = 'auto';
    textEl.textContent = visibleWhitespace(token.text);

    const idEl = document.createElement('span');
    idEl.className = 'token-id';
    idEl.textContent = `#${token.id}`;

    chip.append(textEl, idEl);
    fragment.append(chip);
  }

  if (tokens.length > MAX_RENDERED_TOKENS) {
    const more = document.createElement('span');
    more.className = 'tokens-more';
    more.textContent = `+ ${formatCount(tokens.length - MAX_RENDERED_TOKENS)} more tokens not rendered`;
    fragment.append(more);
  }

  tokensEl.replaceChildren(fragment);
}

function requestTokenization() {
  const text = input.value;
  updateTextStats();
  tokensEl.dir = detectDirection(text);

  if (!text) {
    requestId += 1;
    clearTokenDisplay();
    statTokens.textContent = '0';
    breakdownCount.textContent = '0';
    emptyNote.hidden = false;
    return;
  }

  emptyNote.hidden = true;

  if (!worker || !workerReady) {
    return;
  }

  const id = ++requestId;
  worker.postMessage({ type: 'tokenize', id, text });
}

function scheduleUpdate() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(requestTokenization, DEBOUNCE_MS);
}

function initWorker() {
  if (!('Worker' in window)) {
    setStatus('error', 'Web Workers are not supported in this browser.');
    return;
  }

  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  } catch (error) {
    setStatus('error', `Could not start worker: ${error.message}`);
    return;
  }

  worker.addEventListener('message', (event) => {
    const data = event.data;

    if (data.type === 'ready') {
      workerReady = true;
      setStatus('ready', 'Ready — tokenizer loaded locally');
      requestTokenization();
      return;
    }

    if (data.type === 'fatal') {
      setStatus('error', `Tokenizer failed to load: ${data.message}`);
      return;
    }

    if (data.type === 'error') {
      setStatus('error', `Tokenization failed: ${data.message}`);
      return;
    }

    if (data.type === 'result') {
      if (data.id !== requestId) return; // stale response
      const tokens = data.tokens;
      statTokens.textContent = formatCount(tokens.length);
      breakdownCount.textContent = formatCount(tokens.length);
      renderTokens(tokens);
    }
  });

  worker.addEventListener('error', (event) => {
    setStatus('error', `Worker error: ${event.message || 'failed to load'}`);
  });
}

input.addEventListener('input', scheduleUpdate);

input.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
    requestTokenization();
  }
});

clearBtn.addEventListener('click', () => {
  input.value = '';
  input.focus();
  requestTokenization();
});

updateTextStats();
emptyNote.hidden = input.value.trim().length > 0;
initWorker();
