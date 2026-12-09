import { useState } from "react";
import type { Reading } from "../lib/telemetry";
import { Sparkline } from "./ui";
import { Icon } from "./icons";

const IMPACT = [
  {
    tag: "Vision",
    title: "Per-plant triage",
    meta: "1,284 points / pass",
    image: "/images/leaf.jpg",
    href: "#twin",
  },
  {
    tag: "Pathology",
    title: "Disease radar",
    meta: "Alerts before spread",
    image: "/images/seedling.jpg",
    href: "#intelligence",
  },
  {
    tag: "Chemistry",
    title: "Molecule reads",
    meta: "N · P · K · pH · CO₂",
    image: "/images/soil.jpg",
    href: "#twin",
  },
  {
    tag: "Perimeter",
    title: "Motion sensing",
    meta: "PIR + 3-axis IMU",
    image: "/images/field.jpg",
    href: "#twin",
  },
];

export default function Hero({
  reading,
  history,
  user,
  onSignOut,
}: {
  reading: Reading;
  history: Reading[];
  user: string | null;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const spark = (key: keyof Reading) => history.slice(-16).map((h) => h[key] as number);
  const phIdeal = reading.ph >= 5.8 && reading.ph <= 7.2;

  return (
    <header className="frame" id="overview">
      <div className="topbar">
        <div className="topbar__left">
          <button
            className={`burger ${open ? "is-open" : ""}`}
            aria-label="Toggle navigation"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <i />
            <i />
          </button>
          <nav id="site-menu" className={`menu ${open ? "is-open" : ""}`}>
            <a href="#overview" onClick={() => setOpen(false)}>Overview</a>
            <a href="#twin" onClick={() => setOpen(false)}>Field twin</a>
            <a href="#intelligence" onClick={() => setOpen(false)}>Intelligence</a>
            <a href="#ledger" onClick={() => setOpen(false)}>Ledger</a>
            <a href="#lens" onClick={() => setOpen(false)}>Field lens</a>
            <a href="#devices" onClick={() => setOpen(false)}>Devices</a>
            <a href="#/signin" onClick={() => setOpen(false)}>Sign in</a>
          </nav>
        </div>

        <a className="brand brand--center" href="#overview">
          <span className="brand__mark"><Icon name="leaf" /></span>
          <span className="brand__name">AgriLattice</span>
          <small>Smart farming · brighter tomorrows</small>
        </a>

        <div className="topbar__actions">
          {user ? (
            <div className="userchip">
              <span className="userchip__avatar">{user.slice(0, 1).toUpperCase()}</span>
              <span className="userchip__name">{user}</span>
              <button className="userchip__out" onClick={onSignOut}>Sign out</button>
            </div>
          ) : (
            <a className="topbar__signin" href="#/signin">Sign in</a>
          )}
          <a className="btn btn--light btn--sm" href={user ? "#twin" : "#/signup"}>
            Get started <span className="btn__arrow">↗</span>
          </a>
        </div>
      </div>

      <div className="stage">
        <div className="stage__bg" />
        <div className="stage__shade" />

        <div className="stage__word" aria-hidden="true">
          AGRI
          <span className="word-leaf"><Icon name="leaf" /></span>
          LATTICE
        </div>

        <div className="stage__content">
          <div className="stage__left">
            <span className="eyebrow eyebrow--line">Smart farming</span>
            <h1>Modern sensing<br />for a healthier field.</h1>
            <p>
              We bring edge AI, soil chemistry and motion sensing together so a
              smallholder can see a sick plant — and what to do about it — days
              before the harvest notices.
            </p>
            <div className="stage__actions">
              <a className="btn btn--primary" href="#twin">
                Explore the field twin <span className="btn__arrow">→</span>
              </a>
              <span className="stage__trust">
                <span className="avatars">
                  <i style={{ background: "linear-gradient(135deg,#7fae52,#3f6b2a)" }}>A</i>
                  <i style={{ background: "linear-gradient(135deg,#c9a25a,#7c5a22)" }}>M</i>
                  <i style={{ background: "linear-gradient(135deg,#6fa9a0,#2f5a52)" }}>K</i>
                </span>
                <span>
                  Trusted by
                  <b>12,400 smallholder farms</b>
                </span>
              </span>
            </div>
          </div>

          <div className="stage__aside">
            <p className="script">
              Grow a<br />better<br />
              tomorrow
              <span className="script__line" />
            </p>

            <div className="live-panel">
              <div className="live-panel__head">
                <span><i className="pulse-dot" /> field readout</span>
                <span>now</span>
              </div>
              <div className="live-row">
                <span className="live-row__label"><Icon name="drop" /> Moisture</span>
                <strong>{reading.moisture.toFixed(1)}<em>%</em></strong>
                <Sparkline values={spark("moisture")} color="#7fe0c0" height={20} />
              </div>
              <div className="live-row">
                <span className="live-row__label"><Icon name="leaf" /> Health</span>
                <strong>{reading.health.toFixed(0)}<em>/100</em></strong>
                <Sparkline values={spark("health")} color="#c6f86f" height={20} />
              </div>
              <div className="live-row">
                <span className="live-row__label"><Icon name="chip" /> Acidity</span>
                <strong>{reading.ph.toFixed(1)}<em>pH</em></strong>
                <span className={`live-row__flag ${phIdeal ? "is-ok" : "is-warn"}`}>
                  {phIdeal ? "ideal" : "check"}
                </span>
              </div>
            </div>

            <a className="story" href="#intelligence">
              <span className="story__play">
                <svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7V5Z" fill="currentColor" /></svg>
              </span>
              Watch our story
            </a>
          </div>
        </div>

        <div className="stage__rail">
          <span className="live-tag"><i /> live telemetry</span>
          <span>Block A · Maize</span>
          <span>Node 04 · solar 92%</span>
          <span>LoRa −104 dBm</span>
          <span>Scan 04:12 ago</span>
        </div>
      </div>

      <section className="impact">
        <span className="impact__tab"><Icon name="leaf" /></span>

        <div className="impact__grid">
          {IMPACT.slice(0, 2).map((c) => (
            <a className="impact-card" href={c.href} key={c.title} style={{ backgroundImage: `url(${c.image})` }}>
              <span className="impact-card__tag">{c.tag}</span>
              <span className="impact-card__body">
                <b>{c.title}</b>
                <em>{c.meta}</em>
              </span>
              <span className="impact-card__arrow">↗</span>
            </a>
          ))}

          <div className="impact__center">
            <span className="eyebrow">Our impact</span>
            <h2>Sustainable farming for generations ahead.</h2>
            <p>
              From soil to success — one solar node and a phone turn a quarter-acre
              into a measured, defended, connected plot.
            </p>
            <div className="orbit">
              <span className="orbit__ring" />
              <span className="orbit__ring orbit__ring--2" />
              <span className="orbit__core"><Icon name="leaf" /></span>
            </div>
          </div>

          {IMPACT.slice(2).map((c) => (
            <a className="impact-card" href={c.href} key={c.title} style={{ backgroundImage: `url(${c.image})` }}>
              <span className="impact-card__tag">{c.tag}</span>
              <span className="impact-card__body">
                <b>{c.title}</b>
                <em>{c.meta}</em>
              </span>
              <span className="impact-card__arrow">↗</span>
            </a>
          ))}
        </div>

        <div className="impact__foot">
          <div className="impact__fact">
            <Icon name="leaf" />
            <b>100%</b>
            <span>Commitment to<br />sustainable agriculture</span>
          </div>
          <i className="impact__rule" />
          <div className="impact__fact">
            <Icon name="shield" />
            <b>24/7</b>
            <span>Autonomous scouting<br />on solar power</span>
          </div>
          <i className="impact__rule" />
          <div className="impact__fact">
            <Icon name="scan" />
            <b>3 s</b>
            <span>Sensor-to-ledger<br />update interval</span>
          </div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker__track">
          {[0, 1].map((n) => (
            <div className="ticker__group" key={n}>
              {[
                "Soil molecules",
                "Per-plant triage",
                "Motion sensing",
                "Disease radar",
                "Offline-first",
                "Built for smallholders",
              ].map((item) => (
                <span key={item}>
                  {item}
                  <Icon name="leaf" className="ticker__leaf" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
