import { runtime } from '~/lib/onnxruntime';

export const GET = () =>
  new Response(new Uint8Array(runtime()), { headers: { 'Content-Type': 'application/octet-stream' } });
