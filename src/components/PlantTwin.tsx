import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type { Finding } from "../lib/telemetry";

/* ---------- procedural leaf ---------- */
function makeLeafGeometry(length: number, width: number, segments = 26) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const w =
      Math.sin(Math.PI * Math.pow(t, 0.72)) * width * (1 - 0.25 * t) + 0.006;
    const spineY =
      Math.sin(t * Math.PI * 0.5) * length * 0.34 - Math.pow(t, 2.4) * length * 0.86;
    const z = t * length;
    positions.push(-w, spineY + w * 0.14, z);
    positions.push(w, spineY + w * 0.14, z);
    positions.push(0, spineY + 0.012, z);
    uvs.push(0, t, 1, t, 0.5, t);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 3;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    const e = a + 4;
    const f = a + 5;
    indices.push(a, c, f, a, f, d);
    indices.push(c, b, e, c, e, f);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const LEAVES = [
  { h: 0.28, angle: 0.2, len: 0.95, w: 0.3, tilt: -0.22, scale: 1 },
  { h: 0.5, angle: 2.5, len: 1.05, w: 0.32, tilt: -0.1, scale: 1.05 },
  { h: 0.78, angle: 4.4, len: 0.98, w: 0.3, tilt: -0.05, scale: 1 },
  { h: 1.02, angle: 0.9, len: 0.9, w: 0.28, tilt: 0.04, scale: 0.95 },
  { h: 1.26, angle: 3.4, len: 0.82, w: 0.26, tilt: 0.12, scale: 0.9 },
  { h: 1.5, angle: 5.6, len: 0.72, w: 0.24, tilt: 0.2, scale: 0.85 },
  { h: 1.72, angle: 1.7, len: 0.6, w: 0.21, tilt: 0.28, scale: 0.78 },
  { h: 1.94, angle: 4.2, len: 0.46, w: 0.17, tilt: 0.36, scale: 0.7 },
];

/* ---------- real-photo textures ---------- */
function usePhotoTexture(url: string, cutout = false, threshold = 240) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let alive = true;
    new THREE.TextureLoader().load(url, (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = 8;

      if (!cutout) {
        if (alive) setTexture(loaded);
        else loaded.dispose();
        return;
      }

      // Paint the white studio backdrop out of the plant photo so each crop
      // stands as a cut-out card on the field.
      const img = loaded.image as HTMLImageElement;
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const px = frame.data;
      for (let i = 0; i < px.length; i += 4) {
        const mn = Math.min(px[i], px[i + 1], px[i + 2]);
        const chroma = Math.max(px[i], px[i + 1], px[i + 2]) - mn;
        if (mn > threshold && chroma < 16) {
          px[i + 3] = 0;
        } else if (mn > threshold - 24 && chroma < 34) {
          px[i + 3] = Math.min(px[i + 3], Math.round(((threshold - mn) / 24) * 255));
        }
      }
      ctx.putImageData(frame, 0, 0);
      loaded.dispose();

      const cut = new THREE.CanvasTexture(canvas);
      cut.colorSpace = THREE.SRGBColorSpace;
      cut.anisotropy = 8;
      if (alive) setTexture(cut);
      else cut.dispose();
    });
    return () => {
      alive = false;
    };
  }, [url, cutout, threshold]);

  return texture;
}

