/**
 * Izhikevich's neuron (2003) with conductance-based synapses and a simple
 * NMDA-like conductance that every spike of the cell itself tops up.
 * Voltages are in mV and times in ms.
 */
export interface Settings {
  a: number;
  b: number;
  c: number;
  d: number;
  /** Injected current while it is switched on. */
  current: number;
  wAmpa: number;
  wGaba: number;
  wNmda: number;
  maxNmda: number;
  tauAmpa: number;
  tauGaba: number;
  tauNmda: number;
}
export interface State {
  v: number;
  u: number;
  ampa: number;
  gaba: number;
  nmda: number;
}

export const DT = 0.1;
export const E_GABA = -80;

export const presets = {
  rs: { a: 0.02, b: 0.2, c: -65, d: 8 },
  ib: { a: 0.02, b: 0.2, c: -55, d: 4 },
  ch: { a: 0.02, b: 0.2, c: -50, d: 2 },
  fs: { a: 0.1, b: 0.2, c: -65, d: 2 },
  lts: { a: 0.02, b: 0.25, c: -65, d: 2 },
  tc: { a: 0.02, b: 0.25, c: -65, d: 0.05 },
  rz: { a: 0.1, b: 0.26, c: -65, d: 2 }
} as const;

export const rest = (s: Pick<Settings, 'b'>): State => ({ v: -65, u: s.b * -65, ampa: 0, gaba: 0, nmda: 0 });

/** Current through the synapses; excitation reverses at 0 mV. */
export const synaptic = (x: State) => -(x.ampa + x.nmda) * x.v - x.gaba * (x.v - E_GABA);

/** Advance by DT. Returns true if the cell fired. */
export function step(x: State, s: Settings, injected: number): boolean {
  x.v += DT * (0.04 * x.v * x.v + 5 * x.v + 140 - x.u + injected + synaptic(x));
  x.u += DT * s.a * (s.b * x.v - x.u);
  x.ampa -= (DT * x.ampa) / s.tauAmpa;
  x.gaba -= (DT * x.gaba) / s.tauGaba;
  x.nmda -= (DT * x.nmda) / s.tauNmda;
  if (x.v < 30) return false;
  x.v = s.c;
  x.u += s.d;
  x.nmda = Math.min(x.nmda + s.wNmda, s.maxNmda);
  return true;
}
