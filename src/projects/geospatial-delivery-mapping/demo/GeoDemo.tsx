import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { DeliveryMap } from './DeliveryMap';
import {
  DEFAULT_THRESHOLD_PCT,
  NEAR_THRESHOLD_BAND,
  evaluateCoverage,
  prepareZips,
  ringAreaM2,
  type ZipCoverage,
} from './geo';
import { MAX_SCALE, MIN_SCALE, nudgeShape, scaleShape, shapeToRing } from './delivery';
import { INITIAL_DELIVERY, buildSyntheticZips } from './syntheticData';
import { ProvenanceTag } from '../../../components/ui/Provenance';
import { AlertIcon, ResetIcon } from '../../../components/ui/icons';

type Filter = 'all' | 'eligible' | 'ineligible';

const km2 = (m2: number) => (m2 / 1e6).toFixed(2);
const NUDGE_KM = 0.5;

function Panel({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface/80 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{title}</h4>
        {aside}
      </div>
      {children}
    </section>
  );
}

function rangeFill(value: number, min: number, max: number): CSSProperties {
  return { '--fill': `${((value - min) / (max - min)) * 100}%` } as CSSProperties;
}

function StatusPill({ r }: { r: ZipCoverage }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
          r.eligible ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-rose-400/30 bg-rose-400/10 text-rose-300'
        }`}
      >
        <span className={`size-1.5 rounded-full ${r.eligible ? 'bg-emerald-400' : 'bg-rose-400'}`} />
        {r.eligible ? 'Eligible' : 'Ineligible'}
      </span>
      {r.nearThreshold && (
        <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300" title={`Within ±${NEAR_THRESHOLD_BAND} pp of the threshold`}>
          Near threshold
        </span>
      )}
    </span>
  );
}

function CoverageBar({ pct, threshold, eligible }: { pct: number; threshold: number; eligible: boolean }) {
  return (
    <div className="relative h-1.5 w-24 rounded-full bg-white/[0.07] sm:w-32" aria-hidden="true">
      <div className={`absolute inset-y-0 left-0 rounded-full ${eligible ? 'bg-emerald-400' : 'bg-rose-400/80'}`} style={{ width: `${pct}%` }} />
      <div className="absolute -inset-y-1 w-px bg-amber-300" style={{ left: `${threshold}%` }} />
    </div>
  );
}

export function GeoDemo() {
  const zips = useMemo(() => prepareZips(buildSyntheticZips()), []);
  const [shape, setShape] = useState(INITIAL_DELIVERY);
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD_PCT);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  const ring = useMemo(() => shapeToRing(shape), [shape]);
  const run = useMemo(() => evaluateCoverage(zips, ring, threshold), [zips, ring, threshold]);
  const deliveryKm2 = useMemo(() => ringAreaM2(ring) / 1e6, [ring]);

  const sorted = useMemo(
    () => [...run.results].sort((a, b) => b.coveragePct - a.coveragePct || a.id.localeCompare(b.id)),
    [run],
  );
  const rows = sorted.filter((r) => (filter === 'all' ? true : filter === 'eligible' ? r.eligible : !r.eligible));
  const focus = run.results.find((r) => r.id === hoveredId) ?? sorted.find((r) => r.intersectionAreaM2 > 0 && !r.eligible) ?? sorted[0];

  const isPristine = shape === INITIAL_DELIVERY && threshold === DEFAULT_THRESHOLD_PCT;
  const reset = () => {
    setShape(INITIAL_DELIVERY);
    setThreshold(DEFAULT_THRESHOLD_PCT);
    setFilter('all');
  };

  const { stats } = run;
  const funnel = [
    { label: 'ZIP polygons', value: stats.totalZips, note: 'full reference set' },
    { label: 'Bounding-box candidates', value: stats.candidates, note: 'spatial-index prefilter' },
    { label: 'Actually intersect', value: stats.intersecting, note: 'exact intersection' },
    { label: `Eligible (≥ ${threshold}%)`, value: stats.eligible, note: 'business rule' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
        <ProvenanceTag kind="synthetic" />
        <span>Generated ZIP cells and a hand-drawn delivery polygon. Labels such as “B3” are not real ZIP codes.</span>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_310px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="relative isolate min-h-[380px] flex-1 overflow-hidden rounded-2xl border border-line bg-[#070a12] sm:min-h-[520px]">
            <DeliveryMap
              zips={zips}
              run={run}
              shape={shape}
              ring={ring}
              hoveredId={hoveredId}
              onHover={setHoveredId}
              onShapeChange={setShape}
            />
            {focus && (
              <ZipInspector
                r={focus}
                threshold={threshold}
                className="glass pointer-events-none absolute bottom-10 left-3 z-[500] hidden w-64 shadow-xl sm:block"
              />
            )}
            <p className="pointer-events-none absolute right-3 top-3 z-[500] hidden max-w-[260px] rounded-lg bg-black/60 px-3 py-2 text-[11px] leading-snug text-ink-muted md:block">
              Drag the polygon or the <span className="text-sky-300">blue handle</span> to move it, the{' '}
              <span className="text-violet-300">corner handle</span> to resize it, and the white points to reshape it.
            </p>
          </div>

          {focus && <ZipInspector r={focus} threshold={threshold} className="bg-surface/80 sm:hidden" />}

          <ul className="flex flex-wrap gap-x-5 gap-y-2 rounded-2xl border border-line bg-surface/80 px-4 py-3 text-xs text-ink-muted" aria-label="Map legend">
            <Legend swatch="bg-emerald-500/50 border-emerald-400">Eligible ZIP</Legend>
            <Legend swatch="bg-rose-500/30 border-rose-400">Ineligible ZIP</Legend>
            <Legend swatch="bg-violet-500/60 border-violet-300">Overlap area</Legend>
            <Legend swatch="border-dashed border-amber-300">Within ±{NEAR_THRESHOLD_BAND} pp of threshold</Legend>
            <Legend swatch="border-dashed border-sky-300 bg-sky-400/10">Delivery polygon</Legend>
          </ul>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 xl:content-start">
          <Panel title="Eligibility threshold" aside={<span className="font-mono text-lg font-semibold text-ink">{threshold}%</span>}>
            <input
              type="range"
              min={1}
              max={100}
              step={1}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="range"
              style={rangeFill(threshold, 1, 100)}
              aria-label="Eligibility threshold, percent of ZIP area covered"
            />
            <p className="mt-3 text-xs leading-relaxed text-ink-faint">
              A ZIP is eligible when coverage ≥ threshold. The original rule is 75%.
            </p>
          </Panel>

          <Panel title="Delivery area" aside={<span className="font-mono text-xs text-ink-muted">{deliveryKm2.toFixed(1)} km²</span>}>
            <label className="flex items-center justify-between text-xs text-ink-muted" htmlFor="geo-scale">
              <span>Size</span>
              <span className="font-mono">{Math.round(shape.scale * 100)}%</span>
            </label>
            <input
              id="geo-scale"
              type="range"
              min={MIN_SCALE * 100}
              max={MAX_SCALE * 100}
              step={1}
              value={Math.round(shape.scale * 100)}
              onChange={(e) => setShape((s) => scaleShape(s, Number(e.target.value) / 100))}
              className="range mt-2"
              style={rangeFill(shape.scale * 100, MIN_SCALE * 100, MAX_SCALE * 100)}
            />
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-ink-muted">Move {NUDGE_KM} km</span>
              <div className="grid grid-cols-3 gap-1" role="group" aria-label="Move delivery area">
                <span />
                <NudgeButton label="Move north" onClick={() => setShape((s) => nudgeShape(s, 0, NUDGE_KM))}>↑</NudgeButton>
                <span />
                <NudgeButton label="Move west" onClick={() => setShape((s) => nudgeShape(s, -NUDGE_KM, 0))}>←</NudgeButton>
                <NudgeButton label="Move south" onClick={() => setShape((s) => nudgeShape(s, 0, -NUDGE_KM))}>↓</NudgeButton>
                <NudgeButton label="Move east" onClick={() => setShape((s) => nudgeShape(s, NUDGE_KM, 0))}>→</NudgeButton>
              </div>
            </div>
          </Panel>

          <Panel title="Pipeline funnel">
            <ol className="space-y-2.5">
              {funnel.map((f) => (
                <li key={f.label}>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-ink">{f.label}</span>
                    <span className="font-mono font-semibold text-ink">{f.value}</span>
                  </div>
                  <div className="mt-1 h-1 rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-400 transition-all"
                      style={{ width: `${(f.value / stats.totalZips) * 100}%` }}
                    />
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-ink-faint">{f.note}</p>
                </li>
              ))}
            </ol>
          </Panel>

          <button
            type="button"
            onClick={reset}
            disabled={isPristine}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line-strong px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-2 xl:col-span-1"
          >
            <ResetIcon className="size-4" /> Reset demo
          </button>
        </div>
      </div>

      {!run.valid && (
        <div role="alert" className="flex gap-3 rounded-2xl border border-rose-400/30 bg-rose-400/[0.07] p-4 text-sm text-rose-100">
          <AlertIcon className="mt-0.5 size-5 shrink-0 text-rose-300" />
          <div>
            <p className="font-semibold">Invalid geometry: {run.invalidReason}</p>
            <p className="mt-1 text-rose-100/80">
              The pipeline would quarantine this boundary (or repair it with make_valid if the area change is within
              tolerance) instead of publishing coverage computed from bad geometry. Drag the points back, or reset.
            </p>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-line bg-surface/80">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h4 className="text-sm font-semibold text-ink">Restaurant → ZIP eligibility</h4>
          <div role="group" aria-label="Filter ZIP codes" className="flex gap-1 rounded-lg border border-line bg-white/[0.02] p-0.5 text-xs">
            {(
              [
                ['all', `All ${run.results.length}`],
                ['eligible', `Eligible ${stats.eligible}`],
                ['ineligible', `Ineligible ${run.results.length - stats.eligible}`],
              ] as [Filter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={`rounded-md px-2.5 py-1 transition ${filter === key ? 'bg-white/[0.08] text-ink' : 'text-ink-muted hover:text-ink'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="sticky top-0 bg-elevated text-[11px] uppercase tracking-[0.1em] text-ink-faint">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">ZIP</th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold">ZIP area</th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold">Overlap</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Coverage</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line font-mono text-[13px]">
              {rows.map((r) => (
                <tr
                  key={r.id}
                  data-zip={r.id}
                  onMouseEnter={() => setHoveredId(r.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`transition ${hoveredId === r.id ? 'bg-white/[0.05]' : ''}`}
                >
                  <td className="px-4 py-2 font-semibold text-ink">{r.id}</td>
                  <td className="px-4 py-2 text-right text-ink-muted">{km2(r.zipAreaM2)} km²</td>
                  <td className="px-4 py-2 text-right text-ink-muted">{km2(r.intersectionAreaM2)} km²</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-3">
                      <span className={`w-16 text-right ${r.eligible ? 'text-emerald-300' : 'text-ink-muted'}`}>{r.coveragePct.toFixed(2)}%</span>
                      <CoverageBar pct={r.coveragePct} threshold={threshold} eligible={r.eligible} />
                    </div>
                  </td>
                  <td className="px-4 py-2 font-sans">
                    <StatusPill r={r} />
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center font-sans text-ink-faint">
                    No ZIP codes in this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-4 py-3 text-xs text-ink-faint">
          Areas are geodesic (computed on the sphere from WGS84 coordinates with Turf.js), not screen pixels. Coverage is
          rounded to 4 decimal places before the ≥ comparison, and a ZIP with no overlap is never eligible.
        </p>
      </div>
    </div>
  );
}

function ZipInspector({ r, threshold, className = '' }: { r: ZipCoverage; threshold: number; className?: string }) {
  return (
    <div className={`rounded-xl border border-line p-3 text-xs ${className}`} aria-live="polite">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm font-semibold text-ink">ZIP {r.id}</span>
        <StatusPill r={r} />
      </div>
      <dl className="mt-2 space-y-1 font-mono text-[11.5px] text-ink-muted">
        <div className="flex justify-between">
          <dt>Overlap</dt>
          <dd className="text-violet-200">{km2(r.intersectionAreaM2)} km²</dd>
        </div>
        <div className="flex justify-between">
          <dt>ZIP area</dt>
          <dd>{km2(r.zipAreaM2)} km²</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-1">
          <dt>Coverage</dt>
          <dd className={r.eligible ? 'text-emerald-300' : 'text-rose-300'}>{r.coveragePct.toFixed(2)}%</dd>
        </div>
      </dl>
      <p className="mt-2 font-mono text-[10.5px] leading-snug text-ink-faint">
        {km2(r.intersectionAreaM2)} ÷ {km2(r.zipAreaM2)} × 100 {r.eligible ? '≥' : '<'} {threshold}%
      </p>
    </div>
  );
}

function NudgeButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-8 place-items-center rounded-lg border border-line text-sm text-ink-muted transition hover:border-line-strong hover:bg-white/5 hover:text-ink"
    >
      {children}
    </button>
  );
}

function Legend({ swatch, children }: { swatch: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span className={`size-3.5 shrink-0 rounded-[4px] border ${swatch}`} />
      {children}
    </li>
  );
}
