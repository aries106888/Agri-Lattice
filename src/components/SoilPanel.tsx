import type { Reading } from "../lib/telemetry";
import { MOLECULES } from "../lib/telemetry";
import { Gauge, Sparkline } from "./ui";

const status = (v: number, [lo, hi]: [number, number]) =>
  v < lo ? "low" : v > hi ? "high" : "ideal";

export default function SoilPanel({
  reading,
  history,
}: {
  reading: Reading;
  history: Reading[];
}) {
  const phStatus = reading.ph < 5.8 ? "Too acidic" : reading.ph > 7.2 ? "Too alkaline" : "Optimal band";
  const moistureValues = history.map((h) => h.moisture);
  const phValues = history.map((h) => h.ph);

  return (
    <div className="card soil-card">
      <div className="card__head">
        <div>
          <span className="eyebrow">Soil chemistry</span>
          <h3>Root-zone probe</h3>
        </div>
        <span className="live-tag">
          <i /> live
        </span>
      </div>

      <div className="gauges">
        <Gauge value={reading.moisture} unit="%" label="Moisture" tone={reading.moisture < 24 ? "amber" : "lime"} />
        <Gauge value={reading.ph} max={14} unit="pH" label="Acidity" tone={reading.ph > 7.2 || reading.ph < 5.8 ? "amber" : "lime"} />
      </div>

      <div className="mini-metrics">
        <div>
          <span>Soil temp</span>
          <strong>{reading.temp.toFixed(1)}<em>°C</em></strong>
        </div>
        <div>
          <span>Conductivity</span>
          <strong>{reading.ec.toFixed(2)}<em>mS</em></strong>
        </div>
        <div>
          <span>pH state</span>
          <strong className="mini-metrics__text">{phStatus}</strong>
        </div>
      </div>

      <div className="trends">
        <div className="trend">
          <span>Moisture trend</span>
          <Sparkline values={moistureValues.slice(-24)} color="#7fe0c0" height={30} />
        </div>
        <div className="trend">
          <span>Acidity trend</span>
          <Sparkline values={phValues.slice(-24)} color="#ffd166" height={30} />
        </div>
      </div>

      <div className="molecules">
        <div className="molecules__head">
          <span>Molecule tracker</span>
          <span>edge NIR probe</span>
        </div>
        {MOLECULES.map((m) => {
          const value = reading[m.key] as number;
          const scaleMax = m.ideal[1] * 1.6;
          const pct = Math.min(100, (value / scaleMax) * 100);
          const bandStart = (m.ideal[0] / scaleMax) * 100;
          const bandWidth = ((m.ideal[1] - m.ideal[0]) / scaleMax) * 100;
          const st = status(value, m.ideal);
          return (
            <div className="molecule" key={m.key}>
              <div className="molecule__label">
                <span>{m.label}</span>
                <strong className={`is-${st}`}>
                  {value.toFixed(0)} <em>{m.unit}</em>
                </strong>
              </div>
              <div className="molecule__bar">
                <i className="molecule__band" style={{ left: `${bandStart}%`, width: `${bandWidth}%` }} />
                <i className={`molecule__fill is-${st}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="molecule__note">{m.note}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
