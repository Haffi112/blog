/**
 * Positions in space for a network: a force layout from a fixed start, so
 * the same network always gets the same shape. Returns x, y, z of each node
 * in turn, scaled so that a typical edge is about 1 long.
 */
export function place(n: number, edges: [number, number][], steps = 420): number[] {
  const p = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    // Evenly over the inside of a ball.
    const r = 7 * Math.cbrt((i + 0.5) / n);
    const z = 1 - (2 * (((i * 0.618034) % 1) * n + 0.5)) / (n + 1);
    const s = Math.sqrt(Math.max(0, 1 - z * z));
    p.set([r * s * Math.cos(i * 2.399963), r * z, r * s * Math.sin(i * 2.399963)], i * 3);
  }
  const degree = new Array(n).fill(0);
  for (const [a, b] of edges) degree[a]++, degree[b]++;
  const f = new Float64Array(n * 3);
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < n * 3; i++) f[i] = -0.012 * p[i];
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const dx = p[i * 3] - p[j * 3];
        const dy = p[i * 3 + 1] - p[j * 3 + 1];
        const dz = p[i * 3 + 2] - p[j * 3 + 2];
        const d2 = Math.max(0.04, dx * dx + dy * dy + dz * dz);
        if (d2 > 36) continue;
        const k = 0.075 / d2;
        f[i * 3] += dx * k;
        f[i * 3 + 1] += dy * k;
        f[i * 3 + 2] += dz * k;
        f[j * 3] -= dx * k;
        f[j * 3 + 1] -= dy * k;
        f[j * 3 + 2] -= dz * k;
      }
    for (const [a, b] of edges) {
      const d = [0, 1, 2].map((k) => p[b * 3 + k] - p[a * 3 + k]);
      const len = Math.hypot(...d) || 1;
      // Hubs hold their neighbours further out, or they would be buried.
      const want = 0.9 + 0.16 * Math.sqrt(Math.max(degree[a], degree[b]));
      const k = ((len - want) / len) * (1 / Math.sqrt(degree[a] * degree[b]) + 0.04);
      for (let c = 0; c < 3; c++) {
        f[a * 3 + c] += d[c] * k;
        f[b * 3 + c] -= d[c] * k;
      }
    }
    const most = 0.45 * (1 - s / steps) + 0.004;
    for (let i = 0; i < n; i++) {
      const len = Math.hypot(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]) || 1;
      const go = Math.min(len, most) / len;
      for (let c = 0; c < 3; c++) p[i * 3 + c] += f[i * 3 + c] * go;
    }
  }
  return [...p].map((v) => Math.round(v * 100) / 100);
}
