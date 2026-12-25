import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

/**
 * The WebAssembly runtime for the Lab's language model, gzipped from the
 * installed package so it always matches the JavaScript half in
 * src/lab/worker.ts. Served at /models/onnxruntime.bin.
 */
let packed: Buffer | undefined;
export const runtime = () =>
  (packed ??= gzipSync(readFileSync(path.resolve('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm')), { level: 9 }));

/** Bytes a first-time visitor downloads when they load the model. */
export const downloadSize = () =>
  ['model.onnx.gz.bin', 'tokenizer.json'].reduce(
    (sum, f) => sum + statSync(path.resolve('public/models/icelandic-modernbert-s', f)).size,
    runtime().length
  );
