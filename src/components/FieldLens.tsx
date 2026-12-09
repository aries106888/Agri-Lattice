import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { FarmEvent } from "../lib/telemetry";
import { FINDINGS } from "../lib/telemetry";
import { LIBRARY, searchKnowledge, typeTone } from "../lib/knowledge";
import type { KnowledgeEntry } from "../lib/knowledge";
import { profileImage, scoreEntry } from "../lib/imageAnalysis";
import type { ImageFeatures } from "../lib/imageAnalysis";
import { classifyWithModel, entryForLabel, prettyLabel } from "../lib/vision";
import {
  fmtScanTime,
  loadScans,
  makeThumb,
  saveScans,
  type ScanRecord,
} from "../lib/scanHistory";
import { Icon } from "./icons";
import Reveal from "./Reveal";

type CamState = "idle" | "starting" | "live" | "denied" | "unsupported";
type ScanState = "idle" | "running" | "done";
type Match = KnowledgeEntry & { confidence: number };
type ResultState = {
  primary: Match;
  alternate: Match;
  features: ImageFeatures;
  engine: string;
  modelLabel?: string;
  notice?: string;
  crop: string;
};

const SUGGESTIONS = ["Blight", "Armyworm", "Aphids", "Mildew", "Maize"];
const CROPS = ["Auto", "Maize", "Tomato", "Beans", "Kale", "Banana", "Cucurbits"];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the image"));
    img.src = src;
  });
}

