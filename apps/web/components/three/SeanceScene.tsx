"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { PlanchetteModel } from "./Planchette";
import { Apparition, Candle, Motes } from "./Spirits";
import { BOARD, boardHeight, drawBoard, lineToV, vToLine, woodTexture } from "./textures";

export interface SceneProps {
  title: string;
  lines: string[];
  first: number;
  recorded: Set<number>;
  selected: number;
  hover: number | null;
  onSelect: (line: number) => void;
  onHover: (line: number | null) => void;
  /** 0 at the top of the hero, 1 when the hero has scrolled away. */
  scroll: MutableRefObject<number>;
  active: boolean;
  reduced: boolean;
  compact: boolean;
}

const BW = 5.2; // board width in world units

function Board(p: SceneProps & { bx: number; bz: number; BH: number }) {
  const canvas = useMemo(() => document.createElement("canvas"), []);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  }, [canvas]);
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    tex.anisotropy = gl.capabilities.getMaxAnisotropy();
    drawBoard(canvas, { title: p.title, lines: p.lines, first: p.first, recorded: p.recorded, selected: p.selected, hover: p.hover });
    tex.needsUpdate = true;
  }, [canvas, tex, gl, p.title, p.lines, p.first, p.recorded, p.selected, p.hover]);

  const lineAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    if (!e.uv) return null;
    const i = vToLine(e.uv.y, p.lines.length);
    return i >= 1 && i <= p.lines.length ? p.first + i - 1 : null;
  };

  return (
    <group position={[p.bx, 0, p.bz]}>
      {/* the slab */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[BW + 0.16, 0.08, p.BH + 0.16]} />
        <meshStandardMaterial color="#2a1610" roughness={0.7} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.081, 0]}
        receiveShadow
        onPointerMove={(e) => {
          e.stopPropagation();
          p.onHover(lineAt(e));
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          p.onHover(null);
          document.body.style.cursor = "";
        }}
        onClick={(e) => {
          e.stopPropagation();
          const l = lineAt(e);
          if (l) p.onSelect(l);
        }}
      >
        <planeGeometry args={[BW, p.BH]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.42} roughness={0.55} metalness={0.05} />
      </mesh>
    </group>
  );
}

function lineZ(line: number, p: { first: number; lines: string[]; bz: number; BH: number }) {
  const v = lineToV(line - p.first + 1, p.lines.length);
  return p.bz - (v - 0.5) * p.BH;
}

function MovingPlanchette(p: SceneProps & { bx: number; bz: number; BH: number }) {
  const g = useRef<THREE.Group>(null);
  const st = useRef({ z: lineZ(p.selected, p), vz: 0, t: 0 });
  const x = p.bx - BW / 2 + 0.42;
  useFrame((_, dt) => {
    if (!g.current) return;
    const s = st.current;
    const target = lineZ(p.selected, p);
    const step = Math.min(dt, 1 / 30);
    if (p.reduced) {
      s.z = target;
      s.vz = 0;
    } else {
      const k = 34;
      s.vz += (k * (target - s.z) - 2 * Math.sqrt(k) * s.vz) * step;
      s.z += s.vz * step;
      s.t += dt;
    }
    const hover = p.reduced ? 0 : 0.03 + Math.sin(s.t * 1.7) * 0.02;
    g.current.position.set(x, 0.16 + hover, s.z);
    g.current.rotation.set(-Math.PI / 2 + (p.reduced ? 0 : s.vz * 0.08), 0, p.reduced ? 0 : Math.sin(s.t * 0.8) * 0.06 - s.vz * 0.05);
  });
  return (
    <group ref={g}>
      <PlanchetteModel scale={0.05} glow={0.25} />
    </group>
  );
}

