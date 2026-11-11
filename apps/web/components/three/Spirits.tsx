"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/* ---------------- ectoplasm: the apparition rising from a line ---------------- */

const ghostVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const ghostFragment = /* glsl */ `
uniform float uTime;
uniform float uReveal;
uniform vec3 uColor;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = vUv;
  float t = uTime * 0.35;
  // a column that narrows towards the base and sways as it rises
  float sway = (fbm(vec2(uv.y * 2.0, t)) - 0.5) * 0.35 * uv.y;
  float x = (uv.x - 0.5 - sway) / (0.12 + uv.y * 0.32);
  float column = exp(-x * x * 2.2);
  float smoke = fbm(vec2(uv.x * 3.0 + sway, uv.y * 2.6 - t * 1.8));
  float body = column * smoke * 1.45;
  float rise = smoothstep(uReveal * 1.15, uReveal * 1.15 - 0.35, uv.y);
  float fadeTop = smoothstep(1.0, 0.55, uv.y);
  float fadeBase = smoothstep(0.0, 0.06, uv.y);
  float a = clamp(body * rise * fadeTop * fadeBase, 0.0, 1.0);
  vec3 col = mix(uColor, vec3(1.0, 0.78, 0.8), smoothstep(0.55, 1.0, body) * 0.6);
  gl_FragColor = vec4(col * 0.85, a * 0.68);
}`;

export function Apparition({ position, revealKey, reduced }: { position: [number, number, number]; revealKey: number; reduced: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uReveal: { value: 0 }, uColor: { value: new THREE.Color("#d4203a") } }),
    [],
  );
  const last = useRef(-1);
  useFrame(({ camera }, dt) => {
    const m = mat.current;
    if (!m) return;
    if (last.current !== revealKey) {
      last.current = revealKey;
      m.uniforms.uReveal!.value = reduced ? 1 : 0;
    }
    m.uniforms.uTime!.value += reduced ? 0 : dt;
    m.uniforms.uReveal!.value = Math.min(1, m.uniforms.uReveal!.value + dt * 0.55);
    // always face the camera around the vertical axis
    if (mesh.current) {
      const p = mesh.current.position;
      mesh.current.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
    }
  });
  return (
    <mesh ref={mesh} position={[position[0], position[1] + 1.3, position[2]]}>
      <planeGeometry args={[1.9, 2.8, 1, 1]} />
      <shaderMaterial
        ref={mat}
        vertexShader={ghostVertex}
        fragmentShader={ghostFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/* ---------------- candles ---------------- */

export function Candle({ position, height = 0.7, seed = 0, reduced }: { position: [number, number, number]; height?: number; seed?: number; reduced: boolean }) {
  const flame = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed * 10;
    const f = reduced ? 1 : 0.85 + Math.sin(t * 11) * 0.06 + Math.sin(t * 23.7) * 0.05 + Math.sin(t * 5.3) * 0.04;
    if (flame.current) {
      flame.current.scale.set(1, f * 1.15, 1);
      flame.current.position.x = reduced ? 0 : Math.sin(t * 3.1) * 0.01;
    }
    if (light.current) light.current.intensity = 5.5 * f;
  });
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.12, height, 24]} />
        <meshStandardMaterial color="#e9dcc7" roughness={0.65} emissive="#4a2410" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, height + 0.03, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.07, 6]} />
        <meshBasicMaterial color="#111" />
      </mesh>
      <mesh ref={flame} position={[0, height + 0.13, 0]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshBasicMaterial color="#ffd38a" toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, height + 0.25, 0]} color="#ff9a4a" intensity={5.5} distance={7} decay={1.6} />
    </group>
  );
}

/* ---------------- drifting dust and embers ---------------- */

export function Motes({ count = 220, area = [10, 4, 8], color = "#ffcfc4", reduced }: { count?: number; area?: [number, number, number]; color?: string; reduced: boolean }) {
  const points = useRef<THREE.Points>(null);
  const { geometry, speeds } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const sp = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * area[0];
      pos[i * 3 + 1] = Math.random() * area[1];
      pos[i * 3 + 2] = (Math.random() - 0.5) * area[2];
      sp[i] = 0.05 + Math.random() * 0.15;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geometry: g, speeds: sp };
  }, [count, area]);
  useFrame((_, dt) => {
    if (reduced || !points.current) return;
    const a = geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) + speeds[i]! * dt;
      if (y > area[1]) y = 0;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(y * 2 + i) * 0.0015);
    }
    a.needsUpdate = true;
  });
  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial color={color} size={0.03} sizeAttenuation transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}
