import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { godRayTexture, softDotTexture } from "../../art/textures";
import type { Weather } from "../../types/story";
import { audioManager } from "../../audio/AudioManager";
import { fx } from "../FxLayer";

/**
 * Real-time weather particle systems living inside the pop-up diorama.
 * All systems stay mounted and cross-fade, so switching weather is instant.
 */

const BOUNDS = { x: 4.6, top: 5.2, zMin: -1.8, zMax: 2.4 };
const rand = (min: number, max: number) => min + Math.random() * (max - min);

/* ---------- a tiny point-sprite shader with per-particle size & alpha ---------- */

function makePointMaterial(color: string, additive = false) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uMap: { value: softDotTexture() },
      uColor: { value: new THREE.Color(color) },
      uScale: { value: 300 },
      uOpacity: { value: 0 }
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aAlpha;
      attribute vec3 aTint;
      varying float vAlpha;
      varying vec3 vTint;
      uniform float uScale;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
        vAlpha = aAlpha;
        vTint = aTint;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      varying vec3 vTint;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float a = tex.a * vAlpha * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor * vTint, a);
      }`
  });
}

interface Cloud {
  geometry: THREE.BufferGeometry;
  pos: Float32Array;
  size: Float32Array;
  alpha: Float32Array;
  tint: Float32Array;
  material: THREE.ShaderMaterial;
}

function usePointCloud(count: number, color: string, additive = false): Cloud {
  const cloud = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    const tint = new Float32Array(count * 3).fill(1);
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("aTint", new THREE.BufferAttribute(tint, 3));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 12);
    return { geometry, pos, size, alpha, tint, material: makePointMaterial(color, additive) };
  }, [count, color, additive]);
  useEffect(() => () => { cloud.geometry.dispose(); cloud.material.dispose(); }, [cloud]);
  const dpr = useThree((state) => state.viewport.dpr);
  const height = useThree((state) => state.size.height);
  cloud.material.uniforms.uScale.value = height * dpr * 0.09;
  return cloud;
}

function flush(cloud: Cloud) {
  const attrs = cloud.geometry.attributes;
  attrs.position.needsUpdate = true;
  attrs.aSize.needsUpdate = true;
  attrs.aAlpha.needsUpdate = true;
}

/** Fades a system in/out smoothly. Returns current level 0..1. */
function fadeLevel(ref: { current: number }, on: boolean, dt: number, speed = 1.6) {
  ref.current += ((on ? 1 : 0) - ref.current) * Math.min(1, dt * speed);
  return ref.current;
}

/* ---------- windy: tornado vortex + flying leaves ---------- */

const TORNADO_COUNT = 900;
function Tornado({ active, storm }: { active: boolean; storm: boolean }) {
  const cloud = usePointCloud(TORNADO_COUNT, "#8d8a7c");
  const level = useRef(0);
  const seeds = useMemo(() => Array.from({ length: TORNADO_COUNT }, () => ({
    h: Math.random(), a: Math.random() * Math.PI * 2, speed: rand(2.5, 5), r: rand(0.85, 1.15), s: rand(0.18, 0.5)
  })), []);
  useMemo(() => {
    for (let i = 0; i < TORNADO_COUNT; i += 1) {
      const shade = rand(0.75, 1.15);
      cloud.tint.set([shade, shade, shade * 0.95], i * 3);
    }
  }, [cloud]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const t = state.clock.elapsedTime;
    const k = fadeLevel(level, active, dt, 1.2);
    cloud.material.uniforms.uOpacity.value = k * (storm ? 1 : 0.8);
    if (k < 0.01) return;
    const baseX = storm ? -1.2 + Math.sin(t * 0.7) * 1.6 : -3.1 + Math.sin(t * 0.9) * 0.25;
    const baseZ = storm ? -0.2 : -0.9;
    const height = storm ? 4.8 : 3.6;
    seeds.forEach((p, i) => {
      p.a += dt * p.speed * (storm ? 1.8 : 1);
      p.h += dt * (storm ? 0.22 : 0.12);
      if (p.h > 1) p.h -= 1;
      const y = p.h * height;
      const lean = Math.sin(t * 1.3 + p.h * 2) * 0.35 * p.h;
      const radius = (0.12 + Math.pow(p.h, 1.6) * (storm ? 1.6 : 1.05)) * p.r;
      cloud.pos[i * 3] = baseX + lean + Math.cos(p.a) * radius;
      cloud.pos[i * 3 + 1] = y;
      cloud.pos[i * 3 + 2] = baseZ + Math.sin(p.a) * radius * 0.6;
      cloud.size[i] = p.s * (0.6 + p.h);
      cloud.alpha[i] = 0.55 * Math.min(1, p.h * 6) * Math.min(1, (1 - p.h) * 5);
    });
    flush(cloud);
  });
  return <points geometry={cloud.geometry} material={cloud.material} frustumCulled={false} />;
}

const LEAF_COUNT = 70;
function Leaves({ active, storm }: { active: boolean; storm: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const level = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const leaves = useMemo(() => Array.from({ length: LEAF_COUNT }, () => ({
    x: rand(-BOUNDS.x, BOUNDS.x), y: rand(0.2, BOUNDS.top), z: rand(BOUNDS.zMin, BOUNDS.zMax),
    speed: rand(1.2, 2.6), spin: rand(2, 7), phase: Math.random() * 6.28, s: rand(0.08, 0.16)
  })), []);
  const colors = useMemo(() => {
    const palette = ["#6f9a3a", "#a6b84a", "#c98f3a", "#b5622f", "#86a23f"].map((c) => new THREE.Color(c));
    return leaves.map((_, i) => palette[i % palette.length]);
  }, [leaves]);
  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    colors.forEach((color, i) => m.setColorAt(i, color));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }, [colors]);

  useFrame((state, delta) => {
    const m = mesh.current;
    if (!m) return;
    const dt = Math.min(delta, 1 / 30);
    const t = state.clock.elapsedTime;
    const k = fadeLevel(level, active, dt);
    m.visible = k > 0.02;
    if (!m.visible) return;
    const wind = storm ? 3.2 : 1.6;
    leaves.forEach((leaf, i) => {
      leaf.x += dt * leaf.speed * wind;
      leaf.y += Math.sin(t * 2 + leaf.phase) * dt * 0.9 - dt * 0.15;
      if (leaf.x > BOUNDS.x + 0.3) { leaf.x = -BOUNDS.x - 0.3; leaf.y = rand(0.3, BOUNDS.top); }
      if (leaf.y < 0.05) leaf.y = BOUNDS.top;
      dummy.position.set(leaf.x, leaf.y, leaf.z);
      dummy.rotation.set(t * leaf.spin + leaf.phase, t * leaf.spin * 0.6, leaf.phase);
      dummy.scale.set(leaf.s * k, leaf.s * 0.55 * k, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, LEAF_COUNT]} frustumCulled={false} castShadow>
      <circleGeometry args={[1, 6]} />
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.8} />
    </instancedMesh>
  );
}

/* ---------- raining: streaks + splashes ---------- */

const RAIN_COUNT = 520;
const SPLASH_COUNT = 260;
function Rain({ active }: { active: boolean }) {
  const level = useRef(0);
  const drops = useMemo(() => Array.from({ length: RAIN_COUNT }, () => ({
    x: rand(-BOUNDS.x, BOUNDS.x), y: rand(0, BOUNDS.top + 2), z: rand(BOUNDS.zMin, BOUNDS.zMax), v: rand(9, 13)
  })), []);
  const lines = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const pos = new Float32Array(RAIN_COUNT * 6);
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const material = new THREE.LineBasicMaterial({ color: "#dff1ff", transparent: true, opacity: 0, depthWrite: false });
    return { geometry, pos, material };
  }, []);
  useEffect(() => () => { lines.geometry.dispose(); lines.material.dispose(); }, [lines]);

  const splash = usePointCloud(SPLASH_COUNT, "#e8f6ff");
  const splashes = useMemo(() => Array.from({ length: SPLASH_COUNT }, () => ({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0 })), []);
  const cursor = useRef(0);
  const flashLight = useRef<THREE.DirectionalLight>(null);
  const nextFlash = useRef(4);
  const flashLevel = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const t = state.clock.elapsedTime;
    const k = fadeLevel(level, active, dt);
    // Occasional lightning: light the diorama, flash the page, then thunder.
    if (active && k > 0.6 && t > nextFlash.current) {
      nextFlash.current = t + 6 + Math.random() * 6;
      flashLevel.current = 1;
      fx.flash();
      window.setTimeout(() => audioManager.play("thunder"), 350 + Math.random() * 400);
    } else if (!active) {
      nextFlash.current = Math.max(nextFlash.current, t + 2.5);
    }
    flashLevel.current = Math.max(0, flashLevel.current - dt * 2.2);
    if (flashLight.current) {
      const f = flashLevel.current;
      flashLight.current.intensity = f > 0.55 ? 6 * f : f > 0.35 ? 0.4 : f > 0.2 ? 4 * f : 0;
    }
    lines.material.opacity = 0.65 * k;
    splash.material.uniforms.uOpacity.value = k;
    if (k < 0.01) return;
    const slant = -0.9;
    drops.forEach((d, i) => {
      d.y -= d.v * dt;
      d.x += slant * dt;
      if (d.y <= 0) {
        // Spawn 2–3 droplets bouncing off the page.
        for (let n = 0; n < 3; n += 1) {
          const s = splashes[cursor.current];
          cursor.current = (cursor.current + 1) % SPLASH_COUNT;
          s.x = d.x; s.y = 0.02; s.z = d.z;
          s.vx = rand(-0.7, 0.7); s.vy = rand(0.9, 1.8); s.vz = rand(-0.5, 0.5);
          s.life = 1;
        }
        d.y = BOUNDS.top + rand(0, 1.5);
        d.x = rand(-BOUNDS.x, BOUNDS.x + 1);
      }
      const o = i * 6;
      lines.pos[o] = d.x; lines.pos[o + 1] = d.y; lines.pos[o + 2] = d.z;
      lines.pos[o + 3] = d.x - slant * 0.045; lines.pos[o + 4] = d.y + 0.42; lines.pos[o + 5] = d.z;
    });
    lines.geometry.attributes.position.needsUpdate = true;

    splashes.forEach((s, i) => {
      if (s.life > 0) {
        s.life -= dt * 2.6;
        s.vy -= 9.8 * dt;
        s.x += s.vx * dt; s.y = Math.max(0.01, s.y + s.vy * dt); s.z += s.vz * dt;
      }
      splash.pos[i * 3] = s.x; splash.pos[i * 3 + 1] = s.y; splash.pos[i * 3 + 2] = s.z;
      splash.size[i] = 0.09;
      splash.alpha[i] = Math.max(0, s.life);
    });
    flush(splash);
  });

  return (
    <>
      <directionalLight ref={flashLight} color="#dbe8ff" intensity={0} position={[2, 9, 4]} />
      <lineSegments geometry={lines.geometry} material={lines.material} frustumCulled={false} />
      <points geometry={splash.geometry} material={splash.material} frustumCulled={false} />
    </>
  );
}

/* ---------- snowing: drifting flakes that pile up on the page ---------- */

const SNOW_COUNT = 650;
const SETTLED_COUNT = 900;
function Snow({ active }: { active: boolean }) {
  const level = useRef(0);
  const flakes = usePointCloud(SNOW_COUNT, "#ffffff");
  const settled = usePointCloud(SETTLED_COUNT, "#ffffff");
  const blanket = useRef<THREE.Mesh>(null);
  const pile = useRef(0);
  const settledCursor = useRef(0);
  const data = useMemo(() => Array.from({ length: SNOW_COUNT }, () => ({
    x: rand(-BOUNDS.x, BOUNDS.x), y: rand(0, BOUNDS.top), z: rand(BOUNDS.zMin, BOUNDS.zMax),
    v: rand(0.35, 0.9), phase: Math.random() * 6.28, s: rand(0.14, 0.34)
  })), []);
  useMemo(() => {
    for (let i = 0; i < SNOW_COUNT; i += 1) flakes.tint.set([1, 1, 1], i * 3);
    for (let i = 0; i < SETTLED_COUNT; i += 1) { settled.pos[i * 3 + 1] = -10; }
  }, [flakes, settled]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const t = state.clock.elapsedTime;
    const k = fadeLevel(level, active, dt, 0.9);
    flakes.material.uniforms.uOpacity.value = k;
    settled.material.uniforms.uOpacity.value = k;
    pile.current = active ? Math.min(1, pile.current + dt / 18) : Math.max(0, pile.current - dt / 2);
    if (blanket.current) {
      const material = blanket.current.material as THREE.MeshStandardMaterial;
      material.opacity = pile.current * 0.85;
      blanket.current.visible = pile.current > 0.01;
      blanket.current.scale.set(0.6 + pile.current * 0.4, 0.6 + pile.current * 0.4, 1);
    }
    if (k < 0.01) return;
    const gust = Math.sin(t * 0.4) * 0.5 + 0.3;
    data.forEach((f, i) => {
      f.y -= f.v * dt;
      f.x += (Math.sin(t * 0.9 + f.phase) * 0.35 + gust) * dt;
      f.z += Math.cos(t * 0.7 + f.phase) * 0.12 * dt;
      if (f.y <= 0.02) {
        if (active && Math.random() < 0.55) {
          const c = settledCursor.current;
          settledCursor.current = (c + 1) % SETTLED_COUNT;
          settled.pos[c * 3] = f.x; settled.pos[c * 3 + 1] = 0.03 + Math.random() * 0.03; settled.pos[c * 3 + 2] = f.z;
          settled.size[c] = f.s * 1.3;
          settled.alpha[c] = 0.95;
        }
        f.y = BOUNDS.top + rand(0, 1);
        f.x = rand(-BOUNDS.x - 1, BOUNDS.x);
      }
      if (f.x > BOUNDS.x + 0.5) f.x = -BOUNDS.x - 0.5;
      flakes.pos[i * 3] = f.x; flakes.pos[i * 3 + 1] = f.y; flakes.pos[i * 3 + 2] = f.z;
      flakes.size[i] = f.s;
      flakes.alpha[i] = 0.95;
    });
    flush(flakes);
    flush(settled);
  });

  return (
    <>
      <points geometry={flakes.geometry} material={flakes.material} frustumCulled={false} />
      <points geometry={settled.geometry} material={settled.material} frustumCulled={false} />
      <mesh ref={blanket} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.3]} receiveShadow visible={false}>
        <circleGeometry args={[4.6, 48]} />
        <meshStandardMaterial color="#fbfdff" transparent opacity={0} roughness={1} depthWrite={false} />
      </mesh>
    </>
  );
}

/* ---------- sunny / hot: god rays + sparkles ---------- */

const SPARKLE_COUNT = 140;
function Sunshine({ active, hot }: { active: boolean; hot: boolean }) {
  const level = useRef(0);
  const rays = useRef<THREE.Group>(null);
  const sparkle = usePointCloud(SPARKLE_COUNT, hot ? "#ffb347" : "#fff3b0", true);
  const rayMaterial = useMemo(() => new THREE.MeshBasicMaterial({
    map: godRayTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, side: THREE.DoubleSide
  }), []);
  useEffect(() => () => rayMaterial.dispose(), [rayMaterial]);
  useEffect(() => { rayMaterial.color.set(hot ? "#ffc070" : "#fff2c4"); }, [hot, rayMaterial]);
  const data = useMemo(() => Array.from({ length: SPARKLE_COUNT }, () => ({
    x: rand(-BOUNDS.x, BOUNDS.x), y: rand(0.2, BOUNDS.top), z: rand(BOUNDS.zMin, BOUNDS.zMax), phase: Math.random() * 6.28, v: rand(0.05, 0.25)
  })), []);
  const glow = useRef<THREE.Mesh>(null);
  const glowMaterial = useMemo(() => new THREE.MeshBasicMaterial({
    map: softDotTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0
  }), []);
  useEffect(() => () => glowMaterial.dispose(), [glowMaterial]);
  useEffect(() => { glowMaterial.color.set(hot ? "#ff9a3c" : "#fff0a8"); }, [hot, glowMaterial]);
  const rayDefs = useMemo(() => Array.from({ length: 6 }, (_, i) => ({ angle: -0.35 - i * 0.16, width: rand(0.5, 1.1), phase: i * 1.7 })), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const t = state.clock.elapsedTime;
    const k = fadeLevel(level, active, dt, 1.2);
    sparkle.material.uniforms.uOpacity.value = k;
    if (rays.current) {
      rays.current.visible = k > 0.01;
      rays.current.children.forEach((child, i) => {
        const def = rayDefs[i];
        child.rotation.z = def.angle + Math.sin(t * 0.25 + def.phase) * 0.04;
      });
    }
    rayMaterial.opacity = k * (0.32 + Math.sin(t * 0.8) * 0.08);
    glowMaterial.opacity = k * (0.55 + Math.sin(t * 1.3) * 0.12);
    if (glow.current) glow.current.scale.setScalar((hot ? 3.4 : 2.8) * (1 + Math.sin(t * 1.3) * 0.05));
    if (k < 0.01) return;
    data.forEach((p, i) => {
      p.y += p.v * dt;
      p.x += Math.sin(t * 0.5 + p.phase) * 0.1 * dt;
      if (p.y > BOUNDS.top) p.y = 0.2;
      sparkle.pos[i * 3] = p.x; sparkle.pos[i * 3 + 1] = p.y; sparkle.pos[i * 3 + 2] = p.z;
      const twinkle = Math.pow(Math.max(0, Math.sin(t * 3 + p.phase * 3)), 6);
      sparkle.size[i] = 0.05 + twinkle * 0.22;
      sparkle.alpha[i] = 0.25 + twinkle * 0.75;
    });
    flush(sparkle);
  });

  return (
    <>
      <mesh ref={glow} material={glowMaterial} position={[2.9, 5.9, -2.2]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <group ref={rays} position={[2.9, 5.8, -2.0]}>
        {rayDefs.map((def, i) => (
          <mesh key={i} material={rayMaterial} rotation={[0, 0, def.angle]}>
            <planeGeometry args={[def.width, 7.5]} />
          </mesh>
        ))}
      </group>
      <points geometry={sparkle.geometry} material={sparkle.material} frustumCulled={false} />
    </>
  );
}

/* ---------- magic burst on correct answers ---------- */

const BURST_COUNT = 120;
export function MagicBurst({ trigger }: { trigger: number }) {
  const cloud = usePointCloud(BURST_COUNT, "#ffffff", true);
  const parts = useMemo(() => Array.from({ length: BURST_COUNT }, () => ({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0 })), []);
  useMemo(() => {
    const palette = [[1, 0.85, 0.3], [1, 0.55, 0.8], [0.6, 0.85, 1], [1, 1, 1]];
    for (let i = 0; i < BURST_COUNT; i += 1) cloud.tint.set(palette[i % palette.length], i * 3);
    cloud.geometry.attributes.aTint.needsUpdate = true;
  }, [cloud]);
  useEffect(() => {
    if (trigger === 0) return;
    parts.forEach((p) => {
      const a = Math.random() * Math.PI * 2;
      const e = rand(0.2, 1.2);
      const v = rand(1.5, 4);
      p.x = rand(-0.3, 0.3); p.y = 1.6; p.z = 0.8;
      p.vx = Math.cos(a) * v; p.vy = Math.sin(e) * v + 1; p.vz = Math.sin(a) * v * 0.4;
      p.life = rand(0.7, 1.2);
    });
  }, [trigger, parts]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    cloud.material.uniforms.uOpacity.value = 1;
    parts.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= 2.5 * dt;
        p.vx *= 0.98; p.vz *= 0.98;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      }
      cloud.pos[i * 3] = p.x; cloud.pos[i * 3 + 1] = p.y; cloud.pos[i * 3 + 2] = p.z;
      cloud.size[i] = 0.2 * Math.max(0, p.life);
      cloud.alpha[i] = Math.max(0, Math.min(1, p.life * 1.5));
    });
    flush(cloud);
  });
  return <points geometry={cloud.geometry} material={cloud.material} frustumCulled={false} />;
}

export function WeatherFX({ weather, storm }: { weather: Weather; storm: boolean }) {
  return (
    <>
      <Tornado active={weather === "windy"} storm={storm} />
      <Leaves active={weather === "windy"} storm={storm} />
      <Rain active={weather === "raining"} />
      <Snow active={weather === "snowing"} />
      <Sunshine active={weather === "sunny" || weather === "hot"} hot={weather === "hot"} />
    </>
  );
}
