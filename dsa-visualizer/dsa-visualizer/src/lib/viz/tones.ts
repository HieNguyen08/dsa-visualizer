/** Meaning of a highlight. Every visualizer maps the same tone to the same color token. */
export type Tone = 'default' | 'active' | 'compare' | 'swap' | 'done' | 'pivot' | 'muted';

/** Fields every step generator emits. */
export interface BaseStep {
  text: string;
  /** Tag of the source line being executed, see `annotate`. */
  at?: string;
}
