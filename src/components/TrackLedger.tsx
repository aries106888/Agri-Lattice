import { useMemo, useState } from "react";
import type { FarmEvent } from "../lib/telemetry";
import { fmtAgo, fmtTime } from "../lib/telemetry";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "motion", label: "Motion" },
  { key: "scan", label: "Scans" },
  { key: "disease", label: "Findings" },
  { key: "soil", label: "Soil" },
  { key: "irrigation", label: "Water" },
  { key: "system", label: "System" },
] as const;

const KIND_META: Record<FarmEvent["kind"], { label: string; tone: string }> = {
  motion: { label: "motion", tone: "amber" },
  scan: { label: "scan", tone: "lime" },
  disease: { label: "finding", tone: "red" },
  soil: { label: "soil", tone: "teal" },
  irrigation: { label: "water", tone: "blue" },
  system: { label: "system", tone: "muted" },
};

export default function TrackLedger({ events }: { events: FarmEvent[] }) {
  const [filter, setFilter] = useState<string>("all");

  const rows = useMemo(
    () => (filter === "all" ? events : events.filter((e) => e.kind === filter)),
    [events, filter]
  );

  const exportCsv = () => {
    const header = "timestamp,seconds_ago,kind,zone,title,detail\n";
    const body = events
      .map((e) =>
        [
          new Date(e.at).toISOString(),
          Math.round((Date.now() - e.at) / 1000),
          e.kind,
          e.zone,
          `"${e.title.replace(/"/g, '""')}"`,
          `"${e.detail.replace(/"/g, '""')}"`,
        ].join(",")
      )
      .join("\n");
    const url = URL.createObjectURL(new Blob([header + body], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `agri-lattice-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card ledger-card">
      <div className="card__head card__head--wrap">
        <div>
          <span className="eyebrow">Immutable observation log</span>
          <h3>Tracking ledger</h3>
        </div>
        <div className="ledger-card__actions">
          <span className="chip chip--count">{events.length} events</span>
          <button className="btn btn--ghost btn--sm" onClick={exportCsv}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="filters">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            className={`filter ${filter === f.key ? "is-active" : ""}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="ledger">
        <div className="ledger__row ledger__row--head">
          <span>Time</span>
          <span>Event</span>
          <span>Zone</span>
          <span>Status</span>
        </div>
        {rows.map((e) => (
          <div className="ledger__row" key={e.id}>
            <span className="ledger__time">
              {fmtTime(e.at)}
              <em>{fmtAgo(e.at)}</em>
            </span>
            <span className="ledger__event">
              <i className={`kind kind--${KIND_META[e.kind].tone}`}>
                {KIND_META[e.kind].label}
              </i>
              <b>{e.title}</b>
              <em>{e.detail}</em>
            </span>
            <span className="ledger__zone">{e.zone}</span>
            <span className="ledger__status">
              <i /> signed
            </span>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="ledger__empty">No events of this type yet in this session.</div>
        )}
      </div>
    </div>
  );
}