export default function FieldLens({
  onLog,
  onToast,
  onOpenPlaybook,
}: {
  onLog: (event: Omit<FarmEvent, "id" | "at">) => void;
  onToast: (message: string) => void;
  onOpenPlaybook: (id: string) => void;
}) {
  const [cam, setCam] = useState<CamState>("idle");
  const [shot, setShot] = useState<string | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [scan, setScan] = useState<ScanState>("idle");
  const [result, setResult] = useState<ResultState | null>(null);
  const [features, setFeatures] = useState<ImageFeatures | null>(null);
  const [crop, setCrop] = useState("Auto");
  const [aiOn, setAiOn] = useState(true);
  const [modelProgress, setModelProgress] = useState<number | null>(null);
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const [history, setHistory] = useState<ScanRecord[]>(() => loadScans());
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<KnowledgeEntry | null>(null);
  const [note, setNote] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);

  const filtered = searchKnowledge(query);
  const reading = Boolean(shot) && !features;

  useEffect(() => {
    const video = videoRef.current;
    if (cam !== "live" || !video || !streamRef.current) return;
    video.srcObject = streamRef.current;
    void video.play().catch(() => {});
  }, [cam]);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Measure the capture whenever it changes (after capture, rotate or bake)
  useEffect(() => {
    if (!shot) return;
    let cancelled = false;
    profileImage(shot)
      .then((f) => {
        if (!cancelled) setFeatures(f);
      })
      .catch(() => {
        if (!cancelled) setFeatures(null);
      });
    return () => {
      cancelled = true;
    };
  }, [shot]);

  const resetAdjustments = () => {
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCam("idle");
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCam("unsupported");
      return;
    }
    setCam("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setCam("live");
    } catch {
      setCam("denied");
    }
  };

  const newCapture = (url: string) => {
    stopCamera();
    setShot(url);
    setFeatures(null);
    setScan("idle");
    setResult(null);
    setSelected(null);
    setNote("");
    resetAdjustments();
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    newCapture(canvas.toDataURL("image/jpeg", 0.92));
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") newCapture(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const useSample = () => {
    newCapture("/images/leaf.jpg");
    setNote("Sample leaf loaded — try the fixes and the scan.");
  };

  const rotate = () => {
    if (!shot) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalHeight;
      canvas.height = img.naturalWidth;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.translate(canvas.width, 0);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, 0, 0);
      setShot(canvas.toDataURL("image/jpeg", 0.92));
      setFeatures(null);
      setResult(null);
      setScan("idle");
      setNote("Rotated 90° clockwise.");
    };
    img.src = shot;
  };

  const bake = (download: boolean) => {
    if (!shot) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
      ctx.drawImage(img, 0, 0);
      const url = canvas.toDataURL("image/jpeg", 0.92);
      setShot(url);
      setFeatures(null);
      setResult(null);
      setScan("idle");
      resetAdjustments();
      if (download) {
        const a = document.createElement("a");
        a.href = url;
        a.download = `agri-lattice-capture-${Date.now()}.jpg`;
        a.click();
        setNote("Fixes applied and image downloaded.");
      } else {
        setNote("Fixes baked into the capture.");
      }
    };
    img.src = shot;
  };

  const autoFix = () => {
    setBrightness(108);
    setContrast(112);
    setSaturate(106);
    setNote("Auto-fix preview — apply to bake it in.");
  };

  /** Analyses the pixels the farmer actually sees, including un-applied fixes. */
  const adjustedCapture = async (src: string): Promise<string> => {
    if (brightness === 100 && contrast === 100 && saturate === 100) return src;
    const img = await loadImage(src);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return src;
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.92);
  };

  const analyze = async () => {
    if (!shot || scan === "running") return;
    const id = ++runId.current;
    setScan("running");
    setResult(null);
    setSelected(null);
    setModelProgress(null);

    try {
      const target = await adjustedCapture(shot);
      const f = await profileImage(target);
      if (id !== runId.current) return;
      setFeatures(f);

      if (f.plantCover < 8) {
        setScan("idle");
        setNote("No plant detected — fill the frame with the leaf and try again.");
        onToast("No plant detected in that frame");
        return;
      }

      const pool =
        crop === "Auto"
          ? LIBRARY
          : LIBRARY.filter((e) => e.crops.some((c) => c.toLowerCase() === crop.toLowerCase()));
      const candidates = pool.length ? pool : LIBRARY;
      const ranked = candidates
        .map((entry) => ({ entry, confidence: scoreEntry(entry, f) }))
        .sort((a, b) => b.confidence - a.confidence);

      let primary: Match = { ...ranked[0].entry, confidence: ranked[0].confidence };
      let alternate: Match = {
        ...(ranked[1]?.entry ?? LIBRARY[0]),
        confidence: ranked[1]?.confidence ?? 40,
      };
      let engine = "Pixel engine · offline";
      let modelLabel: string | undefined;
      let notice: string | undefined;

      if (aiOn) {
        setModelProgress(0);
        try {
          const preds = await Promise.race([
            classifyWithModel(target, setModelProgress),
            new Promise<never>((_, reject) =>
              window.setTimeout(() => reject(new Error("Model load timed out")), 30000)
            ),
          ]);
          if (id !== runId.current) return;
          const top = preds[0];
          if (top) {
            modelLabel = prettyLabel(top.label);
            const entry = entryForLabel(top.label, crop);
            if (entry) {
              primary = { ...entry, confidence: Math.round(top.score * 100) };
              const second = preds[1];
              if (second) {
                const altEntry = entryForLabel(second.label, crop);
                if (altEntry && altEntry.id !== entry.id) {
                  alternate = { ...altEntry, confidence: Math.round(second.score * 100) };
                }
              }
              engine = "MobileNetV2 · PlantVillage";
            }
          }
        } catch {
          notice = online
            ? "The AI model did not finish loading, so the offline pixel engine answered."
            : "Offline — the pixel engine answered. The AI model needs one online scan to cache.";
        } finally {
          setModelProgress(null);
        }
      } else {
        notice = "On-device AI is off — pixel engine only.";
      }

      if (id !== runId.current) return;

      const confidence =
        primary.confidence - (f.quality < 45 && engine.includes("MobileNet") ? 12 : 0);
      primary = { ...primary, confidence: Math.max(20, Math.round(confidence)) };

      const state: ResultState = { primary, alternate, features: f, engine, modelLabel, notice, crop };
      setResult(state);
      setScan("done");

      const record: ScanRecord = {
        id: `${Date.now()}-${Math.round(Math.random() * 1e4)}`,
        at: Date.now(),
        crop: crop === "Auto" ? primary.crops[0] : crop,
        engine,
        name: primary.name,
        entryId: primary.id,
        type: primary.type,
        confidence: primary.confidence,
        modelLabel,
        thumb: await makeThumb(target).catch(() => ""),
        brown: Math.round(f.brown * 10) / 10,
        yellow: Math.round(f.yellow * 10) / 10,
        lesions: f.lesions,
        quality: Math.round(f.quality),
      };
      const nextHistory = [record, ...loadScans()].slice(0, 18);
      setHistory(nextHistory);
      saveScans(nextHistory);

      onLog({
        kind: "disease",
        title: `Camera scan — ${primary.name}`,
        detail: `${primary.confidence}% signal via ${engine} · ${f.brown.toFixed(1)}% brown, ${f.lesions} lesion clusters, quality ${Math.round(f.quality)}/100.`,
        zone: record.crop === "Crop" ? "Field lens" : `Block B · ${record.crop}`,
      });
      onToast(`Scan complete · ${primary.name} ${primary.confidence}%`);
    } catch {
      if (id !== runId.current) return;
      setScan("idle");
      setNote("Could not read that image. Try a JPG or PNG capture.");
      onToast("Could not read that image");
    }
  };

  const openRecord = (rec: ScanRecord) => {
    const entry =
      LIBRARY.find((e) => e.id === rec.entryId) ??
      entryForLabel(rec.modelLabel ?? rec.name, rec.crop) ??
      LIBRARY[0];
    setSelected(entry);
    onToast(`Opened ${rec.name} from history`);
    window.setTimeout(() => {
      document.getElementById("lens-library")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const removeRecord = (id: string) => {
    const next = history.filter((r) => r.id !== id);
    setHistory(next);
    saveScans(next);
  };

  const clearHistory = () => {
    setHistory([]);
    saveScans([]);
    onToast("Scan history cleared");
  };

  const filterStyle = {
    filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`,
  };

  const playbook = selected
    ? FINDINGS.find((f) => f.id === selected.id)
    : result
      ? FINDINGS.find((f) => f.id === result.primary.id)
      : undefined;

  const qualityTone =
    !features ? "mid" : features.quality >= 70 ? "good" : features.quality >= 45 ? "mid" : "low";

  return (
    <section className="section lens" id="lens">
      <Reveal>
        <div className="section__head section__head--row">
          <div>
            <span className="eyebrow">Field lens</span>
            <h2>Point the camera. Identify it. Fix it.</h2>
            <p>
              Take a photo of a leaf, stem or fruit, correct it in place, then read
              an explainable diagnosis backed by real pixel measurements and an
              on-device PlantVillage model.
            </p>
          </div>
          <span className={`chip ${online ? "chip--lime" : "chip--amber"}`}>
            <i className="pulse-dot" /> {online ? "on-device vision" : "offline · pixel engine"}
          </span>
        </div>
      </Reveal>

      <div className="lens__grid">
        <Reveal>
          <div className="card lens__capture">
            <div className="card__head">
              <div>
                <span className="eyebrow">Vision capture</span>
                <h3>Camera &amp; fixes</h3>
              </div>
              <span className="live-tag"><i /> {shot ? "captured" : cam === "live" ? "live" : "ready"}</span>
            </div>

            <div className={`lens__viewport ${scan === "running" ? "is-scanning" : ""}`}>
              {shot ? (
                <img src={shot} alt="Captured plant material for diagnosis" style={filterStyle} />
              ) : cam === "live" ? (
                <video ref={videoRef} playsInline muted />
              ) : (
                <div className="lens__empty">
                  <span className="lens__empty-icon"><Icon name="camera" /></span>
                  <b>Scan a leaf, stem or fruit</b>
                  <span>
                    Open the camera, upload a photo, or try the sample leaf.
                    Everything stays in this browser.
                  </span>
                </div>
              )}

              {cam === "live" && !shot && <span className="lens__frame" aria-hidden="true" />}
              {scan === "running" && <span className="lens__scanline" aria-hidden="true" />}
              {shot && <span className="hud hud--tl">capture · local</span>}
              {shot && (
                <span className="hud hud--tr">
                  {scan === "running" ? "analysing…" : scan === "done" ? "analysed" : "raw"}
                </span>
              )}
            </div>

            {!shot && cam === "live" && (
              <div className="lens__shutter-row">
                <button className="lens__shutter" onClick={capture} aria-label="Take photo">
                  <span />
                </button>
                <button className="btn btn--ghost btn--sm" onClick={stopCamera}>Cancel</button>
              </div>
            )}

            {!shot && cam !== "live" && (
              <>
                <div className="lens__actions">
                  <button
                    className="btn btn--primary btn--sm"
                    onClick={startCamera}
                    disabled={cam === "starting"}
                  >
                    <Icon name="camera" /> {cam === "starting" ? "Starting…" : "Open camera"}
                  </button>
                  <button className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()}>
                    <Icon name="image" /> Upload photo
                  </button>
                  <button className="btn btn--ghost btn--sm lens__sample" onClick={useSample}>
                    Use sample photo
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
                </div>
                {(cam === "denied" || cam === "unsupported") && (
                  <p className="lens__warn">
                    {cam === "denied"
                      ? "Camera permission was blocked. Allow it in the browser, upload a photo, or use the sample."
                      : "This browser doesn’t expose a camera. Upload a photo or use the sample instead."}
                  </p>
                )}
              </>
            )}

            {shot && (
              <div className="lens__editor">
                <div className="lens__editor-head">
                  <span>Fix the capture</span>
                  <div className="lens__editor-tools">
                    <button onClick={rotate} title="Rotate 90°"><Icon name="refresh" /> Rotate</button>
                    <button onClick={autoFix}>Auto-fix</button>
                    <button onClick={() => { resetAdjustments(); setNote("Adjustments reset."); }}>Reset</button>
                  </div>
                </div>

                <label className="lens__slider">
                  <span>Brightness</span>
                  <input type="range" min={50} max={150} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} />
                  <b>{brightness}%</b>
                </label>
                <label className="lens__slider">
                  <span>Contrast</span>
                  <input type="range" min={50} max={150} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} />
                  <b>{contrast}%</b>
                </label>
                <label className="lens__slider">
                  <span>Saturation</span>
                  <input type="range" min={0} max={200} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} />
                  <b>{saturate}%</b>
                </label>

                <div className="lens__editor-actions">
                  <button className="btn btn--ghost btn--sm" onClick={() => bake(false)}>Apply fixes</button>
                  <button className="btn btn--ghost btn--sm" onClick={() => bake(true)}>Apply &amp; save</button>
                  <button className="btn btn--ghost btn--sm" onClick={() => { setShot(null); setResult(null); setScan("idle"); resetAdjustments(); void startCamera(); }}>
                    Retake
                  </button>
                </div>

                {note && <p className="lens__note" role="status"><Icon name="check" /> {note}</p>}
              </div>
            )}

            {shot && (
              <div className="lens__quality">
                <div className="lens__quality-head">
                  <span>Capture quality</span>
                  <b className={`is-${qualityTone}`}>
                    {reading || !features ? "…" : Math.round(features.quality)}
                    <em>/100</em>
                  </b>
                </div>
                <i className="lens__quality-bar">
                  <em
                    className={`is-${qualityTone}`}
                    style={{ width: `${features ? features.quality : 0}%` }}
                  />
                </i>
                <p>{reading ? "Reading pixels…" : features?.hint ?? "Add a capture to measure it."}</p>
                {features && (
                  <div className="lens__evidence">
                    <span>brown <b>{features.brown.toFixed(1)}%</b></span>
                    <span>yellow <b>{features.yellow.toFixed(1)}%</b></span>
                    <span>lesions <b>{features.lesions}</b></span>
                    <span>focus <b>{Math.round(features.sharpness)}</b></span>
                  </div>
                )}
              </div>
            )}

            <div className="lens__controls">
              <label>
                <span>Crop</span>
                <select value={crop} onChange={(e) => setCrop(e.target.value)}>
                  {CROPS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="lens__switch">
                <input type="checkbox" checked={aiOn} onChange={(e) => setAiOn(e.target.checked)} />
                <i />
                <span>On-device AI</span>
              </label>
            </div>

            <button
              className="lens__analyze"
              onClick={analyze}
              disabled={!shot || scan === "running"}
            >
              {scan === "running" ? (
                <>
                  <span className="auth__spinner" />{" "}
                  {modelProgress !== null
                    ? modelProgress > 0
                      ? `Loading vision model · ${modelProgress}%`
                      : "Loading vision model…"
                    : "Running edge vision…"}
                </>
              ) : (
                <>
                  <Icon name="scan" /> Analyze this capture
                </>
              )}
            </button>

            {aiOn && (
              <p className="lens__model-note">
                PlantVillage MobileNetV2 · ~8 MB, downloaded once and cached for offline scans.
              </p>
            )}

            <p className="lens__privacy">
              <Icon name="shield" /> Photos never leave this browser. Pixel analysis is
              always available offline; AI runs locally once cached. Not a lab result.
            </p>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="card lens__panel" id="lens-library">
            <div className="card__head">
              <div>
                <span className="eyebrow">Diagnosis &amp; library</span>
                <h3>Pests &amp; diseases</h3>
              </div>
              <span className="chip chip--count">{filtered.length} entries</span>
            </div>

            <div className="lens__search">
              <Icon name="search" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelected(null);
                }}
                placeholder="Search pests, diseases, crops…"
                aria-label="Search pests and diseases"
              />
              {query && (
                <button onClick={() => setQuery("")} aria-label="Clear search">×</button>
              )}
            </div>

            <div className="lens__suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => { setQuery(s); setSelected(null); }}>{s}</button>
              ))}
            </div>

            {selected ? (
              <div className="lens__detail">
                <button className="lens__back" onClick={() => setSelected(null)}>
                  <Icon name="arrowLeft" /> Back to library
                </button>

                <div className="lens__detail-head">
                  <div>
                    <h3>{selected.name}</h3>
                    <span className="latin">{selected.latin}</span>
                  </div>
                  <span className={`chip chip--${typeTone[selected.type]}`}>{selected.type}</span>
                </div>

                <div className="lens__detail-tags">
                  {selected.crops.map((c) => (
                    <span className="chip" key={c}>{c}</span>
                  ))}
                  <span className="chip">severity · {selected.severity}</span>
                </div>

                <dl className="intel-facts">
                  <div>
                    <dt>Symptoms observed</dt>
                    <dd>{selected.symptoms}</dd>
                  </div>
                  <div>
                    <dt>How it spreads</dt>
                    <dd>{selected.spread}</dd>
                  </div>
                </dl>

                <div className="protocol">
                  <h4>Prevention protocol</h4>
                  <ol>
                    {selected.prevention.map((step, i) => (
                      <li key={step}>
                        <span className="protocol__num">{String(i + 1).padStart(2, "0")}</span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="treat">
                  <span>If already present</span>
                  <p>{selected.treatment}</p>
                </div>

                {FINDINGS.some((f) => f.id === selected.id) && (
                  <button
                    className="btn btn--ghost btn--sm lens__playbook"
                    onClick={() => onOpenPlaybook(selected.id)}
                  >
                    Open in the 3D playbook <Icon name="arrowRight" />
                  </button>
                )}
              </div>
            ) : (
              <>
                {result && query === "" && (
                  <div className="lens__result">
                    <div className="lens__result-head">
                      <span className="chip chip--lime">latest scan</span>
                      <button
                        className="lens__result-close"
                        onClick={() => { setResult(null); setScan("idle"); }}
                        aria-label="Dismiss result"
                      >
                        ×
                      </button>
                    </div>
                    <div className="lens__result-main">
                      <div>
                        <h3>{result.primary.name}</h3>
                        <span className="latin">{result.primary.latin}</span>
                        <div className="lens__result-tags">
                          <span className={`chip chip--${typeTone[result.primary.type]}`}>{result.primary.type}</span>
                          <span className="chip">{result.primary.crops[0]}</span>
                          <span className="chip">{result.primary.severity}</span>
                        </div>
                      </div>
                      <div className="lens__confidence">
                        <b>{result.primary.confidence}%</b>
                        <span>match</span>
                        <i><em style={{ width: `${result.primary.confidence}%` }} /></i>
                      </div>
                    </div>
                    <p>{result.primary.symptoms}</p>

                    <div className="lens__engine">
                      <span className="chip chip--lime">{result.engine}</span>
                      {result.modelLabel && <span className="lens__model-label">class · {result.modelLabel}</span>}
                    </div>

                    <div className="lens__evidence lens__evidence--result">
                      <span>brown <b>{result.features.brown.toFixed(1)}%</b></span>
                      <span>yellow <b>{result.features.yellow.toFixed(1)}%</b></span>
                      <span>white <b>{result.features.white.toFixed(1)}%</b></span>
                      <span>lesions <b>{result.features.lesions}</b></span>
                      <span>quality <b>{Math.round(result.features.quality)}</b></span>
                    </div>

                    {result.notice && (
                      <p className="lens__warn lens__warn--inline">{result.notice}</p>
                    )}

                    <div className="lens__result-foot">
                      <button className="btn btn--ghost btn--sm" onClick={() => setSelected(result.primary)}>
                        Full protocol
                      </button>
                      {playbook && (
                        <button className="btn btn--ghost btn--sm" onClick={() => onOpenPlaybook(playbook.id)}>
                          Playbook <Icon name="arrowRight" />
                        </button>
                      )}
                      {result.alternate.id !== result.primary.id && (
                        <span>alt · {result.alternate.name} {result.alternate.confidence}%</span>
                      )}
                    </div>
                  </div>
                )}

                <div className="lens__list-head">
                  <span>{query ? `Results for “${query}”` : "Browse the library"}</span>
                  <span>{filtered.length} entries</span>
                </div>

                <ul className="lens__list">
                  {filtered.map((entry) => (
                    <li key={entry.id}>
                      <button onClick={() => setSelected(entry)}>
                        <span className={`dot is-${typeTone[entry.type]}`} />
                        <span className="lens__entry">
                          <b>{entry.name}</b>
                          <em>{entry.latin} · {entry.crops.slice(0, 2).join(", ")}</em>
                        </span>
                        <span className="chip">{entry.type}</span>
                      </button>
                    </li>
                  ))}
                </ul>

                {filtered.length === 0 && (
                  <p className="lens__none">
                    No entry matches “{query}”. Try “blight”, “worm” or a crop name.
                  </p>
                )}
              </>
            )}
          </div>
        </Reveal>
      </div>

      <Reveal>
        <div className="card lens__history">
          <div className="card__head">
            <div>
              <span className="eyebrow">Scan history</span>
              <h3>Every capture, kept on this device</h3>
            </div>
            <div className="lens__history-tools">
              <span className="chip chip--count">{history.length} saved</span>
              {history.length > 0 && (
                <button className="btn btn--ghost btn--sm" onClick={clearHistory}>Clear all</button>
              )}
            </div>
          </div>

          {history.length === 0 ? (
            <p className="lens__history-empty">
              No scans yet. Analyse a capture and it will appear here with its
              confidence, engine and pixel evidence.
            </p>
          ) : (
            <div className="lens__history-strip">
              {history.map((rec) => (
                <div className="lens__history-card" key={rec.id}>
                  <button className="lens__history-open" onClick={() => openRecord(rec)}>
                    {rec.thumb ? (
                      <img src={rec.thumb} alt={`${rec.name} scan`} />
                    ) : (
                      <span className="lens__history-noimg"><Icon name="image" /></span>
                    )}
                    <span className="lens__history-body">
                      <b>{rec.name}</b>
                      <em>{fmtScanTime(rec.at)} · {rec.crop}</em>
                      <span className="lens__history-meta">
                        <span className="chip chip--lime">
                          {rec.engine.includes("MobileNet") ? "AI model" : "pixel"}
                        </span>
                        <b>{rec.confidence}%</b>
                      </span>
                    </span>
                  </button>
                  <button
                    className="lens__history-del"
                    onClick={() => removeRecord(rec.id)}
                    aria-label={`Delete ${rec.name} scan`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}
