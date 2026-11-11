"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export interface StrataVersion {
  sha: string;
  date: string;
  author: string;
  subject: string;
  lines: string[];
}

const W = 3.3; // slab width (x)
const D = 3.7; // slab depth (z)
const T = 0.09; // slab thickness
const GAP = 0.34;
const SHOW = 30; // lines drawn on each slab
const TEX_W = 1024;
const HEAD = 120;
const ROW = 34;
const TEX_H = HEAD + SHOW * ROW + 40;
const EDGES = ["#2b59f8", "#b49df8", "#4fd19d", "#f4d25e", "#2b59f8", "#b49df8", "#4fd19d", "#f4d25e"];

function slabTexture(v: StrataVersion, i: number, mark: number | null, born: boolean) {
  const c = document.createElement("canvas");
  c.width = TEX_W;
  c.height = TEX_H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fbfbf8";
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  // header band in the slab's colour
  ctx.fillStyle = born ? "#f4752b" : EDGES[i % EDGES.length]!;
  ctx.fillRect(0, 0, TEX_W, HEAD - 24);
  ctx.fillStyle = "#131315";
  ctx.font = "800 44px 'Bricolage Grotesque', 'Segoe UI', sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(new Date(v.date).getUTCFullYear().toString(), 36, (HEAD - 24) / 2);
  ctx.font = "600 26px Inter, 'Segoe UI', sans-serif";
  const subject = v.subject.length > 46 ? `${v.subject.slice(0, 45)}…` : v.subject;
  ctx.fillText(subject, 170, (HEAD - 24) / 2);
  ctx.font = "22px 'JetBrains Mono', Consolas, monospace";
  for (let n = 0; n < SHOW; n++) {
    const y = HEAD + n * ROW + ROW / 2;
    if (mark === n + 1) {
      ctx.fillStyle = born ? "rgba(244,117,43,0.55)" : "rgba(244,117,43,0.22)";
      ctx.fillRect(0, y - ROW / 2, TEX_W, ROW);
    }
    ctx.fillStyle = "#9aa0ab";
    ctx.textAlign = "right";
    ctx.fillText(String(n + 1), 70, y);
    ctx.textAlign = "left";
    ctx.fillStyle = "#131315";
    ctx.fillText((v.lines[n] ?? "").replace(/\t/g, "  ").slice(0, 62), 92, y);
  }
  ctx.strokeStyle = "#131315";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, TEX_W - 8, TEX_H - 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** z position of a line on the slab surface, in slab-local units. */
function lineZ(line: number) {
  return -D / 2 + ((HEAD + (line - 0.5) * ROW) / TEX_H) * D;
}

function Slab({
  v,
  i,
  count,
  born,
  bornIndex,
  line,
  onPick,
  reduced,
}: {
  v: StrataVersion;
  i: number;
  count: number;
  born: boolean;
  bornIndex: number;
  line: number | null;
  onPick: (i: number) => void;
  reduced: boolean;
}) {
  const g = useRef<THREE.Group>(null);
  const top = useMemo(() => slabTexture(v, i, line, born), [v, i, line, born]);
  useEffect(() => () => top.dispose(), [top]);
  const edge = born ? "#f4752b" : EDGES[i % EDGES.length]!;
  const mats = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ color: edge, roughness: 0.55 });
    const dark = new THREE.MeshStandardMaterial({ color: "#131315", roughness: 0.8 });
    const face = new THREE.MeshStandardMaterial({ map: top, roughness: 0.75 });
    // box face order: +x, -x, +y, -y, +z, -z
    return [side, side, face, dark, side, side];
  }, [top, edge]);

  useFrame((_, dt) => {
    if (!g.current) return;
    // layers above the birth layer lift away; the birth layer slides out like a drawer
    const lift = bornIndex >= 0 && i > bornIndex ? 0.55 : 0;
    const out = born ? 1.15 : 0;
    const ty = i * GAP + lift;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
    g.current.position.y += (ty - g.current.position.y) * k;
    g.current.position.x += (out - g.current.position.x) * k;
  });

  return (
    <group ref={g} position={[0, i * GAP, 0]}>
      <mesh
        material={mats}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onPick(i);
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <boxGeometry args={[W, T, D]} />
      </mesh>
      {i === count - 1 && line !== null && (
        <mesh position={[-W / 2 + 0.09, T / 2 + 0.002, lineZ(line)]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.07, 24]} />
          <meshBasicMaterial color="#f4752b" />
        </mesh>
      )}
    </group>
  );
}

