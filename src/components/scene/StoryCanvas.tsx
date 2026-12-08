import { ContactShadows } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Scene, Weather } from "../../types/story";
import { PropModel } from "./PropModel";
import { WeatherParticles } from "./WeatherParticles";

function AdaptiveCamera() {
  const camera = useThree((state) => state.camera as THREE.PerspectiveCamera);
  const size = useThree((state) => state.size);

  useLayoutEffect(() => {
    const portraitPenalty = Math.max(0, 1.15 - size.width / Math.max(size.height, 1));
    camera.fov = 36 + portraitPenalty * 22;
    camera.position.set(0, 4.5, 11.5 + portraitPenalty * 2.2);
    camera.lookAt(0, 1, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.height, size.width]);

  return null;
}

function ContextRecovery({ onRestore }: { onRestore: () => void }) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (event: Event) => event.preventDefault();
    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", onRestore);
    return () => {
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", onRestore);
    };
  }, [gl, onRestore]);

  return null;
}

function PopupGroup({ scene }: { scene: Scene }) {
  const groupRef = useRef<THREE.Group>(null);
  const progress = useRef(0);

  useEffect(() => { progress.current = 0; }, [scene.id]);
  useFrame((_, delta) => {
    progress.current = Math.min(1, progress.current + delta * 1.8);
    if (!groupRef.current) return;
    const eased = 1 - Math.pow(1 - progress.current, 4);
    groupRef.current.rotation.x = -Math.PI * 0.46 * (1 - eased);
  });

  return (
    <group ref={groupRef}>
      {scene.props.map((prop) => <PropModel key={prop.id} prop={prop} />)}
    </group>
  );
}

function SceneWorld({ scene, weather, onRestore }: { scene: Scene; weather: Weather; onRestore: () => void }) {
  const background = weather === "snowing" ? "#bdd9e7"
    : weather === "raining" ? "#7b96a5"
      : weather === "hot" ? "#f1c36a" : "#afe0e5";
  const floor = weather === "snowing" ? "#ecf5f7" : weather === "hot" ? "#d8b55d" : "#79ad58";
  return (
    <>
      <color attach="background" args={[background]} />
      <fog attach="fog" args={[background, 11, 22]} />
      <ambientLight intensity={1.35} />
      <hemisphereLight args={["#fff4d8", "#526d48", 2.1]} />
      <directionalLight castShadow intensity={2.5} position={[-4, 8, 6]} shadow-mapSize={[1024, 1024]} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <planeGeometry args={[9, 6]} />
        <meshStandardMaterial color={floor} roughness={1} />
      </mesh>
      <PopupGroup scene={scene} />
      <WeatherParticles weather={weather} />
      <ContactShadows position={[0, 0.01, 0]} scale={8} opacity={0.35} blur={2.5} far={5} />
      <AdaptiveCamera />
      <ContextRecovery onRestore={onRestore} />
    </>
  );
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error("3D scene failed", error, info); }
  render() {
    return this.state.failed
      ? <div className="scene-fallback" role="status">3D 장면을 다시 불러오는 중입니다.</div>
      : this.props.children;
  }
}

export function StoryCanvas({ scene, weather }: { scene: Scene; weather: Weather }) {
  const [rendererKey, setRendererKey] = useState(0);
  const recover = useCallback(() => setRendererKey((key) => key + 1), []);
  return (
    <SceneErrorBoundary key={`${scene.id}-${rendererKey}`}>
      <Canvas
        key={rendererKey}
        dpr={[1, 1.75]}
        shadows
        camera={{ fov: 38, near: 0.1, far: 40, position: [0, 4.5, 11.5] }}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
      >
        <SceneWorld scene={scene} weather={weather} onRestore={recover} />
      </Canvas>
    </SceneErrorBoundary>
  );
}
