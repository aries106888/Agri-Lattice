import type { Finding } from "../lib/telemetry";
import Reveal from "./Reveal";

const typeTone: Record<Finding["type"], string> = {
  Fungal: "red",
  Pest: "amber",
  Viral: "blue",
  Deficiency: "lime",
};

export default function Prevention({
  findings,
  selected,
  onSelect,
  onLog,
}: {
  findings: Finding[];
  selected: string | null;
  onSelect: (id: string) => void;
  onLog: (f: Finding) => void;
}) {
  const active = findings.find((f) => f.id === selected) ?? findings[0];

  return (
    <section className="section intelligence" id="intelligence">
      <Reveal>
      <div className="section__head">
        <span className="eyebrow">Intelligence layer</span>
        <h2>
          A diagnosis is only half the job.
          <br />
          <span className="muted">The other half is stopping it.</span>
        </h2>
        <p>
          Every detection is matched to a prevention protocol written for
          smallholders: low-cost inputs, timing that fits the season, and a clear
          threshold for when to escalate.
        </p>
      </div>
      </Reveal>

      <Reveal delay={100}>
      <div className="intel-grid">
        <figure className="leaf-figure">
          <img src="/images/leaf.jpg" alt="Macro of a maize leaf with early fungal lesions detected by the edge camera" />
          <span className="corner corner--tl" />
          <span className="corner corner--tr" />
          <span className="corner corner--bl" />
          <span className="corner corner--br" />
          <span className="leaf-figure__scan" />
          <figcaption>
            <span className="leaf-figure__chip">
              <i /> edge scan
            </span>
            <span className="leaf-figure__name">
              {active.name} <b>{active.confidence}%</b>
            </span>
            <span className="leaf-figure__meta">
              Captured 08:42 · Block B · 12 MP · offline inference
            </span>
          </figcaption>
        </figure>

        <div className="intel-panel">
          <div className="intel-tabs" role="tablist" aria-label="Detections">
            {findings.map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={active.id === f.id}
                className={`intel-tab ${active.id === f.id ? "is-active" : ""}`}
                onClick={() => onSelect(f.id)}
              >
                {f.name}
              </button>
            ))}
          </div>

          <div className="intel-body">
            <div className="intel-title">
              <div>
                <h3>{active.name}</h3>
                <span className="latin">{active.latin}</span>
              </div>
              <div className="intel-tags">
                <span className={`chip chip--${typeTone[active.type]}`}>{active.type}</span>
                <span className="chip">severity · {active.severity}</span>
              </div>
            </div>

            <dl className="intel-facts">
              <div>
                <dt>Symptoms observed</dt>
                <dd>{active.symptoms}</dd>
              </div>
              <div>
                <dt>How it spreads</dt>
                <dd>{active.spread}</dd>
              </div>
            </dl>

            <div className="protocol">
              <h4>Prevention protocol</h4>
              <ol>
                {active.prevention.map((step, i) => (
                  <li key={step}>
                    <span className="protocol__num">{String(i + 1).padStart(2, "0")}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="treat">
              <span>If already present</span>
              <p>{active.treatment}</p>
            </div>

            <div className="intel-actions">
              <button className="btn btn--primary btn--sm" onClick={() => onLog(active)}>
                Log a scout visit <span className="btn__arrow">→</span>
              </button>
              <span className="intel-actions__note">
                Adds a signed entry to the tracking ledger.
              </span>
            </div>
          </div>
        </div>
      </div>
      </Reveal>
    </section>
  );
}