function useCoverageTexture() {
  return useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,255,255,0.72)");
    gradient.addColorStop(0.5, "rgba(255,255,255,0.24)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

/* ---------- field layout ---------- */
const GROUND_Y = -0.9;
const ROWS = 3;
const COLS = 4;
const SPACING_X = 1.55;
const SPACING_Z = 1.8;
const HERO_ROW = 1;
const HERO_COL = 1;

type CropStatus = "healthy" | "watch" | "risk";

type Crop = {
  row: number;
  col: number;
  index: number;
  x: number;
  z: number;
  health: number;
  status: CropStatus;
  scale: number;
  phase: number;
  hero: boolean;
};

const STATUS_COLOR: Record<CropStatus, string> = {
  healthy: "#b6f36a",
  watch: "#ffd166",
  risk: "#ff6b5e",
};

const CROPS: Crop[] = Array.from({ length: ROWS * COLS }, (_, i) => {
  const row = Math.floor(i / COLS);
  const col = i % COLS;
  const health = 74 + ((i * 37 + 11) % 25);
  const status: CropStatus = health >= 92 ? "healthy" : health >= 82 ? "watch" : "risk";
  return {
    row,
    col,
    index: i,
    x: (col - (COLS - 1) / 2) * SPACING_X,
    z: (row - (ROWS - 1) / 2) * SPACING_Z,
    health,
    status,
    scale: 0.9 + ((i * 13) % 19) / 100,
    phase: i * 1.37,
    hero: row === HERO_ROW && col === HERO_COL,
  };
});

const HERO = CROPS.find((c) => c.hero)!;

/* ---------- crop card (real photo, 3 crossed blades) ---------- */
function CropCard({
  crop,
  texture,
  geometry,
  focused,
  hovered,
  onHover,
  onPick,
  motion,
}: {
  crop: Crop;
  texture: THREE.Texture | null;
  geometry: THREE.PlaneGeometry;
  focused: boolean;
  hovered: boolean;
  onHover: (i: number | null) => void;
  onPick: (crop: Crop) => void;
  motion: number;
}) {
  const sway = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!sway.current) return;
    const t = clock.getElapsedTime();
    const gust = 0.014 + motion * 0.05;
    sway.current.rotation.z = Math.sin(t * 0.72 + crop.phase) * gust;
    sway.current.rotation.x = Math.sin(t * 0.51 + crop.phase * 1.6) * gust * 0.55;
  });

  return (
    <group position={[crop.x, GROUND_Y, crop.z]}>
      <group ref={sway}>
        {[0, Math.PI / 3, -Math.PI / 3].map((angle) => (
          <mesh
            key={angle}
            geometry={geometry}
            position={[0, 0.9 * crop.scale, 0]}
            rotation={[0, angle + crop.phase * 0.25, 0]}
            scale={crop.scale}
            onClick={(e) => {
              e.stopPropagation();
              onPick(crop);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover(crop.index);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              onHover(null);
              document.body.style.cursor = "auto";
            }}
          >
            <meshStandardMaterial
              map={texture ?? undefined}
              color={texture ? "#ffffff" : "#3f6b32"}
              alphaTest={0.42}
              side={THREE.DoubleSide}
              roughness={0.78}
              metalness={0.02}
              emissive="#c8ff7a"
              emissiveIntensity={focused || hovered ? 0.16 : 0.04}
            />
          </mesh>
        ))}
      </group>

      {(focused || hovered) && (
        <Html center distanceFactor={7} position={[0, 1.95, 0]} zIndexRange={[20, 0]}>
          <div className="marker-tag">
            <span
              className="marker-tag__dot"
              style={{ background: STATUS_COLOR[crop.status] }}
            />
            Plant {String(crop.index + 1).padStart(2, "0")}
            <b>{crop.health}%</b>
          </div>
        </Html>
      )}
    </group>
  );
}

