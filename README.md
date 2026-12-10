# Nilesh Shukla · Engineering Portfolio

Interactive case studies on data platforms, distributed systems, and scalable data architecture.

Each case study separates three kinds of content, and labels them on the page:

| Label | Meaning |
| --- | --- |
| **Historical** | The real business problem, rule, and my role. |
| **Proposed design** | How I would build it today. Not a description of the original company's internal systems. |
| **Synthetic data** | Generated demo data. Shapes, labels, and locations are not real. |

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Leaflet (map rendering) and Turf.js (`@turf/area`, `@turf/intersect`, `@turf/kinks`) for geodesic geometry
- Vitest for unit tests

There is no backend, no tracking, and no map tile provider. The demo draws its own graticule, so it makes no external network requests.

## Local development

Requires Node.js 20.19+ (CI uses Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (geometry engine, registry, architecture data)
npm run build      # typecheck + production build into dist/
npm run preview    # serve dist/ locally
```

## Project structure

```
src/
  content/
    site.ts              name, headline, focus areas, contact links
    timeline.ts          career timeline (add roles and dates here)
  projects/
    types.ts             ProjectMeta: what every case study provides
    registry.ts          list of published case studies
    geospatial-delivery-mapping/
      meta.tsx           card metadata and cover illustration
      Page.tsx           the case study (sections and content)
      architecture.ts    nodes and edges for the architecture diagram
      snippets.ts        illustrative PostGIS / GeoPandas / Sedona / Airflow code
      demo/
        geo.ts           coverage engine: validate, bbox prefilter, intersect, geodesic area, rule
        delivery.ts      editable polygon model (move, resize, reshape in km)
        projection.ts    local km <-> WGS84 helpers used for editing only
        syntheticData.ts deterministic synthetic ZIP grid and delivery polygon
        DeliveryMap.tsx  Leaflet map wrapper
        GeoDemo.tsx      controls, inspector, funnel, results table
  components/
    architecture/        reusable clickable architecture diagram
    case-study/          reusable case study layout (header, facts, TOC, sections)
    home/                hero, focus areas, project cards
    timeline/            timeline
    ui/                  badges, provenance tags, tabs, code blocks, icons
  pages/                 home, project route, 404
  router.tsx             tiny hash router (#/ and #/work/<slug>)
```

## Adding a case study

1. Copy `src/projects/geospatial-delivery-mapping/` to `src/projects/<your-slug>/`.
2. Edit `meta.tsx`: set a unique `slug`, `title`, `organization`, `summary`, `tags`, and `highlights`. Leave out `period` until you know it. Keep `load: () => import('./Page')` so the page is code-split.
3. Write `Page.tsx` with `CaseStudyLayout`. Each section can carry `provenance` tags (`historical`, `proposed`, `synthetic`).
4. Reuse `ArchitectureDiagram` by describing nodes (with `col`/`row` grid positions and a `step` order) and edges in an `architecture.ts`.
5. Register the meta in `src/projects/registry.ts`.
6. Link it from the timeline by adding the slug to an entry's `projectSlugs` in `src/content/timeline.ts`.
7. Run `npm test`: the registry test checks for duplicate slugs and broken timeline links.

The new page is available at `#/work/<your-slug>`, and its card appears on the home page automatically.

## Updating the timeline

Edit `src/content/timeline.ts`. Every field except `id` and `organization` is optional and is hidden when empty, so you can add dates and roles as you go:

```ts
{
  id: 'grubhub',
  organization: 'Grubhub',
  role: 'Your role title',   // placeholder
  start: 'YYYY',
  end: 'YYYY',
  summary: 'One line on the team and scope.',
  projectSlugs: ['geospatial-delivery-area-mapping'],
}
```

## Deploying to GitHub Pages

The workflow in `.github/workflows/deploy.yml` tests, builds, and deploys on every push to `main`.

One-time setup:

1. Push this repository to GitHub.
2. In the repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow manually from the **Actions** tab).

The site will be served at `https://nileshshukla.github.io/nilesh_shukla_portfolio/`.

Routing uses URL hashes (`#/work/<slug>`) and Vite builds with a relative base (`./`), so the same build works as a project site, a user site (`nileshshukla.github.io`), or behind a custom domain. For a custom domain, add a `public/CNAME` file containing the domain and configure DNS as described in the GitHub Pages docs.

## How the demo computes coverage

For each synthetic ZIP polygon:

1. Validate the delivery polygon (at least three vertices, finite coordinates, no self-intersections). Invalid geometry is flagged instead of producing coverage.
2. Prefilter by bounding-box overlap. This mirrors the spatial-index stage.
3. Intersect exactly with `@turf/intersect`.
4. Measure geodesic area with `@turf/area`, not screen pixels.
5. `coverage % = overlap area / ZIP area × 100`, rounded to 4 decimal places.
6. Eligible when `coverage ≥ threshold` (inclusive) and the overlap is greater than zero.
