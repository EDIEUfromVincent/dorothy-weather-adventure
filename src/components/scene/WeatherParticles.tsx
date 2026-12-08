import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Weather } from "../../types/story";

const PARTICLE_COUNT = 180;

interface Particle {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
}

function randomFor(seed: number) {
  let value = seed;
  return () => {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;
    let result = Math.imul(value ^ (value >>> 15), 1 | value);
    result = (result + Math.imul(result ^ (result >>> 7), 61 | result)) ^ result;
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function WeatherParticles({ weather }: { weather: Weather }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const particles = useMemo<Particle[]>(() => {
    const seed = weather.split("").reduce((total, char) => total + char.charCodeAt(0), 0);
    const random = randomFor(seed);
    return Array.from({ length: PARTICLE_COUNT }, () => ({
      x: random() * 8 - 4,
      y: random() * 6,
      z: random() * 4 - 2,
      speed: 0.6 + random() * 1.4,
      phase: random() * Math.PI * 2
    }));
  }, [weather]);

  useEffect(() => {
    meshRef.current?.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }, []);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const elapsed = state.clock.elapsedTime;
    particles.forEach((particle, index) => {
      if (weather === "raining") {
        particle.y -= delta * particle.speed * 4.2;
        particle.x -= delta * 0.65;
        if (particle.y < -0.2) particle.y = 6;
        dummy.scale.set(0.025, 0.42, 0.025);
      } else if (weather === "snowing") {
        particle.y -= delta * particle.speed * 0.65;
        particle.x += Math.sin(elapsed + particle.phase) * delta * 0.38;
        if (particle.y < -0.2) particle.y = 6;
        dummy.scale.setScalar(0.075 + (index % 4) * 0.015);
      } else if (weather === "windy") {
        particle.x += delta * particle.speed * 1.6;
        particle.y += Math.sin(elapsed * 2 + particle.phase) * delta * 0.6;
        if (particle.x > 4.2) particle.x = -4.2;
        dummy.scale.set(0.13, 0.045, 0.03);
        dummy.rotation.set(elapsed * particle.speed, elapsed + particle.phase, particle.phase);
      } else {
        particle.y += delta * particle.speed * 0.18;
        if (particle.y > 6) particle.y = 0;
        dummy.scale.setScalar(weather === "hot" ? 0.055 : 0.045);
      }
      dummy.position.set(particle.x, particle.y, particle.z);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  const color = weather === "raining" ? "#bce7ff"
    : weather === "snowing" ? "#ffffff"
      : weather === "windy" ? "#6f7d3d"
        : weather === "hot" ? "#ff9f43" : "#ffe887";

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, PARTICLE_COUNT]} frustumCulled={false}>
      {weather === "snowing" || weather === "sunny" || weather === "hot"
        ? <sphereGeometry args={[1, 8, 6]} />
        : <boxGeometry args={[1, 1, 1]} />}
      <meshBasicMaterial color={color} transparent opacity={weather === "raining" ? 0.65 : 0.82} depthWrite={false} />
    </instancedMesh>
  );
}
