import React, { useMemo, useState } from 'react';

const palette = {
  bg: '#0f1720',
  surface: '#16212e',
  card: '#1c2a3a',
  border: '#2a3b4f',
  accent: '#34c08a',
  accent2: '#f0a43a',
  text: '#eef4f8',
  sub: '#a9bccd',
  warn: '#e2603f',
};

const space = (n: number) => `${n * 8}px`;

function Logo() {
  return (
    <svg width="38" height="38" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#16212e" stroke={palette.accent} strokeWidth="2" />
      <path d="M10 30c4-6 10-6 14 0s10 6 14 0" stroke={palette.accent} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M10 22c4-6 10-6 14 0s10 6 14 0" stroke={palette.accent2} strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      <circle cx="24" cy="14" r="3" fill={palette.accent2} />
    </svg>
  );
}

function Icon({ name }: { name: string }) {
  const common = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: palette.accent, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'fabric':
      return (<svg {...common}><circle cx="7" cy="7" r="2.5" /><circle cx="17" cy="8" r="2" /><circle cx="12" cy="15" r="3" /><path d="M7 9.5 12 12M17 10l-5 2" /></svg>);
    case 'thermo':
      return (<svg {...common}><path d="M14 14.76V5a2 2 0 0 0-4 0v9.76a4 4 0 1 0 4 0Z" /><path d="M12 16v-4" /></svg>);
    case 'atlas':
      return (<svg {...common}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z" /><path d="M9 7h6M9 11h4" /></svg>);
    case 'api':
      return (<svg {...common}><path d="M8 3 4 7l4 4M16 3l4 4-4 4M14 5l-4 14" /></svg>);
    default:
      return null;
  }
}

type SoilType = 'Soft Clay' | 'Stiff Clay' | 'Silty Sand' | 'Dense Sand' | 'Glacial Till';

const soilDefaults: Record<SoilType, { fines: number; pi: number }> = {
  'Soft Clay': { fines: 85, pi: 35 },
  'Stiff Clay': { fines: 78, pi: 28 },
  'Silty Sand': { fines: 22, pi: 6 },
  'Dense Sand': { fines: 8, pi: 2 },
  'Glacial Till': { fines: 45, pi: 14 },
};

function predict(soil: SoilType, moisture: number, density: number, temp: number) {
  const d = soilDefaults[soil];
  // simple illustrative correlation-style formulas
  const plasticityFactor = 1 + d.pi / 50;
  const strength = Math.max(
    5,
    Math.round((density / 1.6) * (120 - d.fines) * (1 - moisture / 120) * (1 - (temp - 20) * 0.004))
  );
  const stiffness = Math.max(3, Math.round(strength * (0.9 + (100 - moisture) / 200) * (1 - (temp - 20) * 0.003)));
  const permeability = Math.max(
    0.0001,
    Number((Math.pow(10, -2 - d.fines / 18) * (1 + moisture / 200)).toFixed(6))
  );
  const thermalCond = Number((0.8 + density * 0.55 + moisture * 0.012 - d.fines * 0.002).toFixed(2));
  const consolidation = Math.round(plasticityFactor * d.fines * (moisture / 30) * (1 + (temp - 20) * 0.01));
  const confidence = Math.min(98, Math.round(72 + (100 - Math.abs(d.fines - 40)) * 0.12 + (temp <= 40 ? 8 : 0)));
  return { strength, stiffness, permeability, thermalCond, consolidation, confidence };
}

const atlasData = [
  { id: 'C-101', name: 'Undrained shear strength vs. PI', cls: 'CH/CL', state: 'NC', src: 'Skempton (rev.)', conf: 'High' },
  { id: 'C-214', name: 'Hydraulic conductivity vs. void ratio', cls: 'ML/SM', state: 'Compacted', src: 'Fabric-corrected', conf: 'Medium' },
  { id: 'T-038', name: 'Thermal conductivity vs. saturation', cls: 'All', state: 'Variable', src: 'Johansen-Lu', conf: 'High' },
  { id: 'T-052', name: 'Thermal softening of clay strength', cls: 'CH', state: 'OC', src: 'Energy-pile dataset', conf: 'Medium' },
  { id: 'F-007', name: 'Particle orientation index vs. anisotropy', cls: 'CL', state: 'Sedimented', src: 'micro-CT', conf: 'High' },
  { id: 'C-330', name: 'Compression index vs. natural moisture', cls: 'CH/MH', state: 'NC', src: 'Terzaghi atlas', conf: 'High' },
];

