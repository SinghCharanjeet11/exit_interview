"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { forwardRef, useMemo, useRef } from "react";
import * as THREE from "three";
import { woodTexture } from "./textures";

/**
 * A planchette modelled on Kirby's heart-shaped planchette (New York, about 1865):
 * a wooden heart on two brass castors with a pencil at its point.
 * Model space: lies in the XY plane, point towards +X, thickness along Z.
 */
function heartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(5, 5);
  s.bezierCurveTo(5, 5, 4, 0, 0, 0);
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7);
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
  s.bezierCurveTo(16, 7, 16, 0, 10, 0);
  s.bezierCurveTo(7, 0, 5, 5, 5, 5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.55, bevelSize: 0.5, bevelSegments: 5, curveSegments: 40 });
  g.translate(-5, -9.5, -0.8);
  g.rotateZ(-Math.PI / 2);
  return g;
}

export const PlanchetteModel = forwardRef<THREE.Group, { scale?: number; glow?: number }>(function PlanchetteModel({ scale = 1, glow = 0.35 }, ref) {
  const geometry = useMemo(heartGeometry, []);
  const wood = useMemo(() => {
    const t = woodTexture(256, "#a8622f");
    t.repeat.set(0.06, 0.06);
    return t;
  }, []);
  return (
    <group ref={ref} scale={scale}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial map={wood} color="#f0b07a" roughness={0.45} metalness={0.02} emissive="#3a1405" emissiveIntensity={glow} />
      </mesh>
      {/* the lens over the cleft, as later planchettes had */}
      <mesh position={[-1.5, 0, 1.2]}>
        <torusGeometry args={[2.2, 0.35, 16, 40]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[-1.5, 0, 1.15]}>
        <circleGeometry args={[2.0, 40]} />
        <meshPhysicalMaterial color="#ffe9e0" transmission={0.9} roughness={0.05} thickness={0.4} transparent opacity={0.35} />
      </mesh>
      {/* pencil at the point */}
      <group position={[10.6, 0, -0.2]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[0.55, 0.55, 2.8, 16]} />
          <meshStandardMaterial color="#c9a227" roughness={0.6} />
        </mesh>
        <mesh position={[0, 3.3, 0]}>
          <coneGeometry args={[0.55, 1.2, 16]} />
          <meshStandardMaterial color="#e8d3a8" roughness={0.8} />
        </mesh>
        <mesh position={[0, 3.95, 0]}>
          <coneGeometry args={[0.18, 0.4, 12]} />
          <meshStandardMaterial color="#1c1c1c" roughness={0.4} />
        </mesh>
      </group>
      {[-4.2, 4.2].map((y) => (
        <mesh key={y} position={[-6.6, y, -1.6]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.9, 0.9, 0.5, 20]} />
          <meshStandardMaterial color="#b8913a" metalness={0.85} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
});

/* ------- flat overlay version used by the séance app's code view ------- */

function Overlay({ x, y, reduced }: { x: number; y: number; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const size = useThree((s) => s.size);
  const st = useRef({ y, vy: 0, t: 0 });
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const s = st.current;
    const target = size.height / 2 - y;
    const step = Math.min(dt, 1 / 30);
    if (reduced) {
      s.y = target;
      s.vy = 0;
    } else {
      const k = 90;
      s.vy += (k * (target - s.y) - 2 * Math.sqrt(k) * s.vy) * step;
      s.y += s.vy * step;
      s.t += dt;
    }
    g.position.set(-size.width / 2 + x, s.y + (reduced ? 0 : Math.sin(s.t * 1.6) * 1.2), 40);
    g.rotation.set(-0.55, reduced ? 0.12 : 0.12 + Math.sin(s.t * 0.9) * 0.05, THREE.MathUtils.clamp(-s.vy * 0.0016, -0.35, 0.35));
  });
  return (
    <group ref={group}>
      <PlanchetteModel scale={3.1} />
    </group>
  );
}

export default function Planchette({ x, y, reduced }: { x: number; y: number; reduced: boolean }) {
  return (
    <Canvas
      orthographic
      camera={{ zoom: 1, position: [0, 0, 600], near: 1, far: 2000 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      aria-hidden
    >
      <ambientLight intensity={1.3} />
      <directionalLight position={[-300, 400, 500]} intensity={3.6} />
      <directionalLight position={[300, -200, 400]} intensity={1.2} color="#ffd9c2" />
      <pointLight position={[200, -100, 200]} intensity={60000} color="#ff3048" distance={900} />
      <Overlay x={x} y={y} reduced={reduced} />
    </Canvas>
  );
}
