import type { FarmEvent, Reading } from "../lib/telemetry";
import { fmtAgo } from "../lib/telemetry";
import { Sparkline } from "./ui";

const CLASSES = [
  { label: "Wind / canopy sway", pct: 61, tone: "muted" },
  { label: "Insect-scale motion", pct: 23, tone: "amber" },
  { label: "Animal intrusion", pct: 9, tone: "red" },
  { label: "Human / machinery", pct: 7, tone: "lime" },
];

export default function MotionPanel({
  reading,
  history,
  events,
}: {
  reading: Reading;
  history: Reading[];
  events: FarmEvent[];
}) {
  const motionEvents = events.filter((e) => e.kind === "motion").slice(0, 3);

  return (
    <div className="card motion-card">
      <div className="card__head">
        <div>
          <span className="eyebrow">Motion & perimeter</span>
          <h3>Sensor fusion</h3>
        </div>
        <span className="live-tag">
          <i /> armed
        </span>
      </div>

      <div className="motion-hero">
        <div>
          <strong>{reading.motion.toFixed(2)}<em>g</em></strong>
          <span>vibration index · 3-axis</span>
        </div>
        <div className="motion-hero__spark">
          <Sparkline values={history.map((h) => h.motion)} color="#ffb27a" height={46} />
        </div>
      </div>

      <div className="classifier">
        {CLASSES.map((c) => (
          <div className="classifier__row" key={c.label}>
            <span className={`dot is-${c.tone}`} />
            <span className="classifier__label">{c.label}</span>
            <span className="classifier__track">
              <i className={`is-${c.tone}`} style={{ width: `${c.pct}%` }} />
            </span>
            <b>{c.pct}%</b>
          </div>
        ))}
      </div>

      <div className="sensor-chips">
        <span>PIR · armed</span>
        <span>IMU · 100 Hz</span>
        <span>LoRa · −104 dBm</span>
        <span>Solar 92%</span>
      </div>

      <ul className="mini-events">
        {motionEvents.map((e) => (
          <li key={e.id}>
            <span className="mini-events__time">{fmtAgo(e.at)}</span>
            <span>
              <b>{e.title}</b>
              <em>{e.zone}</em>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