export default function App() {
  const [soil, setSoil] = useState<SoilType>('Soft Clay');
  const [moisture, setMoisture] = useState(38);
  const [density, setDensity] = useState(1.7);
  const [temp, setTemp] = useState(20);
  const [ran, setRan] = useState(false);
  const [query, setQuery] = useState('');

  const result = useMemo(() => predict(soil, moisture, density, temp), [soil, moisture, density, temp]);

  const filtered = atlasData.filter(
    (r) => r.name.toLowerCase().includes(query.toLowerCase()) || r.cls.toLowerCase().includes(query.toLowerCase())
  );

  const thermalNote = temp > 40;

  return (
    <div style={{ background: palette.bg, color: palette.text, minHeight: '100vh', fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif', lineHeight: 1.55 }}>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        input[type=range] { accent-color: ${palette.accent}; width: 100%; }
        button.primary:hover { filter: brightness(1.08); }
        a { color: ${palette.accent}; }
      `}</style>

      {/* Header */}
      <header style={{ borderBottom: `1px solid ${palette.border}`, position: 'sticky', top: 0, background: 'rgba(15,23,32,0.92)', backdropFilter: 'blur(8px)', zIndex: 10 }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: `${space(1.5)} ${space(2.5)}`, display: 'flex', alignItems: 'center', gap: space(1.5), flexWrap: 'wrap' }}>
          <Logo />
          <div style={{ marginRight: 'auto' }}>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: 0.3 }}>SoilTwin</div>
            <div style={{ fontSize: 13, color: palette.sub }}>Multi-Scale Predictive Soil Behavior Engine</div>
          </div>
          <nav style={{ display: 'flex', gap: space(2), fontSize: 14, color: palette.sub }}>
            <a href="#modules" style={{ textDecoration: 'none', color: palette.sub }}>Modules</a>
            <a href="#engine" style={{ textDecoration: 'none', color: palette.sub }}>Engine</a>
            <a href="#atlas" style={{ textDecoration: 'none', color: palette.sub }}>Atlas</a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: `${space(7)} ${space(2.5)} ${space(5)}`, textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: space(1), background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: 999, padding: `${space(0.75)} ${space(2)}`, fontSize: 13, color: palette.accent, marginBottom: space(3) }}>
          <span style={{ width: 8, height: 8, borderRadius: 999, background: palette.accent }} /> Micro-to-macro correlations, productionized
        </div>
        <h1 style={{ fontSize: 'clamp(30px, 6vw, 52px)', lineHeight: 1.1, margin: `0 0 ${space(2.5)}`, maxWidth: 820, marginLeft: 'auto', marginRight: 'auto' }}>
          Predict soil behavior before you ever break ground.
        </h1>
        <p style={{ fontSize: 18, color: palette.sub, maxWidth: 640, margin: `0 auto ${space(4)}` }}>
          SoilTwin turns lab and field data into calibrated predictions of strength, deformation, permeability, and thermal response — built for energy piles, geothermal foundations, and buried infrastructure.
        </p>
        <div style={{ display: 'flex', gap: space(1.5), justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            data-cta="run-prediction"
            className="primary"
            onClick={() => { setRan(true); document.getElementById('engine')?.scrollIntoView({ behavior: 'smooth' }); }}
            style={{ background: palette.accent, color: '#08231a', border: 'none', borderRadius: 10, padding: `${space(1.75)} ${space(3.5)}`, fontSize: 16, fontWeight: 700, cursor: 'pointer' }}
          >
            Run a live prediction
          </button>
          <a href="#modules" style={{ background: 'transparent', color: palette.text, border: `1px solid ${palette.border}`, borderRadius: 10, padding: `${space(1.75)} ${space(3.5)}`, fontSize: 16, fontWeight: 600, textDecoration: 'none' }}>
            Explore modules
          </a>
        </div>
        <div style={{ marginTop: space(4), display: 'flex', gap: space(3), justifyContent: 'center', flexWrap: 'wrap', fontSize: 13, color: palette.sub }}>
          <span>Trusted patterns from AECOM, Fugro, Arup workflows</span>
        </div>
      </section>

      {/* Modules */}
      <section id="modules" style={{ maxWidth: 1100, margin: '0 auto', padding: `${space(4)} ${space(2.5)}` }}>
        <h2 style={{ fontSize: 26, marginBottom: space(1) }}>Four modules, one calibrated twin</h2>
        <p style={{ color: palette.sub, marginTop: 0, marginBottom: space(4), maxWidth: 600 }}>Each module links micro-scale evidence to macro-scale design parameters.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: space(2.5) }}>
          {[
            { icon: 'fabric', title: 'Fabric Quantifier', body: 'Ingests micro-CT and SEM imaging to compute quantitative fabric metrics — orientation, void structure, anisotropy — that feed property predictions.' },
            { icon: 'thermo', title: 'Thermo-Geo Module', body: 'Models temperature-dependent behavior for energy piles, buried cables, geothermal foundations, and permafrost-affected sites.' },
            { icon: 'atlas', title: 'Correlation Atlas', body: 'A searchable database of composition–classification–state–property correlations to fill data gaps and cross-check lab results.' },
            { icon: 'api', title: 'Design API', body: 'Hands off calibrated soil parameters directly into foundation and earthwork design tools — no manual re-entry.' },
          ].map((m) => (
            <div key={m.title} style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 14, padding: space(3) }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: palette.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: space(2) }}>
                <Icon name={m.icon} />
              </div>
              <h3 style={{ margin: `0 0 ${space(1)}`, fontSize: 18 }}>{m.title}</h3>
              <p style={{ margin: 0, color: palette.sub, fontSize: 15 }}>{m.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Engine / interactive */}
      <section id="engine" style={{ maxWidth: 1100, margin: '0 auto', padding: `${space(5)} ${space(2.5)}` }}>
        <h2 style={{ fontSize: 26, marginBottom: space(1) }}>Live prediction engine</h2>
        <p style={{ color: palette.sub, marginTop: 0, marginBottom: space(4), maxWidth: 640 }}>Set your sample inputs and watch design parameters recalibrate in real time. This demo uses illustrative correlations.</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: space(3) }}>
          {/* Inputs */}
          <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 14, padding: space(3) }}>
            <h3 style={{ marginTop: 0, fontSize: 18 }}>Sample inputs</h3>

            <label style={{ display: 'block', fontSize: 14, marginBottom: space(1), color: palette.sub }}>Soil classification</label>
            <select
              value={soil}
              onChange={(e) => { setSoil(e.target.value as SoilType); setRan(true); }}
              style={{ width: '100%', padding: space(1.25), borderRadius: 8, background: palette.surface, color: palette.text, border: `1px solid ${palette.border}`, fontSize: 15, marginBottom: space(3) }}
            >
              {(Object.keys(soilDefaults) as SoilType[]).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            <SliderRow label="Moisture content" value={moisture} unit="%" min={5} max={90} onChange={(v) => { setMoisture(v); setRan(true); }} />
            <SliderRow label="Bulk density" value={density} unit="g/cm³" min={1.3} max={2.2} step={0.05} onChange={(v) => { setDensity(v); setRan(true); }} />
            <SliderRow label="Operating temperature" value={temp} unit="°C" min={-10} max={70} onChange={(v) => { setTemp(v); setRan(true); }} />

            {thermalNote && (
              <div style={{ display: 'flex', gap: space(1), alignItems: 'flex-start', marginTop: space(2), background: 'rgba(226,96,63,0.12)', border: `1px solid ${palette.warn}`, borderRadius: 8, padding: space(1.5), fontSize: 13 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={palette.warn} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}><path d="M12 9v4M12 17h.01M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0Z" /></svg>
                <span style={{ color: palette.text }}>Elevated temperature: thermal softening engaged. Thermo-Geo module is adjusting strength &amp; consolidation.</span>
              </div>
            )}
          </div>

          {/* Outputs */}
          <div style={{ background: palette.card, border: `1px solid ${palette.border}`, borderRadius: 14, padding: space(3) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: space(2) }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Predicted parameters</h3>
              <span style={{ fontSize: 13, color: palette.accent, background: palette.surface, padding: `${space(0.5)} ${space(1.25)}`, borderRadius: 999 }}>{result.confidence}% confidence</span>
            </div>

            {!ran && <p style={{ color: palette.sub, fontSize: 14 }}>Adjust an input or hit “Run a live prediction” to calibrate.</p>}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: space(2) }}>
              <Metric label="Undrained shear strength" value={`${result.strength}`} unit="kPa" />
              <Metric label="Stiffness (E')" value={`${result.stiffness}`} unit="MPa" />
              <Metric label="Hydraulic conductivity" value={result.permeability.toExponential(1)} unit="m/s" />
              <Metric label="Thermal conductivity" value={`${result.thermalCond}`} unit="W/m·K" />
              <Metric label="Compression index" value={`${(result.consolidation / 100).toFixed(2)}`} unit="Cc" />
              <Metric label="Settlement risk" value={result.consolidation > 60 ? 'High' : result.consolidation > 30 ? 'Moderate' : 'Low'} unit="" highlight />
            </div>

            <button
              onClick={() => alert('Parameters exported to Design API → foundation model updated.')}
              style={{ marginTop: space(3), width: '100%', background: 'transparent', color: palette.accent, border: `1px solid ${palette.accent}`, borderRadius: 10, padding: space(1.5), fontSize: 15, fontWeight: 600, cursor: 'pointer' }}
            >
              Push to Design API
            </button>
          </div>
        </div>
      </section>

      {/* Atlas */}
      <section id="atlas" style={{ maxWidth: 1100, margin: '0 auto', padding: `${space(5)} ${space(2.5)}` }}>
        <h2 style={{ fontSize: 26, marginBottom: space(1) }}>Correlation Atlas</h2>
        <p style={{ color: palette.sub, marginTop: 0, marginBottom: space(3), maxWidth: 640 }}>Search the curated library of validated correlations to fill gaps and cross-check your lab data.</p>

        <label htmlFor="atlas-search" style={{ position: 'absolute', left: -9999 }}>Search correlations</label>
        <input
          id="atlas-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by property or classification (e.g. thermal, CH, permeability)"
          style={{ width: '100%', padding: space(1.5), borderRadius: 10, background: palette.surface, color: palette.text, border: `1px solid ${palette.border}`, fontSize: 15, marginBottom: space(2.5) }}
        />

        <div style={{ overflowX: 'auto', border: `1px solid ${palette.border}`, borderRadius: 14 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560, fontSize: 14 }}>
            <thead>
              <tr style={{ background: palette.surface, textAlign: 'left' }}>
                {['ID', 'Correlation', 'Class', 'State', 'Source', 'Confidence'].map((h) => (
                  <th key={h} style={{ padding: space(1.5), color: palette.sub, fontWeight: 600, borderBottom: `1px solid ${palette.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} style={{ borderBottom: `1px solid ${palette.border}` }}>
                  <td style={{ padding: space(1.5), fontFamily: 'monospace', color: palette.accent }}>{r.id}</td>
                  <td style={{ padding: space(1.5) }}>{r.name}</td>
                  <td style={{ padding: space(1.5), color: palette.sub }}>{r.cls}</td>
                  <td style={{ padding: space(1.5), color: palette.sub }}>{r.state}</td>
                  <td style={{ padding: space(1.5), color: palette.sub }}>{r.src}</td>
                  <td style={{ padding: space(1.5) }}>
                    <span style={{ fontSize: 12, padding: `${space(0.4)} ${space(1)}`, borderRadius: 999, background: r.conf === 'High' ? 'rgba(52,192,138,0.15)' : 'rgba(240,164,58,0.15)', color: r.conf === 'High' ? palette.accent : palette.accent2 }}>{r.conf}</span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} style={{ padding: space(3), textAlign: 'center', color: palette.sub }}>No correlations match “{query}”.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* CTA band */}
      <section style={{ maxWidth: 1100, margin: `${space(4)} auto`, padding: `${space(2.5)}` }}>
        <div style={{ background: 'linear-gradient(135deg, #16302a, #1c2a3a)', border: `1px solid ${palette.border}`, borderRadius: 18, padding: space(5), textAlign: 'center' }}>
          <h2 style={{ fontSize: 26, margin: `0 0 ${space(1.5)}` }}>Bring SoilTwin into your design workflow</h2>
          <p style={{ color: palette.sub, maxWidth: 540, margin: `0 auto ${space(3)}`, fontSize: 16 }}>Connect your lab pipeline and design tools to turn raw site data into defensible geotechnical parameters.</p>
          <button
            data-cta="request-demo"
            className="primary"
            onClick={() => alert('Thanks! A SoilTwin engineer will reach out to schedule your pilot.')}
            style={{ background: palette.accent, color: '#08231a', border: 'none', borderRadius: 10, padding: `${space(1.75)} ${space(4)}`, fontSize: 16, fontWeight: 700, cursor: 'pointer' }}
          >
            Request a pilot
          </button>
        </div>
      </section>

      <footer style={{ borderTop: `1px solid ${palette.border}`, padding: `${space(3)} ${space(2.5)}`, textAlign: 'center', color: palette.sub, fontSize: 13 }}>
        SoilTwin — Multi-Scale Predictive Soil Behavior Engine. Prototype with illustrative data.
      </footer>
    </div>
  );
}

function SliderRow({ label, value, unit, min, max, step = 1, onChange }: { label: string; value: number; unit: string; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  const id = label.replace(/\s/g, '-').toLowerCase();
  return (
    <div style={{ marginBottom: space(2.5) }}>
      <label htmlFor={id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: space(0.75), color: palette.sub }}>
        <span>{label}</span>
        <span style={{ color: palette.text, fontWeight: 600 }}>{value}{unit}</span>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function Metric({ label, value, unit, highlight }: { label: string; value: string; unit: string; highlight?: boolean }) {
  return (
    <div style={{ background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: 10, padding: space(2) }}>
      <div style={{ fontSize: 12, color: palette.sub, marginBottom: space(0.5) }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: highlight ? palette.accent2 : palette.text }}>
        {value}{unit && <span style={{ fontSize: 13, color: palette.sub, fontWeight: 400 }}> {unit}</span>}
      </div>
    </div>
  );
}
