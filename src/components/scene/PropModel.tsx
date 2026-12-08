import { useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { FallbackProp, StoryProp } from "../../types/story";

useGLTF.setDecoderPath("/draco/");

function useAssetAvailability(url: string): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { method: "HEAD", signal: controller.signal })
      .then((response) => {
        const contentType = response.headers.get("content-type") ?? "";
        setAvailable(response.ok && !contentType.includes("text/html"));
      })
      .catch(() => setAvailable(false));
    return () => controller.abort();
  }, [url]);

  return available;
}

function LoadedModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const instance = useMemo(() => {
    const copy = skeletonClone(scene);
    copy.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry = object.geometry.clone();
      object.material = Array.isArray(object.material)
        ? object.material.map((material) => material.clone())
        : object.material.clone();
      object.castShadow = true;
      object.receiveShadow = true;
    });
    return copy;
  }, [scene]);

  useEffect(() => () => {
    instance.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    });
    useGLTF.clear(url);
  }, [instance, url]);

  return <primitive object={instance} />;
}

function FallbackPrimitive({ kind }: { kind: FallbackProp }) {
  switch (kind) {
    case "house":
      return (
        <group>
          <mesh castShadow receiveShadow position={[0, 0.65, 0]}><boxGeometry args={[2.1, 1.3, 0.9]} /><meshStandardMaterial color="#ead9ad" /></mesh>
          <mesh castShadow position={[0, 1.55, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.55, 0.8, 4]} /><meshStandardMaterial color="#a95540" /></mesh>
        </group>
      );
    case "person":
    case "witch":
      return (
        <group>
          <mesh castShadow position={[0, 0.8, 0]}><coneGeometry args={[0.55, 1.45, 16]} /><meshStandardMaterial color={kind === "witch" ? "#e99ac8" : "#4a98c6"} /></mesh>
          <mesh castShadow position={[0, 1.75, 0]}><sphereGeometry args={[0.37, 18, 12]} /><meshStandardMaterial color="#efbb8d" /></mesh>
        </group>
      );
    case "dog":
      return (
        <group>
          <mesh castShadow position={[0, 0.43, 0]} scale={[1.35, 0.78, 0.8]}><sphereGeometry args={[0.5, 16, 12]} /><meshStandardMaterial color="#4c382e" /></mesh>
          <mesh castShadow position={[0.58, 0.68, 0]}><sphereGeometry args={[0.34, 16, 12]} /><meshStandardMaterial color="#5a4336" /></mesh>
        </group>
      );
    case "bird":
      return <mesh castShadow><sphereGeometry args={[0.46, 18, 12]} /><meshStandardMaterial color="#d64e48" /></mesh>;
    case "door":
      return <mesh castShadow receiveShadow position={[0, 1, 0]}><boxGeometry args={[1.25, 2, 0.24]} /><meshStandardMaterial color="#49798b" /></mesh>;
    case "map":
      return <mesh castShadow receiveShadow rotation={[-0.55, 0, 0]}><boxGeometry args={[3.2, 0.08, 2.1]} /><meshStandardMaterial color="#ead49a" /></mesh>;
    case "flower":
      return (
        <group>
          <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.04, 0.05, 0.9, 8]} /><meshStandardMaterial color="#4e873f" /></mesh>
          <mesh castShadow position={[0, 0.98, 0]} scale={[1, 0.35, 1]}><sphereGeometry args={[0.38, 16, 10]} /><meshStandardMaterial color="#f0c93d" /></mesh>
        </group>
      );
    case "city":
      return (
        <group>
          {[-0.75, 0, 0.75].map((x, index) => (
            <mesh key={x} castShadow position={[x, 0.75 + index * 0.18, 0]}><cylinderGeometry args={[0.26, 0.42, 1.5 + index * 0.36, 8]} /><meshStandardMaterial color="#4cb67b" /></mesh>
          ))}
        </group>
      );
    case "snowman":
      return (
        <group>
          <mesh castShadow position={[0, 0.6, 0]}><sphereGeometry args={[0.65, 18, 12]} /><meshStandardMaterial color="#f8fbfb" /></mesh>
          <mesh castShadow position={[0, 1.55, 0]}><sphereGeometry args={[0.46, 18, 12]} /><meshStandardMaterial color="#f8fbfb" /></mesh>
        </group>
      );
    case "doughnut":
      return <mesh castShadow rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.45, 0.19, 14, 28]} /><meshStandardMaterial color="#c97e3f" /></mesh>;
    case "lake":
      return <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.8, 48]} /><meshPhysicalMaterial color="#42a9cb" roughness={0.2} transmission={0.08} /></mesh>;
  }
}

export function PropModel({ prop }: { prop: StoryProp }) {
  const available = useAssetAvailability(prop.asset);
  const rotation = prop.rotation ?? [0, 0, 0];
  return (
    <group position={prop.position} rotation={rotation} scale={prop.scale ?? 1}>
      {available ? (
        <Suspense fallback={<FallbackPrimitive kind={prop.fallback} />}>
          <LoadedModel url={prop.asset} />
        </Suspense>
      ) : <FallbackPrimitive kind={prop.fallback} />}
    </group>
  );
}