function Rig(p: { scroll: MutableRefObject<number>; reduced: boolean; focus: THREE.Vector3; compact: boolean }) {
  const { camera, pointer } = useThree();
  const t = useRef(p.reduced ? 1 : 0);
  const look = useRef(new THREE.Vector3());
  const base = p.compact ? new THREE.Vector3(0, 7.4, 6.4) : new THREE.Vector3(-1.2, 5.4, 6.6);
  const start = new THREE.Vector3(base.x - 2, base.y + 4, base.z + 6);
  const target = p.compact ? new THREE.Vector3(0, 0, 0.2) : new THREE.Vector3(0.9, 0, 0.4);
  useFrame((_, dt) => {
    t.current = Math.min(1, t.current + dt / 2.6);
    const intro = 1 - Math.pow(1 - t.current, 3);
    const s = p.reduced ? 0 : p.scroll.current;
    const pos = start.clone().lerp(base, intro);
    // scrolling pushes the camera down towards the asked line
    pos.lerp(new THREE.Vector3(p.focus.x + 1.4, 1.6, p.focus.z + 2.4), s * 0.75);
    if (!p.reduced) {
      pos.x += pointer.x * 0.5;
      pos.y += pointer.y * 0.3;
    }
    camera.position.lerp(pos, p.reduced ? 1 : 0.08);
    look.current.lerp(target.clone().lerp(p.focus, 0.35 + s * 0.6), p.reduced ? 1 : 0.08);
    camera.lookAt(look.current);
  });
  return null;
}

function Table() {
  const wood = useMemo(() => {
    const t = woodTexture(512, "#140d0a");
    t.repeat.set(6, 6);
    return t;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <meshStandardMaterial map={wood} color="#3a2a22" roughness={0.85} />
    </mesh>
  );
}

function Scene(p: SceneProps) {
  const BH = (BW * boardHeight(p.lines.length)) / BOARD.W;
  const bx = p.compact ? 0 : 1.7;
  const bz = 0.2;
  const g = { ...p, bx, bz, BH };
  const focus = useMemo(() => new THREE.Vector3(bx - BW / 2 + 1.2, 0, lineZ(p.selected, g)), [bx, p.selected, BH]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <color attach="background" args={["#0a0807"]} />
      <fog attach="fog" args={["#0a0807", 7, 19]} />
      <ambientLight intensity={0.22} color="#ffd9c2" />
      <directionalLight position={[-4, 8, 4]} intensity={0.55} color="#c9d6ff" />
      <spotLight position={[bx, 6, bz + 1]} angle={0.55} penumbra={0.8} intensity={30} color="#ff2a44" distance={14} />
      <Table />
      <Board {...g} />
      <MovingPlanchette {...g} />
      <Apparition position={[bx - BW / 2 + 1.0, 0.1, lineZ(p.selected, g)]} revealKey={p.selected} reduced={p.reduced} />
      <Candle position={[bx - BW / 2 - 0.6, 0, bz - BH / 2 + 0.4]} height={0.9} seed={1} reduced={p.reduced} />
      <Candle position={[bx + BW / 2 + 0.55, 0, bz - BH / 2 + 1.2]} height={0.6} seed={2} reduced={p.reduced} />
      <Candle position={[bx + BW / 2 + 0.45, 0, bz + BH / 2 - 0.6]} height={0.75} seed={3} reduced={p.reduced} />
      <Motes count={p.compact ? 90 : 240} area={[12, 4, 10]} reduced={p.reduced} />
      <Rig scroll={p.scroll} reduced={p.reduced} focus={focus} compact={p.compact} />
      {!p.compact && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.72} luminanceSmoothing={0.2} />
          <Noise opacity={0.05} />
          <Vignette eskil={false} offset={0.25} darkness={0.85} />
        </EffectComposer>
      )}
    </>
  );
}

export default function SeanceScene(p: SceneProps) {
  return (
    <Canvas
      shadows={!p.compact}
      dpr={p.compact ? [1, 1.25] : [1, 1.6]}
      frameloop={p.active ? "always" : "never"}
      camera={{ fov: 38, near: 0.1, far: 60, position: [-3, 9, 13] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onPointerMissed={() => p.onHover(null)}
    >
      <Scene {...p} />
    </Canvas>
  );
}
