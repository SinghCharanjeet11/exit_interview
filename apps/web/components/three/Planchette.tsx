"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * A planchette modelled on Kirby's heart-shaped planchette (New York, about 1865):
 * a wooden heart on two brass castors, with a pencil at its point. Here the pencil
 * points at the line of code being asked about.
 *
 * The canvas sits exactly over the code panel with an orthographic camera at zoom 1,
 * so one world unit is one CSS pixel and the planchette can be placed on a DOM line.
 */

function heartGeometry() {
  const s = new THREE.Shape();
  // Classic heart outline; the point is at (5, 19), the cleft at (5, 5).
  s.moveTo(5, 5);
  s.bezierCurveTo(5, 5, 4, 0, 0, 0);
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7);
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
  s.bezierCurveTo(16, 7, 16, 0, 10, 0);
  s.bezierCurveTo(7, 0, 5, 5, 5, 5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.55, bevelSize: 0.5, bevelSegments: 5, curveSegments: 32 });
  g.translate(-5, -9.5, -0.8);
  g.rotateZ(-Math.PI / 2); // point to the right, towards the code
  return g;
}

function woodTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#a8622f";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const y = Math.random() * 256;
    ctx.strokeStyle = `rgba(${40 + Math.random() * 30}, ${14 + Math.random() * 10}, 4, ${0.18 + Math.random() * 0.25})`;
    ctx.lineWidth = 0.6 + Math.random() * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + Math.sin(x / 40 + i) * 3);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.06, 0.06);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Target {
  x: number;
  y: number;
}

function Body({ target, reduced }: { target: Target; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const size = useThree((s) => s.size);
  const geometry = useMemo(heartGeometry, []);
  const wood = useMemo(woodTexture, []);
  const state = useRef({ y: target.y, vy: 0, t: 0 });

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const st = state.current;
    const toWorld = size.height / 2 - target.y;
    if (reduced) {
      st.y = toWorld;
      st.vy = 0;
    } else {
      // critically damped spring towards the selected line
      const k = 90;
      const d = 2 * Math.sqrt(k);
      const a = k * (toWorld - st.y) - d * st.vy;
      st.vy += a * Math.min(dt, 1 / 30);
      st.y += st.vy * Math.min(dt, 1 / 30);
      st.t += dt;
    }
    const bob = reduced ? 0 : Math.sin(st.t * 1.6) * 1.2;
    g.position.set(-size.width / 2 + target.x, st.y + bob, 40);
    g.rotation.x = -0.55;
    g.rotation.y = reduced ? 0.12 : 0.12 + Math.sin(st.t * 0.9) * 0.05;
    g.rotation.z = THREE.MathUtils.clamp(-st.vy * 0.0016, -0.35, 0.35);
  });

  return (
    <group ref={group} scale={3.1}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial map={wood} color="#f0b07a" roughness={0.5} metalness={0.02} emissive="#3a1405" emissiveIntensity={0.35} />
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
      {/* two brass castors near the cleft */}
      {[-4.2, 4.2].map((y) => (
        <group key={y} position={[-6.6, y, -1.6]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.9, 0.9, 0.5, 20]} />
            <meshStandardMaterial color="#b8913a" metalness={0.85} roughness={0.28} />
          </mesh>
        </group>
      ))}
      {/* the museum label on its back shows through as a pale panel */}
      <mesh position={[-1.2, 0, 1.25]}>
        <planeGeometry args={[7, 6.4]} />
        <meshStandardMaterial color="#e9d68c" roughness={0.9} />
      </mesh>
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
      <Body target={{ x, y }} reduced={reduced} />
    </Canvas>
  );
}
