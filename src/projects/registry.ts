import type { ProjectMeta } from './types';
import { geospatialDeliveryMapping } from './geospatial-delivery-mapping/meta';

/**
 * All published case studies, in display order.
 * To add one: create src/projects/<slug>/meta.tsx and Page.tsx (copy the
 * geospatial project as a template), then add its meta here.
 */
export const projects: ProjectMeta[] = [geospatialDeliveryMapping];

export function getProject(slug: string): ProjectMeta | undefined {
  return projects.find((p) => p.slug === slug);
}

export function projectPath(slug: string): string {
  return `/work/${slug}`;
}
