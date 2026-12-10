export type ArchitectureNodeKind = 'source' | 'process' | 'quality' | 'output';

export interface ArchitectureNode {
  id: string;
  title: string;
  subtitle: string;
  kind: ArchitectureNodeKind;
  /** Grid position (column, row). Fractions are allowed. */
  col: number;
  row: number;
  /** Order in the step-by-step (mobile) view. */
  step: number;
  summary: string;
  responsibilities: string[];
  inputs?: string[];
  outputs?: string[];
  technologies?: string[];
  checks?: string[];
}

export interface ArchitectureEdge {
  from: string;
  to: string;
  label?: string;
}
