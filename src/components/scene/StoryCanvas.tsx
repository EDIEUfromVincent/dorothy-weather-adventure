import { Canvas, useThree } from "@react-three/fiber";
import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { groundSprite, hillsSprite, SPRITE_WORDS, skySprite, sprite } from "../../art/sprites";
import { useStoryStore } from "../../store/storyStore";
import type { Scene, Weather } from "../../types/story";
import { PopupCard } from "./PopupCard";
import { MagicBurst, WeatherFX } from "./WeatherFX";

function AdaptiveCamera() {
  const camera = useThree((state) => state.camera as THREE.PerspectiveCamera);
  const size = useThree((state) => state.size);

  useLayoutEffect(() => {
    // Fit the diorama's width to the page, then look down at it like a reader would.
    const aspect = size.width / Math.max(size.height, 1);
    const fov = 36;
    const fitWidth = 8.4;
    const halfTan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const distance = Math.max(11, fitWidth / 2 / (halfTan * aspect));
    const elevation = THREE.MathUtils.degToRad(aspect < 0.9 ? 24 : 18);
    const target = new THREE.Vector3(0, aspect < 0.9 ? 1.5 : 1.7, 0.4);
    camera.fov = fov;
    camera.position.set(0, target.y + Math.sin(elevation) * distance, target.z + Math.cos(elevation) * distance);
    camera.lookAt(target);
    camera.far = distance + 30;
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

/** The weather-dependent diorama layers: sky arch, rolling hills, ground patch. */
function Backdrop({ weather, ready }: { weather: Weather | "storm"; ready: boolean }) {
  const sky = useMemo(() => skySprite(weather), [weather]);
  const hills = useMemo(() => hillsSprite(weather), [weather]);
  const ground = useMemo(() => groundSprite(weather), [weather]);
  return (
    <>
      <PopupCard textureKey={`sky-${weather}`} def={sky} position={[0, 0, -2.4]} ready={ready} refoldKey={weather}
        border={false} castShadow={false} receiveShadow silent />
      <PopupCard textureKey={`hills-${weather}`} def={hills} position={[0, 0, -1.55]} ready={ready} refoldKey={weather}
        delay={0.08} border={false} castShadow receiveShadow silent />
      <PopupCard textureKey={`ground-${weather}`} def={ground} position={[0, 0.005, 1.3]} ready={ready} refoldKey={weather}
        flat border={false} castShadow={false} receiveShadow silent />
    </>
  );
}

function PopupScene({ scene, ready, weather }: { scene: Scene; ready: boolean; weather: Weather }) {
  return (
    <group position={[0, 0, 1.0]} scale={1.2}>
      {scene.props.map((prop, index) => (
        <PopupCard
          key={`${scene.id}-${prop.id}`}
          textureKey={prop.sprite}
          def={sprite(prop.sprite)}
          position={prop.position}
          rotation={prop.rotation}
          scale={prop.scale}
          flat={prop.flat}
          idle={prop.idle}
          propId={prop.id}
          showOn={prop.showOn}
          ready={ready}
          delay={prop.showOn ? 0 : 0.18 + index * 0.13}
          popIndex={index}
          receiveShadow={prop.flat}
          shown={!prop.onlyWeather || prop.onlyWeather === weather}
          word={SPRITE_WORDS[prop.sprite]}
        />
      ))}
    </group>
  );
}

function SceneWorld({ scene, weather, ready, onRestore }: { scene: Scene; weather: Weather; ready: boolean; onRestore: () => void }) {
  const storm = useStoryStore((state) => state.storm);
  const celebrate = useStoryStore((state) => state.celebrate);
  const backdropWeather = storm ? "storm" : weather;
  const sunLight = weather === "raining" ? 1.2 : weather === "snowing" ? 1.6 : weather === "hot" ? 3 : storm ? 1 : 2.4;
  const sunColor = weather === "hot" ? "#ffd29a" : weather === "raining" ? "#cfdcec" : "#fff3dc";

  return (
    <>
      <ambientLight intensity={weather === "raining" || storm ? 0.85 : 1.05} color="#fff4e2" />
      <hemisphereLight args={["#fff2d6", "#8a7a5a", 1.2]} />
      <directionalLight
        castShadow
        color={sunColor}
        intensity={sunLight}
        position={[-3.5, 7.5, 6]}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={20}
      />
      {/* Transparent floor that only catches shadows, so the real paper page shows through. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <shadowMaterial opacity={0.22} />
      </mesh>
      <Backdrop weather={backdropWeather} ready={ready} />
      <PopupScene key={scene.id} scene={scene} ready={ready} weather={weather} />
      <WeatherFX weather={weather} storm={storm} />
      <MagicBurst trigger={celebrate} />
      <AdaptiveCamera />
      <ContextRecovery onRestore={onRestore} />
    </>
  );
}

class SceneErrorBoundary extends Component<{ children: ReactNode; onRetry: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error("3D scene failed", error, info); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="scene-fallback" role="status">
        <p>3D 장면을 불러오지 못했어요.</p>
        <button type="button" onClick={() => { this.setState({ failed: false }); this.props.onRetry(); }}>다시 시도</button>
      </div>
    );
  }
}

export function StoryCanvas({ scene, weather, ready }: { scene: Scene; weather: Weather; ready: boolean }) {
  const [rendererKey, setRendererKey] = useState(0);
  const recover = useCallback(() => setRendererKey((key) => key + 1), []);
  return (
    <SceneErrorBoundary onRetry={recover}>
      <Canvas
        key={rendererKey}
        dpr={[1, 2]}
        shadows={{ type: THREE.PCFSoftShadowMap }}
        camera={{ fov: 34, near: 0.1, far: 50, position: [0, 4.3, 11] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => { gl.setClearColor(0x000000, 0); }}
      >
        <SceneWorld scene={scene} weather={weather} ready={ready} onRestore={recover} />
      </Canvas>
    </SceneErrorBoundary>
  );
}
