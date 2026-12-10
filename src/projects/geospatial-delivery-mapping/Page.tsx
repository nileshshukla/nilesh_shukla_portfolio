import type { ReactNode } from 'react';
import { CaseStudyLayout, type CaseStudySection } from '../../components/case-study/CaseStudyLayout';
import { ArchitectureDiagram } from '../../components/architecture/ArchitectureDiagram';
import { CodeBlock } from '../../components/ui/CodeBlock';
import { Tabs } from '../../components/ui/Tabs';
import { ProvenanceTag } from '../../components/ui/Provenance';
import { GeoDemo } from './demo/GeoDemo';
import { architectureEdges, architectureNodes } from './architecture';
import { geospatialDeliveryMapping as meta } from './meta';
import { airflowPy, geopandasPy, postgisSql, sedonaPy } from './snippets';

function Prose({ children }: { children: ReactNode }) {
  return <div className="max-w-3xl space-y-4 text-[15px] leading-relaxed text-ink-muted [&_strong]:font-semibold [&_strong]:text-ink">{children}</div>;
}

function Card({ title, children, accent = 'violet' }: { title: string; children: ReactNode; accent?: 'violet' | 'sky' | 'emerald' | 'amber' }) {
  const bar = { violet: 'from-violet-400/70', sky: 'from-sky-400/70', emerald: 'from-emerald-400/70', amber: 'from-amber-400/70' }[accent];
  return (
    <div className="card relative overflow-hidden p-5">
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${bar} to-transparent`} />
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-ink-muted [&_strong]:text-ink">{children}</div>
    </div>
  );
}

function Decision({ title, problem, approach, tradeoff }: { title: string; problem: ReactNode; approach: ReactNode; tradeoff: ReactNode }) {
  return (
    <div className="card p-5 sm:p-6">
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <dl className="mt-4 grid gap-4 text-sm leading-relaxed md:grid-cols-3">
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-rose-300/80">Problem</dt>
          <dd className="mt-1 text-ink-muted">{problem}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-300/80">Approach</dt>
          <dd className="mt-1 text-ink-muted">{approach}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-300/80">Trade-off</dt>
          <dd className="mt-1 text-ink-muted">{tradeoff}</dd>
        </div>
      </dl>
    </div>
  );
}

function Formula() {
  return (
    <div className="card overflow-hidden">
      <div className="grid gap-px bg-line md:grid-cols-2">
        <div className="bg-surface p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Coverage</p>
          <p className="mt-3 font-mono text-lg text-ink sm:text-xl">
            coverage % = <span className="text-violet-300">area(delivery ∩ ZIP)</span> ÷ <span className="text-sky-300">area(ZIP)</span> × 100
          </p>
        </div>
        <div className="bg-surface p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Business rule</p>
          <p className="mt-3 font-mono text-lg text-ink sm:text-xl">
            eligible ⇔ coverage % <span className="text-emerald-300">≥ 75</span>
          </p>
        </div>
      </div>
    </div>
  );
}

const TOOLS: { tool: string; role: string; when: string }[] = [
  { tool: 'GeoJSON', role: 'Interchange format for boundaries at the edges of the system (ingest, debugging, the demo on this page).', when: 'Always at boundaries. Store as WKB/GeoParquet internally for size and speed.' },
  { tool: 'PostGIS', role: 'Indexed spatial joins, ST_Intersection, and geodesic ST_Area in SQL, with transactional upserts.', when: 'Default choice while the data fits comfortably on one well-sized database.' },
  { tool: 'Python + Shapely', role: 'Validation, make_valid repair, geometry hashing, and unit-testable geometry logic.', when: 'Validation and normalization steps, and tests for edge cases.' },
  { tool: 'GeoPandas', role: 'Batch overlay and sjoin backed by an STRtree index; easy to reason about and test.', when: 'Single-machine batch jobs and analysis when PostGIS isn’t in the stack.' },
  { tool: 'R-tree / STRtree / GiST', role: 'Bounding-box index that turns restaurant × ZIP into a small set of candidate pairs.', when: 'Always. It is what removes the Cartesian join.' },
  { tool: 'Apache Airflow', role: 'Orchestrates detect → validate → compute → quality gate → export, with retries and backfills.', when: 'Scheduled and event-triggered runs, plus controlled backfills when the rule or ZIP vintage changes.' },
  { tool: 'Spark + Apache Sedona', role: 'Distributed spatial joins with spatial partitioning, or a broadcast index of the small ZIP side.', when: 'Only when restaurant count or polygon complexity outgrows a single machine’s run-time budget.' },
];

const CHECKS: { check: string; why: string; action: string }[] = [
  { check: 'Geometry validity rate', why: 'Bad polygons produce confident but wrong coverage.', action: 'Quarantine and alert above tolerance' },
  { check: '0 ≤ coverage_pct ≤ 100', why: 'Catches unit or CRS mistakes immediately.', action: 'Fail the run' },
  { check: 'Σ overlap per restaurant ≤ its delivery area', why: 'An invariant that is cheap to check and hard to fake.', action: 'Fail the run' },
  { check: 'Unique (restaurant_id, zip, vintage)', why: 'Guarantees idempotent upserts and clean exports.', action: 'Fail the run' },
  { check: 'Snapshot diff vs. last export', why: 'Large swings usually mean an upstream change, not reality.', action: 'Block export pending review' },
  { check: 'Active restaurants with zero eligible ZIPs', why: 'Could be legitimate (tiny areas) or a broken boundary.', action: 'Report for triage' },
  { check: 'Partner schema contract', why: 'The consumer must never receive a malformed feed.', action: 'Block export' },
];

export default function GeospatialDeliveryMappingPage() {
  const sections: CaseStudySection[] = [
    {
      id: 'overview',
      title: 'Project overview',
      navLabel: 'Overview',
      provenance: ['historical'],
      content: (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Prose>
              <p>
                At Grubhub, I worked on translating restaurant delivery areas into the shape Apple Maps needed.{' '}
                <strong>Apple Maps required restaurant delivery availability at the ZIP code level.</strong> Grubhub
                defined each restaurant’s delivery area as an <strong>irregular geographic polygon</strong> made of
                latitude/longitude coordinates, not as a list of ZIP codes.
              </p>
              <p>
                The job was to turn those polygons into a dependable answer to one question per restaurant and ZIP:{' '}
                <em>is this restaurant available here?</em> The answer came from a single, explicit rule based on how
                much of the ZIP’s area the delivery polygon covers.
              </p>
            </Prose>
          </div>
          <Card title="What is on this page" accent="sky">
            <p>
              <ProvenanceTag kind="historical" /> The business problem, the 75% rule, and my role.
            </p>
            <p>
              <ProvenanceTag kind="synthetic" /> An interactive demo on generated data that applies the same rule.
            </p>
            <p>
              <ProvenanceTag kind="proposed" /> How I would build this at scale today: architecture, trade-offs, and
              reliability.
            </p>
          </Card>
        </div>
      ),
    },
    {
      id: 'challenge',
      title: 'Business challenge',
      navLabel: 'Challenge',
      provenance: ['historical'],
      intro: 'The two sides described geography in different ways, and almost no delivery polygon lines up with ZIP boundaries.',
      content: (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card title="Two spatial languages" accent="sky">
              <p>
                Delivery areas were <strong>polygons</strong>. The partner needed <strong>ZIP codes</strong>. Every
                restaurant’s boundary had to be expressed in the other system’s units.
              </p>
            </Card>
            <Card title="Partial overlap is the norm">
              <p>
                A delivery polygon typically covers some ZIPs completely, others partly, and some only at the edges. A
                binary “touches / doesn’t touch” test would advertise availability in ZIPs that are barely served.
              </p>
            </Card>
            <Card title="A rule everyone can explain" accent="emerald">
              <p>
                The rule had to be simple to state, deterministic to compute, and conservative enough that a listed ZIP
                is genuinely served.
              </p>
            </Card>
          </div>
          <Formula />
          <Prose>
            <p>
              <strong>Why the ZIP’s area is the denominator.</strong> The question a ZIP-level consumer asks is “can
              most of this ZIP order from this restaurant?”, so coverage is measured as a share of the ZIP, not of the
              restaurant’s delivery area. A restaurant with a huge delivery area does not automatically qualify for a
              ZIP it only grazes.
            </p>
            <p>
              <strong>What the 75% threshold implies.</strong> A higher threshold lists fewer ZIPs but makes each
              listing more trustworthy; a lower one lists more ZIPs at the risk of showing a restaurant to customers
              outside its real delivery area. You can feel this trade-off directly with the slider below.
            </p>
          </Prose>
        </div>
      ),
    },
    {
      id: 'demo',
      title: 'Interactive geospatial demonstration',
      navLabel: 'Interactive demo',
      provenance: ['synthetic'],
      intro: (
        <>
          Move, resize, or reshape the delivery polygon and change the threshold. Every change re-runs the same stages
          as the pipeline: validate the polygon, prefilter ZIPs by bounding box, intersect, measure geodesic area,
          and apply the rule. Hover a ZIP (or tap it on mobile) to see its calculation.
        </>
      ),
      content: <GeoDemo />,
    },
    {
      id: 'architecture',
      title: 'System architecture',
      navLabel: 'Architecture',
      provenance: ['proposed'],
      intro: (
        <>
          A modern reference architecture. The inputs (delivery polygons and ZIP boundaries) and the required output
          (ZIP-level availability for Apple Maps) come from the original problem; the stages in between are how I would
          build it today, not a description of Grubhub’s internal systems. Select any component to see what it owns.
        </>
      ),
      content: (
        <ArchitectureDiagram
          nodes={architectureNodes}
          edges={architectureEdges}
          initialNodeId="index"
          ariaLabel="Architecture: from restaurant delivery boundaries and ZIP boundaries to the Apple Maps export"
        />
      ),
    },
    {
      id: 'decisions',
      title: 'Engineering decisions and trade-offs',
      navLabel: 'Decisions & trade-offs',
      provenance: ['proposed'],
      intro: 'The choices that decide whether a coverage pipeline is correct, cheap, and explainable.',
      content: (
        <div className="space-y-8">
          <div className="space-y-4">
            <Decision
              title="Coordinate reference systems and accurate area"
              problem={
                <>
                  Raw boundaries arrive in EPSG:4326 (degrees). Area in “square degrees” is meaningless, and Web
                  Mercator inflates area by roughly 1/cos²(latitude): about 1.7× at 40°N.
                </>
              }
              approach={
                <>
                  Store in 4326, but measure in an <strong>equal-area projection</strong> (for example EPSG:5070 for
                  the contiguous US, with separate CRSs for Alaska and Hawaii) or <strong>geodesically</strong> with
                  PostGIS <code className="font-mono text-ink">geography</code> or pyproj Geod. The demo here uses
                  geodesic area.
                </>
              }
              tradeoff={
                <>
                  Geodesic maths is the most accurate and region-agnostic but slower; projecting once to an equal-area
                  CRS is fast and accurate within its region. Because coverage is a ratio, small distortions partly
                  cancel, but large rural ZIPs make it unsafe to rely on that.
                </>
              }
            />
            <Decision
              title="Irregular and invalid polygons"
              problem={
                <>
                  Self-intersections (bow-ties), duplicate or unclosed vertices, slivers, holes, and multipart areas.
                  Intersection on invalid geometry can throw, or worse, silently return the wrong area.
                </>
              }
              approach={
                <>
                  Validate with reasons (<code className="font-mono text-ink">ST_IsValidReason</code>), repair with{' '}
                  <code className="font-mono text-ink">make_valid</code>, and accept the repair only if the area changes
                  within a tolerance. Otherwise quarantine and report. Try it: drag a vertex across the polygon in the
                  demo.
                </>
              }
              tradeoff={
                <>
                  Auto-repair keeps coverage flowing but can quietly change a restaurant’s area; quarantine is safer
                  but needs an owner and an SLA for fixing records.
                </>
              }
            />
            <Decision
              title="Spatial indexing instead of a Cartesian join"
              problem={<>Comparing every restaurant with every ZIP is O(R × Z) exact intersections, and almost all pairs are far apart.</>}
              approach={
                <>
                  Index ZIP polygons once per vintage (GiST / STRtree), use bounding-box overlap to find candidates,
                  confirm with an exact intersects predicate, then intersect. The demo’s funnel shows the same
                  narrowing.
                </>
              }
              tradeoff={
                <>
                  Index build and maintenance cost is tiny compared with the work it removes. Very large or
                  long, thin polygons have loose bounding boxes; subdividing them first (for example with{' '}
                  <code className="font-mono text-ink">ST_Subdivide</code>) tightens the prefilter.
                </>
              }
            />
            <Decision
              title="Edge cases around the 75% threshold"
              problem={
                <>
                  Floating-point noise around exactly 75%, coverage shifting when geometry is simplified, and small
                  boundary edits that flip a ZIP in and out of eligibility from run to run.
                </>
              }
              approach={
                <>
                  Define the rule precisely: <strong>inclusive ≥</strong>, compared after rounding to a fixed
                  precision. Never simplify geometry before the final area calculation. Flag pairs within a small band
                  of the threshold and track eligibility flips per run.
                </>
              }
              tradeoff={
                <>
                  A hysteresis band (for example, stay eligible until coverage drops below 73%) reduces flapping but
                  makes the rule harder to explain. I would only add it if flip monitoring showed real churn.
                </>
              }
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold text-ink">Where each tool fits</h3>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-elevated text-[11px] uppercase tracking-[0.1em] text-ink-faint">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Tool</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Role in the design</th>
                    <th scope="col" className="px-4 py-3 font-semibold">When I would reach for it</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {TOOLS.map((t) => (
                    <tr key={t.tool} className="align-top">
                      <th scope="row" className="whitespace-nowrap px-4 py-3 font-mono text-[13px] font-semibold text-ink">{t.tool}</th>
                      <td className="px-4 py-3 text-ink-muted">{t.role}</td>
                      <td className="px-4 py-3 text-ink-muted">{t.when}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-ink">Implementation sketches</h3>
            <p className="mt-1 text-sm text-ink-muted">Illustrative code for the proposed design. Not code from the original project.</p>
            <div className="mt-4">
              <Tabs
                label="Implementation sketches"
                items={[
                  { id: 'postgis', label: 'PostGIS', content: <CodeBlock code={postgisSql} language="sql" title="coverage.sql" /> },
                  { id: 'geopandas', label: 'GeoPandas', content: <CodeBlock code={geopandasPy} language="python" title="coverage.py" /> },
                  { id: 'sedona', label: 'Spark + Sedona', content: <CodeBlock code={sedonaPy} language="python" title="coverage_spark.py" /> },
                  { id: 'airflow', label: 'Airflow DAG', content: <CodeBlock code={airflowPy} language="python" title="delivery_zip_coverage.py" /> },
                ]}
              />
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'scalability',
      title: 'Scalability and reliability',
      navLabel: 'Scale & reliability',
      provenance: ['proposed'],
      intro: 'How the pipeline stays cheap as data grows, and stays correct when it is rerun, retried, or audited.',
      content: (
        <div className="space-y-8">
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Incremental processing" accent="sky">
              <p>
                Hash each restaurant’s <strong>normalized</strong> geometry (for example SHA-256 of canonical WKB). Only
                restaurants whose hash changed, plus new and deleted ones, are recomputed. Deleted restaurants produce
                tombstones so their ZIPs are removed from the next export.
              </p>
              <p>
                A new ZIP boundary vintage or a rule change is a deliberate, versioned <strong>full recompute</strong>,
                run as an Airflow backfill and reviewed through the same quality gate.
              </p>
            </Card>
            <Card title="Idempotency and reproducibility">
              <p>
                Every run records a manifest: boundary snapshot, ZIP vintage, threshold, precision, CRS, and library
                versions. Writes are upserts keyed by <code className="font-mono text-ink">(restaurant_id, zip, zip_vintage)</code>,
                so a retried task converges to the same state instead of duplicating rows.
              </p>
              <p>
                Exports are immutable, versioned files. Given a manifest, any past delivery can be rebuilt and
                explained.
              </p>
            </Card>
            <Card title="Scaling path" accent="emerald">
              <p>
                The ZIP side is small (the US has roughly 33,000 ZCTAs) and changes rarely, so it is indexed once or
                broadcast. Cost grows with the number of restaurants and the vertex complexity of their polygons.
              </p>
              <p>
                Start with PostGIS or GeoPandas. Move the compute step to Spark + Sedona only when run time or memory
                outgrows one machine; the stage boundaries, checks, and outputs stay the same.
              </p>
            </Card>
            <Card title="ZIP codes are not polygons" accent="amber">
              <p>
                USPS ZIP codes are delivery routes. Boundary datasets such as Census ZCTAs approximate them, and some
                ZIPs (PO boxes, single buildings) have no meaningful area. The pipeline should state which boundary
                product and vintage it uses and handle ZIPs that have no polygon explicitly.
              </p>
            </Card>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-ink">Data quality gate</h3>
            <p className="mt-1 text-sm text-ink-muted">Checks run before every export. If a blocking check fails, the previous good export stays live.</p>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-elevated text-[11px] uppercase tracking-[0.1em] text-ink-faint">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Check</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Why it matters</th>
                    <th scope="col" className="px-4 py-3 font-semibold">On failure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {CHECKS.map((c) => (
                    <tr key={c.check} className="align-top">
                      <th scope="row" className="px-4 py-3 font-mono text-[13px] font-semibold text-ink">{c.check}</th>
                      <td className="px-4 py-3 text-ink-muted">{c.why}</td>
                      <td className="px-4 py-3 text-ink-muted">{c.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'value',
      title: 'Business value',
      navLabel: 'Business value',
      content: (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card p-6">
            <ProvenanceTag kind="historical" />
            <h3 className="mt-3 text-base font-semibold text-ink">What the work delivered</h3>
            <div className="mt-2 space-y-2 text-sm leading-relaxed text-ink-muted">
              <p>
                It expressed Grubhub restaurant availability in the ZIP code format Apple Maps required, derived directly
                from Grubhub’s own delivery boundaries rather than maintained by hand.
              </p>
              <p>
                It replaced a fuzzy question (“does this restaurant serve this ZIP?”) with one explicit, measurable
                rule: coverage of at least 75% of the ZIP’s area.
              </p>
            </div>
          </div>
          <div className="card p-6">
            <ProvenanceTag kind="proposed" />
            <h3 className="mt-3 text-base font-semibold text-ink">Why this design holds up</h3>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed text-ink-muted">
              <li><strong className="text-ink">Explainable:</strong> every listing traces back to an overlap area, a ZIP area, and a threshold.</li>
              <li><strong className="text-ink">Tunable:</strong> the threshold is configuration, so product trade-offs don’t need a redesign.</li>
              <li><strong className="text-ink">Auditable:</strong> run manifests and versioned exports make any past answer reproducible.</li>
              <li><strong className="text-ink">Reusable:</strong> the same pipeline can target other geographies (counties, neighbourhoods, grid cells) or other partners.</li>
            </ul>
          </div>
        </div>
      ),
    },
  ];

  return (
    <CaseStudyLayout
      meta={meta}
      lead={
        <>
          Apple Maps needed restaurant delivery availability by ZIP code; Grubhub described delivery areas as irregular
          polygons. This case study covers the rule I applied to bridge the two, an interactive demonstration of it, and
          how I would engineer it at scale today.
        </>
      }
      facts={[
        { label: 'Organization', value: 'Grubhub' },
        { label: 'Data consumer', value: 'Apple Maps' },
        { label: 'Input', value: 'Restaurant delivery polygons (lat/lng)' },
        { label: 'Output', value: 'Restaurant → ZIP code availability' },
        { label: 'Eligibility rule', value: 'Delivery polygon covers ≥ 75% of the ZIP’s area' },
        { label: 'Demo data', value: 'Synthetic only' },
      ]}
      sections={sections}
    />
  );
}
