"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { Motes } from "./Spirits";
import { tombstoneTexture, woodTexture } from "./textures";

export interface Grave {
  file: string;
  departedShare: number;
  busFactor: number;
  author: string;
}

function stoneGeometry(h: number) {
  const w = 1.1;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
  s.lineTo(w / 2, 0);
  s.lineTo(-w / 2, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 24 });
}

export function gravePosition(i: number): [number, number, number] {
  return [i * 1.9 - 1, 0, (i % 2 === 0 ? 0 : -1.6) + Math.sin(i * 1.7) * 0.25];
}

function Stone({ g, i, hovered, onHover, onOpen }: { g: Grave; i: number; hovered: boolean; onHover: (i: number | null) => void; onOpen: (file: string) => void }) {
  const h = 1.35 + g.departedShare * 0.45 + (i % 3) * 0.08;
  const geometry = useMemo(() => stoneGeometry(h), [h]);
  const face = useMemo(() => tombstoneTexture(g.file, g.departedShare, g.busFactor, g.author), [g]);
  const tilt = useMemo(() => [(Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.1] as [number, number, number], []);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    if (mat.current) mat.current.emissiveIntensity = THREE.MathUtils.lerp(mat.current.emissiveIntensity, hovered ? 0.5 : 0, 0.15);
  });
  return (
    <group
      position={gravePosition(i)}
      rotation={tilt}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(i);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(g.file);
      }}
    >
      <mesh geometry={geometry} position={[0, 0, -0.11]} castShadow receiveShadow>
        <meshStandardMaterial ref={mat} color="#8a8680" roughness={0.95} emissive="#b11226" emissiveIntensity={0} />
      </mesh>
      <mesh position={[0, (h - 0.5) / 2 + 0.06, 0.145]}>
        <planeGeometry args={[0.92, h - 0.5]} />
        <meshStandardMaterial map={face} roughness={0.95} transparent opacity={0.96} />
      </mesh>
      {/* the mound */}
      <mesh position={[0, 0.0, 0.85]} scale={[0.55, 0.07, 0.85]}>
        <sphereGeometry args={[1, 24, 12]} />
        <meshStandardMaterial color="#1c140f" roughness={1} />
      </mesh>
    </group>
  );
}

function Rig({ count, progress, reduced }: { count: number; progress: MutableRefObject<number>; reduced: boolean }) {
  const { camera, pointer } = useThree();
  const look = useRef(new THREE.Vector3());
  useFrame(() => {
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);
    const span = (count - 1) * 1.9;
    const x = -1 + p * span;
    const pos = new THREE.Vector3(x - 2.2 + (reduced ? 0 : pointer.x * 0.5), 2.1 + (reduced ? 0 : pointer.y * 0.25), 6.6 - Math.sin(p * Math.PI) * 1.2);
    camera.position.lerp(pos, reduced ? 1 : 0.1);
    look.current.lerp(new THREE.Vector3(x + 1.2, 0.8, -0.8), reduced ? 1 : 0.1);
    camera.lookAt(look.current);
  });
  return null;
}

function Ground() {
  const soil = useMemo(() => {
    const t = woodTexture(512, "#120d0a");
    t.repeat.set(10, 10);
    return t;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[80, 40]} />
      <meshStandardMaterial map={soil} color="#2a211b" roughness={1} />
    </mesh>
  );
}

export default function GraveyardScene({
  graves,
  progress,
  hovered,
  onHover,
  onOpen,
  active,
  reduced,
  compact,
}: {
  graves: Grave[];
  progress: MutableRefObject<number>;
  hovered: number | null;
  onHover: (i: number | null) => void;
  onOpen: (file: string) => void;
  active: boolean;
  reduced: boolean;
  compact: boolean;
}) {
  return (
    <Canvas shadows={!compact} dpr={compact ? [1, 1.25] : [1, 1.6]} frameloop={active ? "always" : "never"} camera={{ fov: 42, near: 0.1, far: 60, position: [-2, 1.5, 4.4] }}>
      <color attach="background" args={["#07080b"]} />
      <fog attach="fog" args={["#07080b", 4, 15]} />
      <ambientLight intensity={0.25} color="#9fb2ff" />
      <directionalLight position={[-6, 9, 5]} intensity={1.6} color="#b8c6ff" castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[4, 0.4, 3]} intensity={5} color="#ff2a44" distance={9} />
      <hemisphereLight args={["#8fa4ff", "#1a0d0a", 0.35]} />
      {/* the moon */}
      <mesh position={[9, 7, -14]}>
        <sphereGeometry args={[1.4, 32, 32]} />
        <meshBasicMaterial color="#f4ecd8" toneMapped={false} />
      </mesh>
      <Ground />
      {graves.map((g, i) => (
        <Stone key={g.file} g={g} i={i} hovered={hovered === i} onHover={onHover} onOpen={onOpen} />
      ))}
      <Motes count={compact ? 60 : 180} area={[graves.length * 2 + 8, 1.6, 8]} color="#ff6b7d" reduced={reduced} />
      <Rig count={graves.length} progress={progress} reduced={reduced} />
      {!compact && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.7} />
          <Vignette offset={0.25} darkness={0.9} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
