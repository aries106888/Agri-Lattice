import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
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
    // left and right edge curl gently upward
    positions.push(-w, spineY + w * 0.14, z);
    positions.push(w, spineY + w * 0.14, z);
    positions.push(0, spineY + 0.012, z); // ridge vertex
    uvs.push(0, t, 1, t, 0.5, t);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 3;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    const e = a + 4;
    const f = a + 5;
    indices.push(a, c, f, a, f, d); // left half
    indices.push(c, b, e, c, e, f); // right half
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

function Plant({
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
  const sway = useRef<THREE.Group>(null);
  const scan = useRef<THREE.Mesh>(null);
  const scanGlow = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const leafGeos = useMemo(() => {
    const cache = new Map<string, THREE.BufferGeometry>();
    LEAVES.forEach((l, i) => {
      if (!cache.has(`${i}`)) cache.set(`${i}`, makeLeafGeometry(l.len, l.w));
    });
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
    if (sway.current) {
      const gust = 0.012 + motion * 0.06;
      sway.current.rotation.z = Math.sin(t * 0.9) * gust;
      sway.current.rotation.x = Math.sin(t * 0.62 + 1.3) * gust * 0.6;
      sway.current.position.y = Math.sin(t * 1.2) * 0.004;
    }
    const cycle = (t * 0.32) % 1;
    const y = cycle * 2.25;
    if (scan.current) {
      scan.current.position.y = y;
      const mat = scan.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.55 * Math.sin(cycle * Math.PI);
    }
    if (scanGlow.current) {
      scanGlow.current.position.y = y;
      const mat = scanGlow.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.08 * Math.sin(cycle * Math.PI);
    }
  });

  return (
    <group position={[0, -0.9, 0]}>
      <group ref={sway}>
        {/* stem */}
        <mesh castShadow>
          <tubeGeometry args={[stemCurve, 48, 0.032, 8, false]} />
          <meshStandardMaterial color="#4c7a35" roughness={0.62} metalness={0.05} />
        </mesh>

        {/* leaves */}
        {LEAVES.map((l, i) => {
          const geo = leafGeos.get(`${i}`)!;
          const isHealthy = i % 3 !== 1;
          return (
            <group
              key={i}
              position={[0, l.h, 0]}
              rotation={[0, l.angle, 0]}
            >
              <mesh
                geometry={geo}
                rotation={[l.tilt, 0, 0]}
                scale={l.scale}
                castShadow
              >
                <meshStandardMaterial
                  color={isHealthy ? "#2f6b34" : "#396e33"}
                  roughness={0.5}
                  metalness={0.08}
                  side={THREE.DoubleSide}
                  emissive="#0a2310"
                  emissiveIntensity={0.55}
                />
              </mesh>
              {/* midrib */}
              <mesh
                position={[0, 0.004, 0]}
                rotation={[l.tilt, 0, 0]}
                scale={l.scale}
              >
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

        {/* shoot tip */}
        <mesh position={[0, 2.16, 0]}>
          <coneGeometry args={[0.045, 0.3, 6]} />
          <meshStandardMaterial color="#5d8f3c" roughness={0.6} />
        </mesh>

        {/* disease / pest markers — inside the sway group so they stay pinned */}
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

      {/* soil */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[1.05, 64]} />
        <meshStandardMaterial color="#171f14" roughness={0.95} metalness={0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]}>
        <ringGeometry args={[1.12, 1.15, 64]} />
        <meshBasicMaterial color="#8fd452" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <ringGeometry args={[0.62, 0.625, 64]} />
        <meshBasicMaterial color="#4e7d38" transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>

      {/* scanning rings */}
      <mesh ref={scan} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]}>
        <ringGeometry args={[0.55, 0.6, 72]} />
        <meshBasicMaterial
          color="#c8ff7a"
          transparent
          opacity={0.4}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={scanGlow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]}>
        <ringGeometry args={[0.6, 0.95, 72]} />
        <meshBasicMaterial
          color="#a8ff5e"
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <Sparkles
        count={70}
        scale={[2.4, 2.8, 2.4]}
        position={[0, 1.2, 0]}
        size={2.2}
        speed={0.25}
        opacity={0.55}
        color="#b6f36a"
      />

      <pointLight position={[0, 0.35, 0.4]} color="#a8ff5e" intensity={4} distance={2.4} />
    </group>
  );
}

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
  return (
    <Canvas
      dpr={[1, 2]}
      shadows
      camera={{ position: [2.65, 1.85, 2.95], fov: 34 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.75} color="#cfe6c4" />
      <hemisphereLight args={["#9fd4a6", "#0a120b", 0.7]} />
      <directionalLight
        position={[3.5, 5.5, 3]}
        intensity={2.4}
        color="#eaf7d2"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-4, 2, -3]} intensity={0.7} color="#4d8f6a" />

      <Plant
        findings={findings}
        selected={selected}
        onSelect={onSelect}
        motion={motion}
      />

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate
        autoRotateSpeed={0.55}
        minPolarAngle={0.65}
        maxPolarAngle={1.48}
        enableDamping
        dampingFactor={0.06}
        target={[0, 0.3, 0]}
      />
    </Canvas>
  );
}
