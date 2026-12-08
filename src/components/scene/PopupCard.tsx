import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { audioManager } from "../../audio/AudioManager";
import type { SpriteDef } from "../../art/sprites";
import { spriteTexture } from "../../art/textures";
import { useStoryStore } from "../../store/storyStore";
import { story } from "../../data/story";
import type { IdleMotion, Vector3Tuple } from "../../types/story";

export interface PopupCardProps {
  textureKey: string;
  def: SpriteDef;
  position: Vector3Tuple;
  rotation?: Vector3Tuple;
  scale?: number;
  flat?: boolean;
  idle?: IdleMotion;
  propId?: string;
  showOn?: string;
  /** Seconds after the scene becomes ready before this card stands up. */
  delay?: number;
  ready?: boolean;
  popIndex?: number;
  border?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Folds flat and stands back up when this changes (weather backdrops). */
  refoldKey?: string;
  silent?: boolean;
  /** External visibility switch (folds the card down when false). */
  shown?: boolean;
  /** Vocabulary spoken when the cut-out is tapped. */
  word?: { en: string; ko: string };
}

/** Critically-under-damped spring, gives the paper a springy overshoot. */
function spring(value: number, velocity: number, target: number, dt: number, stiffness = 120, damping = 11): [number, number] {
  const force = (target - value) * stiffness - velocity * damping;
  const v = velocity + force * dt;
  return [value + v * dt, v];
}