/* ---------- hero plant: real leaf skin on animated 3D geometry ---------- */
function HeroPlant({
  findings,
  selected,
  onSelect,
  motion,
  leafTexture,
}: {
  findings: Finding[];
  selected: string | null;
  onSelect: (id: string) => void;
  motion: number;
  leafTexture: THREE.Texture | null;
}) {
  const sway = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const leafGeos = useMemo(() => {
    const cache = new Map<string, THREE.BufferGeometry>();
    LEAVES.forEach((l, i) => cache.set(`${i}`, makeLeafGeometry(l.len, l.w)));
    return cache;
  }, []);

  const stemCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.06, 0),
        new THREE.Vector3(0.035, 0.55, 0.02),
        new THREE.Vector3(-0.02, 1.15, -0.01),
        new THREE.Vector3(0.03, 1.75, 0.03),
        new THREE.Vector3(0, 2.12, 0),
      ]),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!sway.current) return;
    const gust = 0.012 + motion * 0.06;
    sway.current.rotation.z = Math.sin(t * 0.9) * gust;
    sway.current.rotation.x = Math.sin(t * 0.62 + 1.3) * gust * 0.6;
    sway.current.position.y = Math.sin(t * 1.2) * 0.004;
  });

  return (
    <group position={[HERO.x, GROUND_Y, HERO.z]} scale={0.86}>
      <group ref={sway}>
        <mesh castShadow>
          <tubeGeometry args={[stemCurve, 48, 0.032, 8, false]} />
          <meshStandardMaterial color="#4c7a35" roughness={0.62} metalness={0.05} />
        </mesh>

        {LEAVES.map((l, i) => {
          const geo = leafGeos.get(`${i}`)!;
          return (
            <group key={i} position={[0, l.h, 0]} rotation={[0, l.angle, 0]}>
              <mesh geometry={geo} rotation={[l.tilt, 0, 0]} scale={l.scale} castShadow>
                <meshStandardMaterial
                  map={leafTexture ?? undefined}
                  color={leafTexture ? "#ffffff" : "#2f6b34"}
                  roughness={0.52}
                  metalness={0.04}
                  side={THREE.DoubleSide}
                  emissive="#0e2410"
                  emissiveIntensity={0.5}
                />
              </mesh>
              <mesh position={[0, 0.004, 0]} rotation={[l.tilt, 0, 0]} scale={l.scale}>
                <tubeGeometry
                  args={[
                    new THREE.CatmullRomCurve3([
                      new THREE.Vector3(0, 0, 0),
                      new THREE.Vector3(0, l.len * 0.14, l.len * 0.5),
                      new THREE.Vector3(0, -l.len * 0.2, l.len),
                    ]),
                    16,
                    0.0045,
                    5,
                    false,
                  ]}
                />
                <meshStandardMaterial
                  color="#7fb04f"
                  emissive="#4f7a2a"
                  emissiveIntensity={0.4}
                  roughness={0.6}
                />
              </mesh>
            </group>
          );
        })}

        <mesh position={[0, 2.16, 0]}>
          <coneGeometry args={[0.045, 0.3, 6]} />
          <meshStandardMaterial color="#5d8f3c" roughness={0.6} />
        </mesh>

        {findings.map((f) => {
          const active = selected === f.id || hovered === f.id;
          const color =
            f.type === "Pest" ? "#ff9d4d" : f.type === "Deficiency" ? "#ffd166" : "#ff6b5e";
          return (
            <group key={f.id} position={f.marker}>
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(f.id);
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHovered(f.id);
                  document.body.style.cursor = "pointer";
                }}
                onPointerOut={() => {
                  setHovered(null);
                  document.body.style.cursor = "auto";
                }}
              >
                <sphereGeometry args={[active ? 0.055 : 0.035, 16, 16]} />
                <meshBasicMaterial color={color} />
              </mesh>
              <mesh>
                <sphereGeometry args={[active ? 0.15 : 0.1, 16, 16]} />
                <meshBasicMaterial color={color} transparent opacity={active ? 0.22 : 0.1} />
              </mesh>
              {active && (
                <Html center distanceFactor={5.5} position={[0, 0.16, 0]} zIndexRange={[20, 0]}>
                  <div className="marker-tag">
                    <span className="marker-tag__dot" style={{ background: color }} />
                    {f.name}
                    <b>{f.confidence}%</b>
                  </div>
                </Html>
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
}

/* ---------- coverage layer: sensor reach across the gaps ---------- */
function CoverageLayer({
  coverageTexture,
  focusedIndex,
}: {
  coverageTexture: THREE.Texture;
  focusedIndex: number;
}) {
  const pulses = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!pulses.current) return;
    const t = clock.getElapsedTime();
    pulses.current.children.forEach((child, i) => {
      const s = 1 + Math.sin(t * 1.1 + i * 0.8) * 0.05;
      child.scale.set(s, 1, s);
    });
  });

  return (
    <>
      <group ref={pulses}>
        {CROPS.map((crop) => {
          const isFocus = crop.index === focusedIndex;
          return (
            <group key={crop.index} position={[crop.x, GROUND_Y + 0.012, crop.z]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[2.6, 2.6]} />
                <meshBasicMaterial
                  map={coverageTexture}
                  transparent
                  depthWrite={false}
                  opacity={isFocus ? 0.95 : 0.6}
                  color={crop.hero ? "#c8ff7a" : STATUS_COLOR[crop.status]}
                />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
                <ringGeometry args={[1.02, 1.035, 64]} />
                <meshBasicMaterial
                  color={isFocus ? "#eaffc0" : STATUS_COLOR[crop.status]}
                  transparent
                  opacity={isFocus ? 0.6 : 0.28}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </>
  );
}

/* ---------- spread routes + spores travelling between plants ---------- */
function SpreadRoutes({ motion }: { motion: number }) {
  const spores = useRef<THREE.Group>(null);

  const routes = useMemo(() => {
    const list: { curve: THREE.QuadraticBezierCurve3; phase: number }[] = [];
    for (const crop of CROPS) {
      const right = CROPS.find((c) => c.row === crop.row && c.col === crop.col + 1);
      const below = CROPS.find((c) => c.row === crop.row + 1 && c.col === crop.col);
      for (const other of [right, below]) {
        if (!other) continue;
        const a = new THREE.Vector3(crop.x, GROUND_Y + 0.62, crop.z);
        const b = new THREE.Vector3(other.x, GROUND_Y + 0.62, other.z);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        mid.y = GROUND_Y + 1.28;
        list.push({
          curve: new THREE.QuadraticBezierCurve3(a, mid, b),
          phase: (crop.index * 0.37 + other.index * 0.11) % 1,
        });
      }
    }
    return list;
  }, []);

  useFrame(({ clock }) => {
    if (!spores.current) return;
    const t = clock.getElapsedTime();
    const speed = 0.16 + motion * 0.12;
    spores.current.children.forEach((spore, i) => {
      const route = routes[i];
      if (!route) return;
      const u = (route.phase + t * speed) % 1;
      const point = route.curve.getPoint(u);
      spore.position.copy(point);
      const mat = (spore as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(u * Math.PI) * 0.85;
    });
  });

  return (
    <>
      {routes.map((route, i) => (
        <mesh key={i}>
          <tubeGeometry args={[route.curve, 24, 0.0045, 4, false]} />
          <meshBasicMaterial
            color="#9fe35c"
            transparent
            opacity={0.16}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
      <group ref={spores}>
        {routes.map((_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshBasicMaterial
              color="#e6ffb0"
              transparent
              opacity={0.8}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

/* ---------- coverage sweep across the whole block ---------- */
function CoverageSweep() {
  const wall = useRef<THREE.Mesh>(null);
  const edge = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const cycle = (t * 0.11) % 1;
    const x = -3.6 + cycle * 7.2;
    if (wall.current) {
      wall.current.position.x = x;
      const mat = wall.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.05 + 0.04 * Math.sin(cycle * Math.PI);
    }
    if (edge.current) {
      edge.current.position.x = -3.6 + Math.min(cycle + 0.004, 1) * 7.2;
      const mat = edge.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.32 * Math.sin(cycle * Math.PI);
    }
  });

  return (
    <>
      <mesh ref={wall} rotation={[0, Math.PI / 2, 0]} position={[0, GROUND_Y + 1.5, 0]}>
        <planeGeometry args={[5.2, 3.2]} />
        <meshBasicMaterial
          color="#c8ff7a"
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={edge} position={[0, GROUND_Y + 1.5, 0]}>
        <boxGeometry args={[0.01, 3.2, 5.2]} />
        <meshBasicMaterial
          color="#d8ffa0"
          transparent
          opacity={0.3}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </>
  );
}

/* ---------- camera focus ---------- */
const TARGET_MIN = new THREE.Vector3(-2.9, -0.6, -2.4);
const TARGET_MAX = new THREE.Vector3(2.9, 1.3, 2.4);

function CameraRig({ x, y, z }: { x: number; y: number; z: number }) {
  const controls = useThree((s) => s.controls) as unknown as {
    target: THREE.Vector3;
    update: () => void;
  } | null;

  const goal = useMemo(() => new THREE.Vector3(x, y, z), [x, y, z]);
  const settled = useRef(false);

  useEffect(() => {
    settled.current = false;
  }, [goal]);

  useFrame(() => {
    if (!controls || settled.current) return;
    controls.target.lerp(goal, 0.09).clamp(TARGET_MIN, TARGET_MAX);
    if (controls.target.distanceTo(goal) < 0.015) {
      controls.target.copy(goal);
      settled.current = true;
    }
    controls.update();
  });

  return null;
}

/* ---------- scene ---------- */
export default function PlantTwin({
  findings,
  selected,
  onSelect,
  motion,
}: {
  findings: Finding[];
  selected: string | null;
  onSelect: (id: string) => void;
  motion: number;
}) {
  const plantTexture = usePhotoTexture("/images/maize-plant.jpg", true);
  const leafTexture = usePhotoTexture("/images/maize-leaf.jpg");
  const coverageTexture = useCoverageTexture();
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number>(HERO.index);
  const [cameraTarget, setCameraTarget] = useState({ x: 0, y: 0.25, z: 0 });

  const billboardGeometry = useMemo(() => new THREE.PlaneGeometry(1.42, 1.9), []);
  useEffect(() => () => billboardGeometry.dispose(), [billboardGeometry]);

  const focusCrop = (crop: Crop) => {
    setFocused(crop.index);
    setCameraTarget({ x: crop.x, y: GROUND_Y + 0.85, z: crop.z });
  };

  return (
    <Canvas
      dpr={[1, 2]}
      shadows
      camera={{ position: [5.1, 3.1, 6.2], fov: 38 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
      onPointerMissed={() => {
        setFocused(HERO.index);
        setCameraTarget({ x: 0, y: 0.25, z: 0 });
      }}
    >
      <ambientLight intensity={0.8} color="#cfe6c4" />
      <hemisphereLight args={["#9fd4a6", "#0a120b", 0.75]} />
      <directionalLight
        position={[4.2, 6.4, 3.4]}
        intensity={2.3}
        color="#eaf7d2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <directionalLight position={[-4.6, 2.2, -3.4]} intensity={0.7} color="#4d8f6a" />

      {/* soil bed + furrows */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} receiveShadow>
        <planeGeometry args={[14, 11]} />
        <meshStandardMaterial color="#121a10" roughness={0.96} metalness={0} />
      </mesh>
      {Array.from({ length: ROWS }, (_, r) => (
        <mesh
          key={r}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, GROUND_Y + 0.006, (r - (ROWS - 1) / 2) * SPACING_Z]}
          receiveShadow
        >
          <planeGeometry args={[5.6, 1.05]} />
          <meshStandardMaterial color="#0b1108" roughness={0.98} metalness={0} />
        </mesh>
      ))}
      <gridHelper
        args={[8.4, 17, "#2c3d24", "#1b2617"]}
        position={[0, GROUND_Y + 0.004, 0]}
      />

      <CoverageLayer coverageTexture={coverageTexture} focusedIndex={focused} />
      <SpreadRoutes motion={motion} />
      <CoverageSweep />

      {CROPS.filter((c) => !c.hero).map((crop) => (
        <CropCard
          key={crop.index}
          crop={crop}
          texture={plantTexture}
          geometry={billboardGeometry}
          focused={focused === crop.index}
          hovered={hovered === crop.index}
          onHover={setHovered}
          onPick={focusCrop}
          motion={motion}
        />
      ))}

      <HeroPlant
        findings={findings}
        selected={selected}
        onSelect={(id) => {
          onSelect(id);
          focusCrop(HERO);
        }}
        motion={motion}
        leafTexture={leafTexture}
      />

      <Sparkles
        count={110}
        scale={[8, 2.6, 6]}
        position={[0, GROUND_Y + 1.2, 0]}
        size={2}
        speed={0.22}
        opacity={0.5}
        color="#b6f36a"
      />

      <CameraRig x={cameraTarget.x} y={cameraTarget.y} z={cameraTarget.z} />

      <OrbitControls
        makeDefault
        enablePan
        enableZoom
        autoRotate
        autoRotateSpeed={0.32}
        minDistance={2.1}
        maxDistance={11.5}
        minPolarAngle={0.28}
        maxPolarAngle={1.5}
        enableDamping
        dampingFactor={0.07}
        target={[0, 0.25, 0]}
      />
    </Canvas>
  );
}
