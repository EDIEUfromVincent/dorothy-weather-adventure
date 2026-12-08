import * as THREE from "three";
import type { SpriteDef } from "./sprites";

const PX_PER_UNIT = 220;
const cache = new Map<string, Promise<THREE.CanvasTexture>>();

function loadImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

/**
 * Rasterises a sprite to a texture with a white die-cut paper border around the
 * silhouette, like a real pop-up book cut-out.
 */
export function spriteTexture(key: string, def: SpriteDef, border = true, maxAnisotropy = 4): Promise<THREE.CanvasTexture> {
  const cacheKey = `${key}:${border}`;
  const hit = cache.get(cacheKey);
  if (hit) return hit;
  const pending = loadImage(def.svg).then((image) => {
    const pad = border ? 14 : 0;
    const scale = Math.min(1, 2048 / (Math.max(def.w, def.h) * PX_PER_UNIT));
    const width = Math.round(def.w * PX_PER_UNIT * scale);
    const height = Math.round(def.h * PX_PER_UNIT * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width + pad * 2;
    canvas.height = height + pad * 2;
    const ctx = canvas.getContext("2d")!;

    if (border) {
      // Build the white margin by stamping the silhouette in a ring, then tinting it.
      const silhouette = document.createElement("canvas");
      silhouette.width = canvas.width;
      silhouette.height = canvas.height;
      const sctx = silhouette.getContext("2d")!;
      const radius = pad * 0.75;
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) {
        sctx.drawImage(image, pad + Math.cos(a) * radius, pad + Math.sin(a) * radius, width, height);
      }
      sctx.globalCompositeOperation = "source-in";
      sctx.fillStyle = "#fffaf0";
      sctx.fillRect(0, 0, silhouette.width, silhouette.height);
      ctx.shadowColor = "rgba(80,55,30,.35)";
      ctx.shadowBlur = 3;
      ctx.drawImage(silhouette, 0, 0);
      ctx.shadowColor = "transparent";
    }
    ctx.drawImage(image, pad, pad, width, height);

    // Subtle paper grain so the cut-outs read as printed card.
    const grain = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = grain.data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const n = (Math.random() - 0.5) * 14;
      data[i] += n; data[i + 1] += n; data[i + 2] += n;
    }
    ctx.putImageData(grain, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAnisotropy;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.userData.padRatio = { x: canvas.width / width, y: canvas.height / height };
    return texture;
  });
  cache.set(cacheKey, pending);
  return pending;
}

let softDot: THREE.CanvasTexture | null = null;
export function softDotTexture(): THREE.CanvasTexture {
  if (softDot) return softDot;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.45, "rgba(255,255,255,.85)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  softDot = new THREE.CanvasTexture(canvas);
  return softDot;
}

let rayTexture: THREE.CanvasTexture | null = null;
export function godRayTexture(): THREE.CanvasTexture {
  if (rayTexture) return rayTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const vertical = ctx.createLinearGradient(0, 0, 0, 256);
  vertical.addColorStop(0, "rgba(255,244,200,.95)");
  vertical.addColorStop(1, "rgba(255,244,200,0)");
  ctx.fillStyle = vertical;
  ctx.fillRect(0, 0, 64, 256);
  ctx.globalCompositeOperation = "destination-in";
  const horizontal = ctx.createLinearGradient(0, 0, 64, 0);
  horizontal.addColorStop(0, "rgba(0,0,0,0)");
  horizontal.addColorStop(0.5, "rgba(0,0,0,1)");
  horizontal.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = horizontal;
  ctx.fillRect(0, 0, 64, 256);
  rayTexture = new THREE.CanvasTexture(canvas);
  return rayTexture;
}
