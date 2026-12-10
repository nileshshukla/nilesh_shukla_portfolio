import type { ComponentType } from 'react';

/**
 * Metadata for a case study. The registry uses it to render cards, the
 * timeline, and routes; the page component itself is loaded on demand.
 */
export interface ProjectMeta {
  /** URL slug, used at #/work/<slug>. Must be unique. */
  slug: string;
  title: string;
  /** Organisation the work was done at. Matches a timeline entry's `organization`. */
  organization: string;
  /** External consumer or partner, if any. */
  partner?: string;
  /** Free-text period, e.g. "2020". Omit until known. */
  period?: string;
  /** One- or two-sentence summary for cards. */
  summary: string;
  tags: string[];
  /** Short bullets shown on the project card. */
  highlights: string[];
  /** Has an interactive demo (shows a badge on the card). */
  interactive?: boolean;
  /** Small decorative illustration for the project card. */
  Cover?: ComponentType;
  /** Lazily loaded case study page. */
  load: () => Promise<{ default: ComponentType }>;
}
