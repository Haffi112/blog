/**
 * The Lab's language model, off the main thread: Icelandic ModernBERT with
 * 25 million parameters (scripts/lab/export_model.py), run by ONNX Runtime
 * on WebAssembly. Nothing here is fetched until the page asks for `load`,
 * and the visitor's text never leaves the browser.
 */
import * as ort from 'onnxruntime-web/wasm';
import { Tokenizer } from '@huggingface/tokenizers';
import { align, tidy, type Piece } from './words';

/** Bump after re-exporting the model, so cached copies are replaced. */
const MODEL_VERSION = '1';
const BASE = '/models/icelandic-modernbert-s/';
const CLS = 1;
const SEP = 2;
const BATCH = 8;

export interface Guess {
  word: string;
  p: number;
}
export type Request =
  | { type: 'load' }
  | { type: 'read'; run: number; text: string }
  | { type: 'guess'; run: number; text: string; piece: number };
export type Reply =
  | { type: 'progress'; loaded: number }
  | { type: 'ready' }
  | { type: 'pieces'; run: number; pieces: Piece[] }
  | { type: 'surprise'; run: number; piece: number; bits: number }
  | { type: 'done'; run: number }
  | { type: 'guesses'; run: number; piece: number; guesses: Guess[] }
  | { type: 'error'; run?: number };

const reply = (r: Reply) => postMessage(r);

let session: ort.InferenceSession;
let tokenizer: Tokenizer;
let mask = 0;
let latest = 0;
/** Tokens that begin a word and are all letters: what counts as an answer. */
const answers = new Map<number, string>();

async function load() {
  const files = [
    `${BASE}model.onnx.gz.bin?v=${MODEL_VERSION}`,
    `/models/onnxruntime.bin?v=${ort.env.versions.web}`,
    `${BASE}tokenizer.json?v=${MODEL_VERSION}`
  ];
  // GitHub Pages only lets browsers keep a file for ten minutes; the Cache
  // API keeps these for later visits. It is missing in some private modes.
  const cache = await caches.open('lab-model').catch(() => undefined);
  if (cache) {
    const wanted = new Set(files.map((f) => new URL(f, location.origin).href));
    for (const old of await cache.keys()) if (!wanted.has(old.url)) await cache.delete(old);
  }

  let loaded = 0;
  const get = async (url: string) => {
    const hit = await cache?.match(url);
    const res = hit ?? (await fetch(url));
    if (!res.ok || !res.body) throw new Error(`${res.status} ${url}`);
    const parts: Uint8Array<ArrayBuffer>[] = [];
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value as Uint8Array<ArrayBuffer>);
      loaded += value.length;
      reply({ type: 'progress', loaded });
    }
    const blob = new Blob(parts);
    // A full disk or a private window must not stop the model from running.
    if (!hit) await cache?.put(url, new Response(blob)).catch(() => {});
    return blob;
  };
  const [model, runtime, tok] = await Promise.all(files.map(get));
  const unzip = (b: Blob) => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();

  ort.env.wasm.numThreads = 1; // threads need headers GitHub Pages can't send
  ort.env.wasm.wasmBinary = await unzip(runtime);
  session = await ort.InferenceSession.create(await unzip(model));

  const json = JSON.parse(await tok.text());
  tokenizer = new Tokenizer(json, {});
  const table = json.model.vocab as Record<string, number>;
  mask = tokenizer.token_to_id('[MASK]')!;
  for (const [token, id] of Object.entries(table)) {
    if (!token.startsWith('Ġ')) continue;
    const word = tokenizer.decode([id]).trim();
    if (/^\p{L}+$/u.test(word)) answers.set(id, word);
  }
}

/** Probabilities over the vocabulary at `position` of each row (rows of equal length). */
async function predict(rows: number[][], positions: number[]) {
  const n = rows[0].length;
  const dims = [rows.length, n];
  const out = await session.run({
    input_ids: new ort.Tensor('int64', BigInt64Array.from(rows.flat(), BigInt), dims),
    attention_mask: new ort.Tensor('int64', new BigInt64Array(rows.length * n).fill(1n), dims),
    position: new ort.Tensor('int64', BigInt64Array.from(positions, BigInt), [rows.length])
  });
  const logits = out.logits.data as Float32Array;
  const width = logits.length / rows.length;
  return rows.map((_, r) => {
    const row = logits.slice(r * width, (r + 1) * width);
    const max = row.reduce((a, b) => Math.max(a, b), -Infinity);
    let sum = 0;
    for (let i = 0; i < width; i++) sum += row[i] = Math.exp(row[i] - max);
    for (let i = 0; i < width; i++) row[i] /= sum;
    return row;
  });
}

function encode(raw: string) {
  const text = tidy(raw);
  const { ids, tokens } = tokenizer.encode(text, { add_special_tokens: false });
  return { ids, pieces: align(text, tokens) };
}

/**
 * How surprising each word is, in bits, given everything around it. The
 * whole word is hidden, then its tokens are uncovered one by one, and the
 * surprise of each adds up.
 */
async function read(run: number, text: string) {
  const { ids, pieces } = encode(text);
  reply({ type: 'pieces', run, pieces });
  const jobs = pieces.flatMap((p, piece) =>
    Array.from({ length: p.to - p.from }, (_, k) => {
      const row = [CLS, ...ids, SEP];
      for (let i = p.from + k; i < p.to; i++) row[i + 1] = mask;
      return { piece, row, position: p.from + k + 1, target: ids[p.from + k], last: p.from + k + 1 === p.to };
    })
  );
  let bits = 0;
  for (let i = 0; i < jobs.length; i += BATCH) {
    const batch = jobs.slice(i, i + BATCH);
    const probs = await predict(batch.map((j) => j.row), batch.map((j) => j.position));
    // Let a newer request in; if there is one, drop this text.
    await new Promise((r) => setTimeout(r));
    if (run !== latest) return;
    batch.forEach((j, b) => {
      bits -= Math.log2(Math.max(probs[b][j.target], 1e-12));
      if (!j.last) return;
      reply({ type: 'surprise', run, piece: j.piece, bits });
      bits = 0;
    });
  }
  reply({ type: 'done', run });
}

/** The model's best single words for a hidden one. */
async function guess(run: number, text: string, piece: number) {
  const { ids, pieces } = encode(text);
  const p = pieces[piece];
  const row = [CLS, ...ids.slice(0, p.from), mask, ...ids.slice(p.to), SEP];
  const [probs] = await predict([row], [p.from + 1]);
  const guesses = [...answers]
    .map(([id, word]) => ({ word, p: probs[id] }))
    .sort((a, b) => b.p - a.p)
    .slice(0, 6);
  reply({ type: 'guesses', run, piece, guesses });
}

// The runtime handles one call at a time, so requests wait their turn.
let queue: Promise<void> = Promise.resolve();
addEventListener('message', ({ data }: MessageEvent<Request>) => {
  if (data.type === 'read') latest = data.run;
  queue = queue.then(async () => {
    try {
      if (data.type === 'load') {
        await load();
        reply({ type: 'ready' });
      } else if (data.type === 'read') {
        if (data.run === latest) await read(data.run, data.text);
      } else if (data.run === latest) {
        await guess(data.run, data.text, data.piece);
      }
    } catch (err) {
      console.error(err);
      reply({ type: 'error', run: 'run' in data ? data.run : undefined });
    }
  });
});