function Beam({ line, bornIndex, count, reduced }: { line: number | null; bornIndex: number; count: number; reduced: boolean }) {
  const m = useRef<THREE.Mesh>(null);
  const grow = useRef(0);
  const key = `${line}-${bornIndex}`;
  const last = useRef(key);
  useFrame((_, dt) => {
    if (!m.current) return;
    if (last.current !== key) {
      last.current = key;
      grow.current = reduced ? 1 : 0;
    }
    grow.current = Math.min(1, grow.current + dt * 1.6);
    const topY = (count - 1) * GAP + 0.55 + 0.6;
    const bottomY = bornIndex * GAP + T / 2;
    const len = Math.max(0.01, (topY - bottomY) * grow.current);
    m.current.scale.set(1, len, 1);
    m.current.position.set(-W / 2 + 0.09 + (bornIndex >= 0 ? 0 : 0), topY - len / 2, line ? lineZ(line) : 0);
    m.current.visible = line !== null && bornIndex >= 0;
  });
  return (
    <mesh ref={m}>
      <cylinderGeometry args={[0.035, 0.035, 1, 16]} />
      <meshBasicMaterial color="#f4752b" toneMapped={false} />
    </mesh>
  );
}

function Rig({ reduced }: { reduced: boolean }) {
  const { camera, pointer } = useThree();
  const base = useMemo(() => new THREE.Vector3(7.4, 6.4, 8.1), []);
  const look = useMemo(() => new THREE.Vector3(0.45, 0.95, 0), []);
  const intro = useRef(reduced ? 1 : 0);
  useFrame((state, dt) => {
    intro.current = Math.min(1, intro.current + dt / 1.8);
    const e = 1 - Math.pow(1 - intro.current, 3);
    const t = state.clock.elapsedTime;
    const sway = reduced ? 0 : Math.sin(t * 0.35) * 0.35;
    const target = new THREE.Vector3(
      base.x + sway + (reduced ? 0 : pointer.x * 0.9),
      base.y + (1 - e) * 4 + (reduced ? 0 : pointer.y * 0.6),
      base.z - sway * 0.6 + (1 - e) * 3,
    );
    camera.position.lerp(target, reduced ? 1 : 0.08);
    camera.lookAt(look);
  });
  return null;
}

export default function StrataScene({
  versions,
  line,
  bornIndex,
  onPick,
  reduced,
}: {
  versions: StrataVersion[];
  line: number | null;
  bornIndex: number;
  onPick: (i: number) => void;
  reduced: boolean;
}) {
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 30, near: 0.1, far: 60, position: [8, 10, 10] }} gl={{ antialias: true }}>
      <color attach="background" args={["#131315"]} />
      <ambientLight intensity={1.15} />
      <directionalLight position={[4, 9, 5]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-6, 3, -4]} intensity={0.6} color="#b49df8" />
      <group position={[0, -0.6, 0]}>
        {versions.map((v, i) => (
          <Slab
            key={v.sha}
            v={v}
            i={i}
            count={versions.length}
            born={i === bornIndex}
            bornIndex={bornIndex}
            line={line}
            onPick={onPick}
            reduced={reduced}
          />
        ))}
        <Beam line={line} bornIndex={bornIndex} count={versions.length} reduced={reduced} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]} receiveShadow>
          <planeGeometry args={[30, 30]} />
          <shadowMaterial opacity={0.35} />
        </mesh>
      </group>
      <Rig reduced={reduced} />
    </Canvas>
  );
}
