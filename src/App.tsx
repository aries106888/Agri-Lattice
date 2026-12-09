import { useEffect, useRef, useState } from "react";
import Hero from "./components/Hero";
import PlantTwin from "./components/PlantTwin";
import SoilPanel from "./components/SoilPanel";
import DiseasePanel from "./components/DiseasePanel";
import MotionPanel from "./components/MotionPanel";
import TrackLedger from "./components/TrackLedger";
import Prevention from "./components/Prevention";
import AuthPage from "./components/AuthPage";
import DeviceOnboarding from "./components/DeviceOnboarding";
import FieldLens from "./components/FieldLens";
import type { AuthMode } from "./components/AuthPage";
import Reveal from "./components/Reveal";
import type { FarmEvent, Finding, Reading } from "./lib/telemetry";
import {
  FINDINGS,
  baseline,
  nextReading,
  randomEvent,
  seedHistory,
  seededEvents,
} from "./lib/telemetry";

const uid = () => `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const YEAR = new Date().getFullYear();

const AUTH_ROUTES: AuthMode[] = ["signin", "signup", "forgot", "reset"];

const readAuthMode = (): AuthMode | null => {
  const route = window.location.hash.replace(/^#\/?/, "").toLowerCase();
  return AUTH_ROUTES.includes(route as AuthMode) ? (route as AuthMode) : null;
};

export default function App() {
  const [history, setHistory] = useState<Reading[]>(() => seedHistory());
  const [reading, setReading] = useState<Reading>(() => history[history.length - 1]);
  const [events, setEvents] = useState<FarmEvent[]>(seededEvents);
  const [selected, setSelected] = useState<string>("early-blight");
  const [scanning, setScanning] = useState(false);
  const [scans, setScans] = useState(42);
  const [toast, setToast] = useState<string | null>(null);
  const [user, setUser] = useState<string | null>(() => sessionStorage.getItem("al-user"));
  const [authMode, setAuthMode] = useState<AuthMode | null>(() => readAuthMode());

  const readingRef = useRef<Reading>(baseline);
  const tick = useRef(0);
  const eventIndex = useRef(4);

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = nextReading(readingRef.current, ++tick.current);
      readingRef.current = next;
      setReading(next);
      setHistory((h) => [...h.slice(-47), next]);

      if (Math.random() > 0.45) {
        setEvents((prev) => [randomEvent(eventIndex.current++), ...prev].slice(0, 60));
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onHash = () => setAuthMode(readAuthMode());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const pushEvent = (event: Omit<FarmEvent, "id" | "at">) => {
    setEvents((prev) => [{ ...event, id: uid(), at: Date.now() }, ...prev].slice(0, 60));
  };

  const runScan = () => {
    if (scanning) return;
    setScanning(true);
    setScans((s) => s + 1);
    pushEvent({
      kind: "scan",
      title: "Manual canopy scan triggered",
      detail:
        "Full 360° pass. 1,284 leaf points re-classified; the twin and molecule curves were refreshed.",
      zone: "Block A · Maize",
    });
    window.setTimeout(() => setScanning(false), 2600);
  };

  const signIn = (name: string) => {
    setUser(name);
    sessionStorage.setItem("al-user", name);
  };

  const signOut = () => {
    setUser(null);
    sessionStorage.removeItem("al-user");
  };

  const logScout = (f: Finding) => {
    pushEvent({
      kind: "scan",
      title: `Scout visit logged — ${f.name}`,
      detail: `Protocol acknowledged for ${f.latin}. Photo, GPS and prevention steps attached to the record.`,
      zone: "Block B · Tomato",
    });
    setToast(`Scout visit signed to the ledger · ${f.name}`);
  };

  if (authMode) {
    return <AuthPage key={authMode} mode={authMode} onAuth={signIn} />;
  }

  return (
    <>
      <Hero reading={reading} history={history} user={user} onSignOut={signOut} />

      <main>
        <section className="section dashboard" id="twin">
          <Reveal>
          <div className="section__head section__head--row">
            <div>
              <span className="eyebrow">Live field twin</span>
              <h2>Block A, seen plant by plant.</h2>
              <p>
                Cameras and soil probes stream into one place. Click any plant to
                orbit it, scroll through the rows, or run a scan to re-classify the
                canopy.
              </p>
            </div>
            <div className="node-status">
              <span><i className="pulse-dot" /> Node 04 · online</span>
              <span>Solar 92% · LoRa −104 dBm</span>
              <span>Stream · 3 s interval</span>
              <a className="node-status__link" href="#devices">Manage fleet →</a>
            </div>
          </div>
          </Reveal>

          <div className="dash-grid">
            <div className="dash-col">
              <SoilPanel reading={reading} history={history} />
            </div>

            <div className="card twin">
              <div className="twin__head">
                <div>
                  <span className="eyebrow">Digital twin</span>
                  <h3>Plot A · 12 plants mapped</h3>
                </div>
                <div className="twin__badges">
                  <span className="chip chip--lime"><i className="pulse-dot" /> object locked</span>
                  <span className="chip">{scanning ? "scanning…" : "live feed"}</span>
                </div>
              </div>

              <div className="twin__canvas">
                <PlantTwin
                  findings={FINDINGS}
                  selected={selected}
                  onSelect={setSelected}
                  motion={reading.motion}
                />
                <span className="hud hud--tl">COVERAGE · 12/12 plants</span>
                <span className="hud hud--tr">
                  {reading.motion.toFixed(2)} g · {reading.temp.toFixed(1)}°C
                </span>
                <span className="hud hud--bc">click a plant · scroll to see between rows</span>
                <div className="legend">
                  <span><i className="dot is-red" /> fungal</span>
                  <span><i className="dot is-amber" /> pest</span>
                  <span><i className="dot is-lime" /> deficiency</span>
                </div>
                <button className="rescan" onClick={runScan} disabled={scanning}>
                  <span>↻</span> {scanning ? "Scanning canopy…" : "Rescan plant"}
                </button>
                <span className={`scan-sweep ${scanning ? "is-on" : ""}`} />
              </div>

              <div className="twin__stats">
                <div><span>Canopy health</span><strong>{reading.health.toFixed(0)}<em>/100</em></strong></div>
                <div><span>Growth stage</span><strong>V7<em> vegetative</em></strong></div>
                <div><span>Plants mapped</span><strong>12<em> of 12</em></strong></div>
                <div><span>Scans today</span><strong>{scans}<em> passes</em></strong></div>
              </div>
            </div>

            <div className="dash-col">
              <DiseasePanel findings={FINDINGS} selected={selected} onSelect={setSelected} />
              <MotionPanel reading={reading} history={history} events={events} />
            </div>
          </div>

          <Reveal delay={80}>
            <div className="ledger-wrap" id="ledger">
              <TrackLedger events={events} />
            </div>
          </Reveal>
        </section>

        <FieldLens
          onLog={pushEvent}
          onToast={setToast}
          onOpenPlaybook={(id) => {
            setSelected(id);
            window.setTimeout(() => {
              document.getElementById("intelligence")?.scrollIntoView({ behavior: "smooth" });
            }, 60);
          }}
        />

        <DeviceOnboarding onLog={pushEvent} onToast={setToast} />

        <Prevention
          findings={FINDINGS}
          selected={selected}
          onSelect={setSelected}
          onLog={logScout}
        />

        <section className="cta">
          <div className="cta__glow" />
          <span className="eyebrow">Built for the smallholder</span>
          <h2>
            Start with one block.
            <br />
            Scale the whole cooperative.
          </h2>
          <p>
            One solar node and a phone covers a quarter-acre. Connect ten farmers
            and the same twin becomes a shared early-warning network for the
            whole ward.
          </p>
          <div className="cta__row">
            <a className="btn btn--primary" href="#twin">
              Open the field twin <span className="btn__arrow">→</span>
            </a>
            <a className="btn btn--outline" href="#intelligence">
              Read the playbook
            </a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <a className="brand brand--sm" href="#overview">
          AGRI<span>/</span>LATTICE
        </a>
        <p>
          Plant-level sensing for small farms. Telemetry on this demo is
          simulated every 3 seconds; the twin is generated procedurally.
        </p>
        <span>© {YEAR} Agri/Lattice</span>
      </footer>

      <div className={`toast ${toast ? "is-on" : ""}`} role="status" aria-live="polite">
        <i /> {toast}
      </div>
    </>
  );
}
