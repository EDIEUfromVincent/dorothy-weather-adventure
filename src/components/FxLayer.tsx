import { useEffect, useRef } from "react";

/**
 * DOM effect layer: star bursts on correct answers, badges that fly into the
 * badge tray, a sparkle trail behind the magic-wand cursor, and lightning flashes.
 */

type FxEvent =
  | { type: "burst"; x: number; y: number; colors?: string[] }
  | { type: "fly"; emoji: string; from: DOMRect }
  | { type: "flash" };

const listeners = new Set<(event: FxEvent) => void>();
export const fx = {
  burst(x: number, y: number, colors?: string[]) { listeners.forEach((l) => l({ type: "burst", x, y, colors })); },
  fly(emoji: string, from: DOMRect) { listeners.forEach((l) => l({ type: "fly", emoji, from })); },
  flash() { listeners.forEach((l) => l({ type: "flash" })); }
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const STAR_PATH = "M12 1l3.1 7 7.6.7-5.8 5 1.8 7.4L12 17.3 5.3 21.1l1.8-7.4-5.8-5L8.9 8z";

export function FxLayer() {
  const layer = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current;
    if (!root) return;

    const handle = (event: FxEvent) => {
      if (event.type === "flash") {
        flash.current?.animate(
          [{ opacity: 0 }, { opacity: 0.85, offset: 0.08 }, { opacity: 0.1, offset: 0.2 }, { opacity: 0.6, offset: 0.3 }, { opacity: 0 }],
          { duration: 700, easing: "ease-out" }
        );
        return;
      }
      if (reducedMotion()) return;

      if (event.type === "burst") {
        const colors = event.colors ?? ["#ffd93d", "#ff8fc0", "#8fd5ee", "#fff4b8", "#b47cff"];
        for (let i = 0; i < 18; i += 1) {
          const star = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          star.setAttribute("viewBox", "0 0 24 24");
          star.classList.add("fx-star");
          const size = 10 + Math.random() * 16;
          star.style.width = star.style.height = `${size}px`;
          star.style.left = `${event.x - size / 2}px`;
          star.style.top = `${event.y - size / 2}px`;
          star.innerHTML = `<path d="${STAR_PATH}" fill="${colors[i % colors.length]}" stroke="#3b2b33" stroke-width="1.5" stroke-linejoin="round"/>`;
          root.appendChild(star);
          const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
          const distance = 60 + Math.random() * 90;
          const dx = Math.cos(angle) * distance;
          const dy = Math.sin(angle) * distance;
          star.animate(
            [
              { transform: "translate(0,0) scale(.2) rotate(0deg)", opacity: 1 },
              { transform: `translate(${dx}px, ${dy}px) scale(1) rotate(${180 + Math.random() * 180}deg)`, opacity: 1, offset: 0.6 },
              { transform: `translate(${dx * 1.15}px, ${dy * 1.15 + 40}px) scale(.4) rotate(360deg)`, opacity: 0 }
            ],
            { duration: 900 + Math.random() * 300, easing: "cubic-bezier(.2,.8,.3,1)" }
          ).onfinish = () => star.remove();
        }
        return;
      }

      if (event.type === "fly") {
        const tray = document.querySelector(".text-page .badges > div")?.getBoundingClientRect();
        if (!tray) return;
        const coin = document.createElement("span");
        coin.className = "fx-badge";
        coin.textContent = event.emoji;
        const startX = event.from.left + event.from.width / 2 - 22;
        const startY = event.from.top + event.from.height / 2 - 22;
        coin.style.left = `${startX}px`;
        coin.style.top = `${startY}px`;
        root.appendChild(coin);
        const endX = tray.left + 18 - startX;
        const endY = tray.top + 18 - startY;
        coin.animate(
          [
            { transform: "translate(0,0) scale(.3) rotate(-30deg)", opacity: 0 },
            { transform: "translate(0,-30px) scale(1.4) rotate(10deg)", opacity: 1, offset: 0.25 },
            { transform: `translate(${endX * 0.5}px, ${endY * 0.5 - 120}px) scale(1.2) rotate(200deg)`, offset: 0.6 },
            { transform: `translate(${endX}px, ${endY}px) scale(.8) rotate(360deg)`, opacity: 1 }
          ],
          { duration: 1200, easing: "cubic-bezier(.4,0,.3,1)", fill: "forwards" }
        ).onfinish = () => {
          fx.burst(tray.left + 18, tray.top + 18, ["#ffd93d", "#fff4b8"]);
          coin.remove();
        };
      }
    };
    listeners.add(handle);

    // Sparkle trail behind the magic wand (mouse/pen only).
    let last = 0;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || reducedMotion()) return;
      const target = event.target as Element | null;
      if (!target?.closest(".book-stage.is-open")) return;
      const now = performance.now();
      if (now - last < 45) return;
      last = now;
      const spark = document.createElement("span");
      spark.className = "fx-spark";
      spark.style.left = `${event.clientX - 2 + 14}px`;
      spark.style.top = `${event.clientY - 2 + 2}px`;
      spark.style.background = ["#ffd93d", "#fff", "#ff8fc0", "#8fd5ee"][Math.floor(Math.random() * 4)];
      root.appendChild(spark);
      spark.animate(
        [{ transform: "scale(1)", opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 20}px, ${18 + Math.random() * 14}px) scale(0)`, opacity: 0 }],
        { duration: 650, easing: "ease-out" }
      ).onfinish = () => spark.remove();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      listeners.delete(handle);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <>
      <div ref={flash} className="fx-flash" aria-hidden="true" />
      <div ref={layer} className="fx-layer" aria-hidden="true" />
    </>
  );
}
