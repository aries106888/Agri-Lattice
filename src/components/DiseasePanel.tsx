import type { Finding } from "../lib/telemetry";

const severityTone: Record<Finding["severity"], string> = {
  Low: "lime",
  Moderate: "amber",
  High: "red",
};

export default function DiseasePanel({
  findings,
  selected,
  onSelect,
}: {
  findings: Finding[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="card disease-card">
      <div className="card__head">
        <div>
          <span className="eyebrow">Vision & pathology</span>
          <h3>Live detections</h3>
        </div>
        <span className="chip chip--count">{findings.length} flagged</span>
      </div>

      <div className="scan-meta">
        <span><b>1,284</b> leaf points</span>
        <span><b>3.2 s</b> at the edge</span>
        <span><b>YOLO-AG</b> model v4</span>
      </div>

      <ul className="findings">
        {findings.map((f) => {
          const active = selected === f.id;
          return (
            <li key={f.id}>
              <button
                className={`finding ${active ? "is-active" : ""}`}
                onClick={() => onSelect(f.id)}
              >
                <span className={`finding__severity is-${severityTone[f.severity]}`} />
                <span className="finding__body">
                  <span className="finding__title">
                    {f.name}
                    <em>{f.type}</em>
                  </span>
                  <span className="finding__latin">{f.latin}</span>
                  <span className="finding__bar">
                    <i style={{ width: `${f.confidence}%` }} />
                  </span>
                </span>
                <span className="finding__conf">
                  {f.confidence}
                  <em>%</em>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="card__foot">
        Tap a detection — or a marker on the 3D plant — to open its prevention
        playbook.
        <a className="card__foot-link" href="#lens">Open the field lens →</a>
      </p>
    </div>
  );
}
