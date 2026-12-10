import { describe, expect, it } from 'vitest';
import { architectureEdges, architectureNodes } from './architecture';

describe('architecture data', () => {
  const ids = new Set(architectureNodes.map((n) => n.id));

  it('has unique node ids and steps', () => {
    expect(ids.size).toBe(architectureNodes.length);
    const steps = architectureNodes.map((n) => n.step).sort((a, b) => a - b);
    expect(steps).toEqual(architectureNodes.map((_, i) => i + 1));
  });

  it('only connects existing nodes', () => {
    for (const e of architectureEdges) {
      expect(ids.has(e.from)).toBe(true);
      expect(ids.has(e.to)).toBe(true);
    }
  });

  it('connects every node to the pipeline', () => {
    const connected = new Set(architectureEdges.flatMap((e) => [e.from, e.to]));
    for (const id of ids) expect(connected.has(id)).toBe(true);
  });
});
