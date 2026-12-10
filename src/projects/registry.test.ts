import { describe, expect, it } from 'vitest';
import { projects } from './registry';
import { timeline } from '../content/timeline';

describe('project registry', () => {
  it('has unique, URL-safe slugs', () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('only references existing projects from the timeline', () => {
    const slugs = new Set(projects.map((p) => p.slug));
    for (const entry of timeline) {
      for (const slug of entry.projectSlugs ?? []) expect(slugs.has(slug)).toBe(true);
    }
  });
});
