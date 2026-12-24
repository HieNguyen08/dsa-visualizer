import type { BaseStep } from './tones';

/** Outcome of one operation on a data structure: the new state plus the steps that explain it. */
export interface OperationResult<State, Step extends BaseStep> {
  /** Operation name, used to group statistics, e.g. "push". */
  kind: string;
  /** False when the operation was refused or found nothing. */
  ok: boolean;
  summary: string;
  state: State;
  steps: Step[];
}

export interface Item {
  id: number;
  value: number;
}
