export type Reading = {
  t: number;
  moisture: number;
  ph: number;
  temp: number;
  ec: number;
  health: number;
  n: number;
  p: number;
  k: number;
  co2: number;
  light: number;
  motion: number;
};

export type FarmEvent = {
  id: string;
  at: number;
  kind: "motion" | "scan" | "disease" | "irrigation" | "soil" | "system";
  title: string;
  detail: string;
  zone: string;
};

export type Finding = {
  id: string;
  name: string;
  latin: string;
  type: "Fungal" | "Pest" | "Viral" | "Deficiency";
  confidence: number;
  severity: "Low" | "Moderate" | "High";
  risk: "Low" | "Moderate" | "High";
  symptoms: string;
  spread: string;
  prevention: string[];
  treatment: string;
  /** normalized leaf coords used to pin the 3D marker */
  marker: [number, number, number];
};

export const ZONES = [
  "Block A · Maize",
  "Block B · Tomato",
  "Block C · Beans",
  "Block D · Kale",
] as const;

export const FINDINGS: Finding[] = [
  {
    id: "early-blight",
    name: "Early Blight",
    latin: "Alternaria solani",
    type: "Fungal",
    confidence: 94,
    severity: "Moderate",
    risk: "High",
    symptoms:
      "Concentric brown lesions with a yellow halo on lower leaves; tissue dries from the leaf margin inward.",
    spread: "Splashes of rain and overhead irrigation move spores between plants.",
    prevention: [
      "Drip irrigate at soil level — never wet the canopy after 10:00.",
      "Rotate away from tomato and potato for two full seasons.",
      "Mulch to stop soil splash reaching the lowest leaves.",
      "Remove and burn infected lower leaves at first sight.",
    ],
    treatment:
      "Copper-based biofungicide on a 7-day interval, applied to the underside of leaves in the cool of the evening.",
    marker: [0.42, 1.06, 0.34],
  },
  {
    id: "armyworm",
    name: "Fall Armyworm",
    latin: "Spodoptera frugiperda",
    type: "Pest",
    confidence: 88,
    severity: "High",
    risk: "High",
    symptoms:
      "Ragged whorl damage with moist frass; window-pane feeding on young leaves at night.",
    spread: "Moths fly 100 km+ per season and lay 1,500 eggs per female on leaf undersides.",
    prevention: [
      "Scout whorls twice weekly from emergence; act before instar four.",
      "Intercrop with beans to host natural predators.",
      "Hand-pick egg masses (cream, fuzzy clusters) before they hatch.",
      "Keep a pheromone trap grid at 5 traps per acre for early warning.",
    ],
    treatment:
      "Bacillus thuringiensis or neem extract directed into the whorl at dusk; rotate modes of action.",
    marker: [-0.56, 0.82, -0.18],
  },
  {
    id: "powdery",
    name: "Powdery Mildew",
    latin: "Erysiphe spp.",
    type: "Fungal",
    confidence: 76,
    severity: "Low",
    risk: "Moderate",
    symptoms:
      "White talcum-like patches on the upper leaf surface; leaves curl and yellow as colonies expand.",
    spread: "Wind carries spores; dense, humid canopies are the perfect incubator.",
    prevention: [
      "Prune for airflow — target 30 cm between plants at canopy level.",
      "Water in the morning so leaves dry before dusk.",
      "Spray a 1:10 milk-water mix weekly as a preventive.",
      "Avoid excess nitrogen, which pushes soft susceptible growth.",
    ],
    treatment: "Sulfur or potassium bicarbonate spray, repeating after rain.",
    marker: [-0.17, 1.96, -0.09],
  },
  {
    id: "n-def",
    name: "Nitrogen Deficiency",
    latin: "N — mobile nutrient",
    type: "Deficiency",
    confidence: 91,
    severity: "Low",
    risk: "Moderate",
    symptoms:
      "Older leaves pale from the tip backward; thin stems; slow, spindly new growth.",
    spread: "Not contagious. Spreads in severity if leaching continues after rain.",
    prevention: [
      "Apply compost or well-rotted manure before planting.",
      "Split nitrogen applications — little and often beats one big dose.",
      "Grow a legume cover crop in the off-season to fix nitrogen.",
      "Log rainfall: leaching risk rises above 25 mm in 24 hours.",
    ],
    treatment: "Top-dress with 20 kg N/ha equivalent and re-scan in 72 hours.",
    marker: [0.4, 0.52, -0.53],
  },
];

