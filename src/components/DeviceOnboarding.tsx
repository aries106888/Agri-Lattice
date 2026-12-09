import { useEffect, useRef, useState } from "react";
import type { FarmEvent } from "../lib/telemetry";
import { fmtAgo } from "../lib/telemetry";
import {
  BLOCKS,
  DEVICE_CATALOG,
  INTERVALS,
  loadDevices,
  makePairingCode,
  saveDevices,
  specFor,
} from "../lib/devices";
import type { Device, DeviceKind } from "../lib/devices";
import { Icon } from "./icons";
import Reveal from "./Reveal";

const QR = [
  "111111101",
  "100000101",
  "101110101",
  "101110001",
  "100000111",
  "111011001",
  "001010101",
  "101000011",
  "111111101",
];

const STEPS = ["Device", "Pair", "Place", "Activate"];

export default function DeviceOnboarding({
  onLog,
  onToast,
}: {
  onLog: (event: Omit<FarmEvent, "id" | "at">) => void;
  onToast: (message: string) => void;
}) {
  const [devices, setDevices] = useState<Device[]>(loadDevices);
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<DeviceKind>("solar-node");
  const [code, setCode] = useState("");
  const [pairing, setPairing] = useState(false);
  const [pairError, setPairError] = useState("");
  const [name, setName] = useState("Node 05");
  const [block, setBlock] = useState(BLOCKS[0]);
  const [interval, setIntervalValue] = useState(30);
  const [sensors, setSensors] = useState<string[]>(specFor("solar-node").sensors);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activated, setActivated] = useState<Device | null>(null);
  const timer = useRef<number | null>(null);

  const spec = specFor(kind);
  const online = devices.filter((d) => d.status === "online").length;
  const avgBattery = Math.round(
    devices.reduce((sum, d) => sum + d.battery, 0) / Math.max(1, devices.length)
  );

  useEffect(() => {
    saveDevices(devices);
  }, [devices]);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const chooseKind = (next: DeviceKind) => {
    const nextSpec = specFor(next);
    setKind(next);
    setName(nextSpec.defaultName);
    setSensors(nextSpec.sensors);
  };

  const pair = () => {
    if (!/^\d{6}$/.test(code)) {
      setPairError("Enter the 6-digit code printed on the node.");
      return;
    }
    setPairError("");
    setPairing(true);
    timer.current = window.setTimeout(() => {
      setPairing(false);
      setStep(2);
    }, 1500);
  };

  const toggleSensor = (sensor: string) => {
    setSensors((prev) =>
      prev.includes(sensor) ? prev.filter((s) => s !== sensor) : [...prev, sensor]
    );
    setErrors((e) => ({ ...e, sensors: "" }));
  };

  const activate = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Give the node a name.";
    if (sensors.length === 0) next.sensors = "Enable at least one sensor.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const device: Device = {
      id: `dev-${Date.now()}`,
      name: name.trim(),
      kind,
      model: spec.model,
      block,
      status: "online",
      battery: 100,
      signal: -78,
      firmware: "1.4.2",
      sensors,
      interval,
      lastSeen: Date.now(),
      pairedAt: Date.now(),
    };

    setDevices((prev) => [device, ...prev]);
    onLog({
      kind: "system",
      title: `Node paired — ${device.name}`,
      detail: `${device.model} · ${device.block} · ${device.sensors.length} sensors · ${device.interval}s interval · firmware ${device.firmware}.`,
      zone: device.block,
    });
    onToast(`${device.name} is online and streaming`);
    setActivated(device);
    setStep(3);
  };

  const restart = () => {
    setStep(0);
    setCode("");
    setPairError("");
    setActivated(null);
    setErrors({});
    setName(spec.defaultName);
    setSensors(spec.sensors);
  };

  const ping = (device: Device) => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === device.id ? { ...d, lastSeen: Date.now(), status: "online" } : d
      )
    );
    onLog({
      kind: "system",
      title: `Ping acknowledged — ${device.name}`,
      detail: `${device.model} replied in 240 ms. Battery ${device.battery}% · ${device.signal} dBm · ${device.sensors.length} sensors healthy.`,
      zone: device.block,
    });
    onToast(`${device.name} replied · 240 ms`);
  };

  const remove = (device: Device) => {
    setDevices((prev) => prev.filter((d) => d.id !== device.id));
    onLog({
      kind: "system",
      title: `Device removed — ${device.name}`,
      detail: `${device.model} was unpaired from ${device.block}. Its buffered readings were kept in the ledger.`,
      zone: device.block,
    });
    onToast(`${device.name} removed from the fleet`);
  };

  return (
    <section className="section fleet" id="devices">
      <Reveal>
        <div className="section__head section__head--row">
          <div>
            <span className="eyebrow">Fleet &amp; onboarding</span>
            <h2>Bring a node online in four steps.</h2>
            <p>
              Pair a solar node, soil probe or camera to a block. Every device you
              add starts streaming into the twin and writing to the ledger.
            </p>
          </div>
          <div className="fleet__summary">
            <div>
              <b>{online}</b>
              <span>online</span>
            </div>
            <div>
              <b>{devices.length - online}</b>
              <span>offline</span>
            </div>
            <div>
              <b>{avgBattery}%</b>
              <span>avg battery</span>
            </div>
          </div>
        </div>
      </Reveal>

      <div className="fleet__grid">
        <Reveal>
          <div className="card wizard">
            <div className="wizard__top">
              <ol className="stepper">
                {STEPS.map((label, i) => (
                  <li
                    key={label}
                    className={i === step ? "is-active" : i < step ? "is-done" : ""}
                  >
                    <span>{i < step ? <Icon name="check" /> : i + 1}</span>
                    {label}
                  </li>
                ))}
              </ol>
              <span className="chip">{Math.min(step + 1, 4)}/4</span>
            </div>

            {step === 0 && (
              <div className="wizard__body">
                <h3>What are you adding?</h3>
                <p className="wizard__hint">
                  Pick the hardware you're mounting. You can add more nodes later.
                </p>
                <div className="device-picker">
                  {DEVICE_CATALOG.map((d) => (
                    <button
                      key={d.kind}
                      className={`device-option ${kind === d.kind ? "is-active" : ""}`}
                      onClick={() => chooseKind(d.kind)}
                    >
                      <span className="device-option__icon">
                        <Icon name={d.icon} />
                      </span>
                      <b>{d.name}</b>
                      <em>{d.model}</em>
                      <span>{d.tagline}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="wizard__body pair">
                <div className="pair__qr" aria-hidden="true">
                  <div className="qr-grid">
                    {QR.join("").split("").map((cell, i) => (
                      <i key={i} className={cell === "1" ? "is-on" : ""} />
                    ))}
                  </div>
                  <span className="pair__scan" />
                  {pairing && (
                    <div className="pair__overlay">
                      <span className="auth__spinner" />
                      Handshaking…
                    </div>
                  )}
                </div>

                <div className="pair__form">
                  <h3>Pair your {spec.name.toLowerCase()}</h3>
                  <p className="wizard__hint">
                    Scan the QR on the node, or type the 6-digit code printed under
                    the battery lid.
                  </p>
                  <label className="field field--dark">
                    <span className="field__label">Pairing code</span>
                    <span className="field__control">
                      <Icon name="qr" className="field__icon" />
                      <input
                        id="pair-code"
                        className="field__input"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="000000"
                        value={code}
                        onChange={(e) => {
                          setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                          setPairError("");
                        }}
                      />
                    </span>
                  </label>
                  {pairError && <span className="field__error">{pairError}</span>}
                  <div className="pair__actions">
                    <button
                      className="btn btn--ghost btn--sm"
                      onClick={() => {
                        setCode(makePairingCode());
                        setPairError("");
                      }}
                    >
                      Generate demo code
                    </button>
                    <button
                      className="btn btn--primary btn--sm"
                      onClick={pair}
                      disabled={pairing}
                    >
                      Pair device <Icon name="arrowRight" />
                    </button>
                  </div>
                  <p className="wizard__note">
                    Demo pairing — any 6-digit code works. No hardware is contacted.
                  </p>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="wizard__body">
                <h3>Place &amp; configure</h3>
                <p className="wizard__hint">
                  {spec.model} discovered · firmware 1.4.2 · battery 100% · signal
                  −78 dBm
                </p>

                <div className="wizard__fields">
                  <label className="field field--dark">
                    <span className="field__label">Device name</span>
                    <span className="field__control">
                      <Icon name="cpu" className="field__icon" />
                      <input
                        className="field__input"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setErrors((err) => ({ ...err, name: "" }));
                        }}
                        placeholder="Node 05"
                      />
                    </span>
                    {errors.name && <span className="field__error">{errors.name}</span>}
                  </label>

                  <div className="field field--dark">
                    <span className="field__label">Block</span>
                    <div className="segmented">
                      {BLOCKS.map((b) => (
                        <button
                          key={b}
                          className={block === b ? "is-active" : ""}
                          onClick={() => setBlock(b)}
                        >
                          {b.split(" · ")[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field field--dark">
                    <span className="field__label">Reporting interval</span>
                    <div className="segmented">
                      {INTERVALS.map((s) => (
                        <button
                          key={s}
                          className={interval === s ? "is-active" : ""}
                          onClick={() => setIntervalValue(s)}
                        >
                          {s < 60 ? `${s}s` : `${s / 60}m`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="sensor-picker">
                  <span className="field__label">Sensors on this node</span>
                  <div className="sensor-picker__grid">
                    {spec.sensors.map((sensor) => {
                      const on = sensors.includes(sensor);
                      return (
                        <label key={sensor} className={`sensor-toggle ${on ? "is-on" : ""}`}>
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => toggleSensor(sensor)}
                          />
                          <Icon name="check" />
                          {sensor}
                        </label>
                      );
                    })}
                  </div>
                  {errors.sensors && <span className="field__error">{errors.sensors}</span>}
                </div>
              </div>
            )}

            {step === 3 && activated && (
              <div className="wizard__success">
                <span className="auth__check">
                  <svg viewBox="0 0 52 52" aria-hidden="true">
                    <circle cx="26" cy="26" r="24" />
                    <path d="M15 27l7.5 7.5L38 19" />
                  </svg>
                </span>
                <h3>{activated.name} is online</h3>
                <p>
                  {activated.model} paired to {activated.block}. {activated.sensors.length}{" "}
                  sensors are streaming every {activated.interval}s.
                </p>
                <div className="wizard__success-meta">
                  battery 100% · signal −78 dBm · firmware {activated.firmware}
                </div>
                <div className="wizard__actions">
                  <button className="btn btn--primary btn--sm" onClick={restart}>
                    Add another device
                  </button>
                  <a className="btn btn--ghost btn--sm" href="#ledger">
                    See the ledger
                  </a>
                </div>
              </div>
            )}

            {step < 3 && (
              <div className="wizard__foot">
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0}
                >
                  Back
                </button>
                {step === 0 && (
                  <button className="btn btn--primary btn--sm" onClick={() => setStep(1)}>
                    Continue <Icon name="arrowRight" />
                  </button>
                )}
                {step === 1 && (
                  <span className="wizard__foot-note">Step 2 of 4 · secure handshake</span>
                )}
                {step === 2 && (
                  <button className="btn btn--primary btn--sm" onClick={activate}>
                    Activate node <Icon name="arrowRight" />
                  </button>
                )}
              </div>
            )}
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="card fleet-list">
            <div className="card__head">
              <div>
                <span className="eyebrow">Provisioned</span>
                <h3>Fleet</h3>
              </div>
              <span className="chip chip--count">{devices.length} devices</span>
            </div>

            <ul className="devices">
              {devices.map((d) => (
                <li className="device" key={d.id}>
                  <span className={`device__dot is-${d.status}`} />
                  <div className="device__body">
                    <div className="device__title">
                      <b>{d.name}</b>
                      <span>{d.model}</span>
                    </div>
                    <span className="device__block">{d.block}</span>
                    <div className="device__meta">
                      <span><Icon name="battery" />{d.battery}%</span>
                      <span><Icon name="wifi" />{d.signal} dBm</span>
                      <span>{d.sensors.length} sensors</span>
                      <span>{fmtAgo(d.lastSeen)}</span>
                    </div>
                    <div className="device__battery">
                      <i
                        className={d.battery < 45 ? "is-low" : ""}
                        style={{ width: `${d.battery}%` }}
                      />
                    </div>
                  </div>
                  <div className="device__actions">
                    <button onClick={() => ping(d)} aria-label={`Ping ${d.name}`} title="Ping">
                      <Icon name="refresh" />
                    </button>
                    <button
                      onClick={() => remove(d)}
                      aria-label={`Remove ${d.name}`}
                      title="Remove"
                    >
                      <Icon name="trash" />
                    </button>
                  </div>
                </li>
              ))}
              {devices.length === 0 && (
                <li className="devices__empty">
                  No devices yet. Pair your first node to start streaming.
                </li>
              )}
            </ul>

            <p className="card__foot">
              Devices are saved in this browser. Ping writes a signed entry to the
              tracking ledger.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
