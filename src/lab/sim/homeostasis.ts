/**
 * Local homeostatic plasticity. A target cell has `inputs` synapses, each
 * either strong (1) or weak (0). In an up phase every input spikes once, at
 * a random moment, and the target fires when `threshold` strong spikes have
 * arrived. A synapse whose spike came in time for that is nudged up; one
 * that came too late is nudged down. The nudges add up in a fading memory,
 * and past a limit the synapse may switch. If the target never fires,
 * nothing changes.
 */
export interface Settings {
  inputs: number;
  strong: number;
  threshold: number;
  /** Share of the memory kept from one up phase to the next. */
  decay: number;
  lower: number;
  upper: number;
  pUp: number;
  pDown: number;
}
export interface Synapse {
  strong: boolean;
  memory: number;
}
export interface Phase {
  /** Spike time of each input, 0 to 1. */
  times: number[];
  /** When the target fired, or null. */
  fired: number | null;
  /** Synapses that switched. */
  switched: number[];
}

export const create = (s: Settings): Synapse[] =>
  Array.from({ length: s.inputs }, (_, i) => ({ strong: i < s.strong, memory: 0 }));

export const strongCount = (cells: Synapse[]) => cells.filter((c) => c.strong).length;

/** Draw the spike times and find when the target fires. Changes nothing. */
export function draw(cells: Synapse[], s: Settings, rnd: () => number = Math.random): Phase {
  const times = cells.map(() => rnd());
  const strong = times.filter((_, i) => cells[i].strong).sort((a, b) => a - b);
  return { times, fired: strong.length >= s.threshold ? strong[s.threshold - 1] : null, switched: [] };
}

/** Apply what the synapses learn from an up phase. */
export function learn(cells: Synapse[], phase: Phase, s: Settings, rnd: () => number = Math.random) {
  if (phase.fired === null) return;
  cells.forEach((c, i) => {
    const nudge = (1 - s.decay) * (phase.times[i] <= phase.fired! ? 1 : -1);
    c.memory = nudge + s.decay * c.memory;
    const up = c.memory > s.upper && !c.strong && rnd() < s.pUp;
    const down = c.memory < s.lower && c.strong && rnd() < s.pDown;
    if (!up && !down) return;
    c.strong = up;
    c.memory = (s.upper + s.lower) / (2 * s.decay);
    phase.switched.push(i);
  });
}