export const MOLECULES: {
  key: keyof Reading;
  label: string;
  unit: string;
  ideal: [number, number];
  note: string;
}[] = [
  { key: "n", label: "Nitrogen", unit: "NO₃ ppm", ideal: [40, 60], note: "Leaf protein & chlorophyll" },
  { key: "p", label: "Phosphorus", unit: "PO₄ ppm", ideal: [20, 35], note: "Root & flower energy" },
  { key: "k", label: "Potassium", unit: "K ppm", ideal: [55, 85], note: "Drought & disease defence" },
  { key: "co2", label: "Soil CO₂", unit: "ppm", ideal: [800, 1400], note: "Microbial respiration" },
];

export const baseline: Reading = {
  t: 0,
  moisture: 31.4,
  ph: 6.4,
  temp: 27.8,
  ec: 1.42,
  health: 92,
  n: 47,
  p: 26,
  k: 71,
  co2: 980,
  light: 64,
  motion: 0.12,
};

const drift = (v: number, amount: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v + (Math.random() - 0.5) * amount * 2));

export function nextReading(prev: Reading, tick: number): Reading {
  const moisture = drift(prev.moisture - 0.06, 0.35, 12, 68);
  const ph = drift(prev.ph, 0.06, 4.6, 8.2);
  const temp = drift(prev.temp, 0.4, 18, 41);
  const motion = Math.random() > 0.86 ? Math.random() * 0.9 + 0.1 : drift(prev.motion * 0.6, 0.08, 0.02, 1);
  const healthDelta = moisture < 22 || ph > 7.4 ? -0.35 : 0.12;
  return {
    t: tick,
    moisture,
    ph,
    temp,
    ec: drift(prev.ec, 0.08, 0.5, 3.4),
    health: drift(prev.health + healthDelta * 0.1, 0.15, 61, 99),
    n: drift(prev.n, 1.2, 22, 68),
    p: drift(prev.p, 0.8, 8, 44),
    k: drift(prev.k, 1.6, 30, 96),
    co2: drift(prev.co2, 40, 420, 1800),
    light: drift(prev.light, 2.4, 0, 100),
    motion,
  };
}

const EVENT_POOL: Omit<FarmEvent, "id" | "at">[] = [
  {
    kind: "motion",
    title: "Motion signature matched: insect scale",
    detail: "PIR + accelerometer correlated at 0.4 g — consistent with caterpillar feeding, not wind.",
    zone: "Block A · Maize",
  },
  {
    kind: "scan",
    title: "Canopy scan completed",
    detail: "1,284 leaf points classified in 3.2 s at the edge. No new lesions above threshold.",
    zone: "Block B · Tomato",
  },
  {
    kind: "soil",
    title: "Moisture below irrigation trigger",
    detail: "Root-zone moisture crossed 24%. Drip valve 2 scheduled for a 14-minute pulse.",
    zone: "Block A · Maize",
  },
  {
    kind: "disease",
    title: "Confidence raised on leaf-spot cluster",
    detail: "Three scans in 26 h agree. Recomputed to 94% Alternaria solani.",
    zone: "Block B · Tomato",
  },
  {
    kind: "irrigation",
    title: "Micro-dose delivered",
    detail: "9.6 L applied to 12 plants. Soil pH held at 6.4 — no nutrient lock-out.",
    zone: "Block C · Beans",
  },
  {
    kind: "system",
    title: "Edge node synced",
    detail: "Solar node 04 back online. 226 readings buffered offline were reconciled.",
    zone: "Block D · Kale",
  },
  {
    kind: "motion",
    title: "Wind event filtered out",
    detail: "6.1 g sway across the canopy; the tracker acknowledged and ignored the pattern.",
    zone: "Block D · Kale",
  },
  {
    kind: "scan",
    title: "Molecule probe cycle finished",
    detail: "N, P, K, Ca and Fe uptake curves written to the plant twin.",
    zone: "Block C · Beans",
  },
];

export function randomEvent(index: number): FarmEvent {
  const offset = Math.floor(Math.random() * EVENT_POOL.length);
  const base = EVENT_POOL[(index + offset) % EVENT_POOL.length];
  return {
    ...base,
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: Date.now(),
  };
}

export const seededEvents: FarmEvent[] = [
  randomEvent(3),
  randomEvent(0),
  randomEvent(5),
  randomEvent(2),
  randomEvent(1),
  randomEvent(6),
].map((e, i) => ({ ...e, at: Date.now() - i * 1000 * 60 * 11 }));

export function seedHistory(count = 36): Reading[] {
  const out: Reading[] = [];
  let r = { ...baseline };
  for (let i = 0; i < count; i++) {
    r = nextReading(r, i);
    out.push(r);
  }
  return out;
}

export const fmtTime = (t: number) =>
  new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const fmtAgo = (t: number) => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
};