export function PopupCard({
  textureKey, def, position, rotation, scale = 1, flat = false, idle = "none", propId, showOn,
  delay = 0, ready = true, popIndex = 0, border = true, castShadow = true, receiveShadow = false, refoldKey, silent = false, shown = true, word
}: PopupCardProps) {
  const hinge = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy());
  const camera = useThree((state) => state.camera);
  const hover = useRef({ on: false, lift: 0, poke: 0 });
  const anim = useRef({ angle: -Math.PI / 2, velocity: 0, unfold: 0, unfoldV: 0, started: -1, popped: false, readyAt: -1, fade: 1 });

  useEffect(() => {
    let alive = true;
    void spriteTexture(textureKey, def, border, Math.min(8, anisotropy)).then((tex) => { if (alive) setTexture(tex); });
    return () => { alive = false; };
  }, [textureKey, def, border, anisotropy]);

  // Re-fold whenever the scene/backdrop changes so it pops up again.
  useEffect(() => {
    const a = anim.current;
    a.angle = -Math.PI / 2;
    a.velocity = 0;
    a.unfold = 0;
    a.unfoldV = 0;
    a.popped = false;
    a.readyAt = -1;
  }, [refoldKey, flat]);

  const pad = texture?.userData.padRatio as { x: number; y: number } | undefined;
  const geometry = useMemo(() => {
    const width = def.w * (pad?.x ?? 1);
    const height = def.h * (pad?.y ?? 1);
    const plane = new THREE.PlaneGeometry(width, height);
    // Standing cards hinge on their bottom edge; flat cards are centred on their position.
    if (!flat) plane.translate(0, height / 2 - (height - def.h) / 2, 0);
    return plane;
  }, [def.w, def.h, pad?.x, pad?.y, flat]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const materials = useMemo(() => {
    if (!texture) return null;
    const front = new THREE.MeshStandardMaterial({
      map: texture, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.92, metalness: 0
    });
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texture, alphaTest: 0.5 });
    // Same silhouette, tinted like card stock, a hair behind: gives the cut-out a visible edge thickness.
    const back = new THREE.MeshStandardMaterial({ map: texture, alphaTest: 0.5, color: "#a8916a", roughness: 1, side: THREE.DoubleSide });
    return { front, depth, back };
  }, [texture]);
  useEffect(() => () => { materials?.front.dispose(); materials?.depth.dispose(); materials?.back.dispose(); }, [materials]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 1 / 30);
    const t = state.clock.elapsedTime;
    const a = anim.current;
    const h = hinge.current;
    const b = body.current;
    if (!h || !b) return;

    const { feedbackId } = useStoryStore.getState();
    const hidden = !shown || (showOn ? feedbackId !== showOn : false);

    if (ready && a.readyAt < 0) a.readyAt = t;
    const live = ready && !hidden && texture !== null && a.readyAt >= 0 && t - a.readyAt >= delay;
    if (live && !a.popped) {
      a.popped = true;
      if (!silent) audioManager.play("pop", popIndex);
    }
    if (hidden) { a.popped = false; }

    const target = live ? 0 : -Math.PI / 2;
    [a.angle, a.velocity] = spring(a.angle, a.velocity, target, dt, 140, 10);
    [a.unfold, a.unfoldV] = spring(a.unfold, a.unfoldV, live ? 1 : 0, dt, 160, 12);

    if (flat) {
      h.rotation.x = -Math.PI / 2;
      h.position.y = 0.02; // sit just above the ground layer to avoid z-fighting
      const k = Math.max(0.001, a.unfold);
      h.scale.set(k, k, 1);
    } else {
      h.rotation.x = a.angle;
      h.scale.setScalar(Math.max(0.001, Math.min(1.2, 0.4 + a.unfold * 0.6)));
    }
    h.visible = a.unfold > 0.02 || a.angle > -1.5;

    // Idle life.
    const phase = position[0] * 1.7;
    let x = 0, y = 0, rz = 0, ry = 0;
    switch (idle) {
      case "bob": y = Math.abs(Math.sin(t * 2.2 + phase)) * 0.05; break;
      case "sway": rz = Math.sin(t * 1.4 + phase) * 0.05; break;
      case "dance": y = Math.abs(Math.sin(t * 5 + phase)) * 0.18; rz = Math.sin(t * 5 + phase) * 0.14; break;
      case "spin": rz = Math.sin(t * 2.4) * 0.08; ry = Math.sin(t * 1.3) * 0.35; x = Math.sin(t * 0.9) * 0.25; break;
      case "flutter": y = 0.05 + Math.sin(t * 2 + phase) * 0.07; rz = Math.sin(t * 1.6 + phase) * 0.04; break;
      case "swim": y = Math.sin(t * 2.4 + phase) * 0.05; x = Math.sin(t * 0.8 + phase) * 0.15; rz = Math.sin(t * 2.4 + phase) * 0.05; break;
    }

    // Comic reaction to a wrong answer.
    const reaction = feedbackId ? story.feedback[feedbackId]?.reaction : undefined;
    let fadeTarget = 1;
    if (reaction && propId && reaction.prop === propId) {
      switch (reaction.motion) {
        case "tilt": rz = Math.sin(t * 3) * 0.38; break;
        case "shake": x += Math.sin(t * 45) * 0.06; rz += Math.sin(t * 38) * 0.03; break;
        case "hop": y += Math.abs(Math.sin(t * 9)) * 0.45; rz += Math.sin(t * 9) * 0.12; break;
        case "spin": ry = t * 7; break;
        case "fade": fadeTarget = 0.25 + Math.abs(Math.sin(t * 2.5)) * 0.25; break;
        case "flap": y += Math.abs(Math.sin(t * 7)) * 0.3; rz += Math.sin(t * 14) * 0.18; break;
      }
    }
    // The tornado lifts the Kansas house (and everyone holds on tight).
    if (useStoryStore.getState().storm && (propId === "house" || propId === "toto" || propId === "dorothy")) {
      const lift = propId === "house" ? 1 : 0.35;
      y += (0.4 + Math.sin(t * 3) * 0.3) * lift;
      rz += Math.sin(t * 9 + phase) * 0.12 * (propId === "house" ? 1.4 : 1);
      ry += Math.sin(t * 2.2) * 0.5 * lift;
    }

    a.fade += (fadeTarget - a.fade) * Math.min(1, dt * 6);
    if (materials) {
      const fading = a.fade < 0.98;
      if (materials.front.transparent !== fading) {
        materials.front.transparent = fading;
        materials.front.needsUpdate = true;
      }
      materials.front.opacity = a.fade;
    }

    const hv = hover.current;
    hv.lift += ((hv.on ? 1 : 0) - hv.lift) * Math.min(1, dt * 10);
    hv.poke = Math.max(0, hv.poke - dt * 1.6);
    y += hv.lift * 0.14 + Math.abs(Math.sin(hv.poke * 14)) * hv.poke * 0.35;
    rz += Math.sin(hv.poke * 22) * hv.poke * 0.18;
    const k = 1 + hv.lift * 0.05;

    b.position.set(x, y, 0);
    b.rotation.set(0, ry, rz);
    b.scale.setScalar(k);
  });

  const interactive = Boolean(word);
  const onOver = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    event.stopPropagation();
    hover.current.on = true;
    document.body.style.cursor = "pointer";
  };
  const onOut = () => {
    if (!interactive) return;
    hover.current.on = false;
    document.body.style.cursor = "";
  };
  const onTap = (event: ThreeEvent<MouseEvent>) => {
    if (!word) return;
    event.stopPropagation();
    hover.current.poke = 1;
    audioManager.play("twinkle");
    void audioManager.playVoice(`word_${textureKey}`, word.en);
    const top = new THREE.Vector3();
    (body.current ?? event.object).getWorldPosition(top);
    top.y += def.h * scale * 1.3 + 0.3;
    top.project(camera);
    useStoryStore.getState().setSpotlight({
      en: word.en, ko: word.ko, x: (top.x + 1) * 50, y: (1 - top.y) * 50, key: performance.now()
    });
  };
  useEffect(() => () => { if (hover.current.on) document.body.style.cursor = ""; }, []);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group ref={hinge}>
        <group ref={body}>
          {materials ? (
            <mesh
              geometry={geometry}
              material={materials.front}
              customDepthMaterial={materials.depth}
              castShadow={castShadow}
              receiveShadow={receiveShadow}
              onPointerOver={interactive ? onOver : undefined}
              onPointerOut={interactive ? onOut : undefined}
              onClick={interactive ? onTap : undefined}
            />
          ) : null}
          {materials && !flat && castShadow ? (
            <mesh geometry={geometry} material={materials.back} position={[0.012, -0.006, -0.03]} />
          ) : null}
          {!flat && castShadow ? <FoldTab width={def.w * 0.32} /> : null}
        </group>
      </group>
    </group>
  );
}

/** The little V-fold paper strip behind each cut-out that "holds it up". */
function FoldTab({ width }: { width: number }) {
  return (
    <mesh position={[0, 0.22, -0.23]} rotation={[0.78, 0, 0]} castShadow receiveShadow>
      <planeGeometry args={[width, 0.6]} />
      <meshStandardMaterial color="#efe3c6" roughness={1} side={THREE.DoubleSide} />
    </mesh>
  );
}
