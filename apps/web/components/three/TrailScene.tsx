"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { PlanchetteModel } from "./Planchette";
import { Motes } from "./Spirits";
import { evidenceCardTexture } from "./textures";

export interface TrailCard {
  id: string;
  kind: string;
  who: string;
  when: string;
  title: string;
  quote: string;
  final?: boolean;
}

const GAP = 6.5;

export function cardPosition(i: number) {
  return new THREE.Vector3(Math.sin(i * 1.25) * 2.4, Math.cos(i * 0.9) * 0.9, -i * GAP);
}

function Card({ card, i }: { card: TrailCard; i: number }) {
  const tex = useMemo(() => evidenceCardTexture(card), [card]);
  const ref = useRef<THREE.Group>(null);
  const pos = cardPosition(i);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime + i;
    ref.current.position.y = pos.y + Math.sin(t * 0.7) * 0.08;
    ref.current.rotation.y = Math.sin(t * 0.4) * 0.06 - pos.x * 0.06;
  });
  return (
    <group ref={ref} position={pos}>
      <mesh>
        <planeGeometry args={[3.2, 2]} />
        <meshStandardMaterial map={tex} roughness={0.6} emissive={card.final ? "#b11226" : "#000000"} emissiveIntensity={card.final ? 0.4 : 0} toneMapped={!card.final} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[3.26, 2.06]} />
        <meshBasicMaterial color={card.final ? "#ff3a52" : "#3a0d14"} />
      </mesh>
    </group>
  );
}

function Thread({ count }: { count: number }) {
  const geometry = useMemo(() => {
    const pts = Array.from({ length: count }, (_, i) => cardPosition(i).add(new THREE.Vector3(0, -1.15, -0.1)));
    pts.unshift(pts[0]!.clone().add(new THREE.Vector3(-1, 0.4, 6)));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.025, 8, false);
  }, [count]);
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial color="#ff2a44" toneMapped={false} />
    </mesh>
  );
}

function Rig({ count, progress, reduced }: { count: number; progress: MutableRefObject<number>; reduced: boolean }) {
  const { camera, pointer } = useThree();
  const curve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) pts.push(cardPosition(i).add(new THREE.Vector3(-1.9, 0.35, 6.2)));
    return new THREE.CatmullRomCurve3(pts);
  }, [count]);
  const look = useRef(new THREE.Vector3(0, 0, 0));
  const planchette = useRef<THREE.Group>(null);
  useFrame(() => {
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);
    // the same index the caption shows: card n is centred at p = (n + 0.5) / count
    const idx = THREE.MathUtils.clamp(p * count - 0.5, 0, count - 1);
    const pos = curve.getPoint(idx / (count - 1));
    if (!reduced) {
      pos.x += pointer.x * 0.35;
      pos.y += pointer.y * 0.2;
    }
    camera.position.lerp(pos, reduced ? 1 : 0.12);
    const a = cardPosition(Math.floor(idx));
    const b = cardPosition(Math.min(count - 1, Math.floor(idx) + 1));
    look.current.lerp(a.lerp(b, idx % 1).add(new THREE.Vector3(-1.5, 0, 0)), reduced ? 1 : 0.1);
    camera.lookAt(look.current);
    if (planchette.current) {
      // the planchette travels the thread ahead of the camera
      const q = cardPosition(Math.floor(idx)).lerp(cardPosition(Math.min(count - 1, Math.floor(idx) + 1)), idx % 1);
      planchette.current.position.set(q.x, q.y - 1.05, q.z + 0.2);
    }
  });
  return (
    <group ref={planchette} rotation={[-Math.PI / 2 + 0.25, 0, 0]}>
      <PlanchetteModel scale={0.03} glow={0.4} />
    </group>
  );
}

export default function TrailScene({ cards, progress, active, reduced, compact }: { cards: TrailCard[]; progress: MutableRefObject<number>; active: boolean; reduced: boolean; compact: boolean }) {
  return (
    <Canvas dpr={compact ? [1, 1.25] : [1, 1.6]} frameloop={active ? "always" : "never"} camera={{ fov: 45, near: 0.1, far: 80, position: [-1.5, 1.4, 8] }}>
      <color attach="background" args={["#0a0a0a"]} />
      <fog attach="fog" args={["#0a0a0a", 6, 22]} />
      <ambientLight intensity={0.5} />
      <pointLight position={[0, 3, 4]} intensity={40} color="#ffd9c2" distance={20} />
      <pointLight position={[2, -2, -20]} intensity={60} color="#ff2a44" distance={30} />
      {cards.map((c, i) => (
        <Card key={c.id} card={c} i={i} />
      ))}
      <Thread count={cards.length} />
      <Motes count={compact ? 80 : 260} area={[14, 6, cards.length * GAP + 10]} reduced={reduced} />
      <Rig count={cards.length} progress={progress} reduced={reduced} />
      {!compact && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={1.2} luminanceThreshold={0.6} />
          <Vignette offset={0.3} darkness={0.8} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
