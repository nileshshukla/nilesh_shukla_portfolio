/**
 * Career timeline, newest first.
 *
 * To add a role: append an entry with an `id`, the organisation, and optionally
 * a role, start/end dates (free text such as "2021" or "Mar 2021"), a summary,
 * highlights, and the slugs of related case studies in `projectSlugs`.
 * Fields that are left out are simply not rendered.
 */
export interface TimelineEntry {
  id: string;
  organization: string;
  role?: string;
  start?: string;
  /** Leave empty with a `start` to show "Present". */
  end?: string;
  location?: string;
  summary?: string;
  highlights?: string[];
  projectSlugs?: string[];
}

export const timeline: TimelineEntry[] = [
  {
    id: 'grubhub',
    organization: 'Grubhub',
    // TODO: add role, start and end dates.
    projectSlugs: ['geospatial-delivery-area-mapping'],
  },
];
