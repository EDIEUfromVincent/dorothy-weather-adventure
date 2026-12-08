import type { SpriteKey, Weather } from "../types/story";

/**
 * Hand-authored SVG illustrations for the pop-up cut-outs. Each sprite is a
 * world-size (w × h, in scene units) plus an SVG whose viewBox is w*100 × h*100.
 * They are rasterised to textures at runtime, so no image files are needed.
 */
export interface SpriteDef {
  w: number;
  h: number;
  svg: string;
}

const O = "#3b2b33"; // ink outline
const S = `stroke="${O}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const s = `stroke="${O}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

function wrap(w: number, h: number, body: string): SpriteDef {
  return {
    w,
    h,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * 100} ${h * 100}" width="${w * 100}" height="${h * 100}">${body}</svg>`
  };
}

/* ---------- reusable character parts ---------- */

function face(cx: number, cy: number, r: number, skin = "#f6c9a0"): string {
  return `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin}" ${S}/>
    <circle cx="${cx - r * 0.36}" cy="${cy - r * 0.05}" r="${r * 0.11}" fill="${O}"/>
    <circle cx="${cx + r * 0.36}" cy="${cy - r * 0.05}" r="${r * 0.11}" fill="${O}"/>
    <circle cx="${cx - r * 0.33}" cy="${cy - r * 0.1}" r="${r * 0.04}" fill="#fff"/>
    <circle cx="${cx + r * 0.39}" cy="${cy - r * 0.1}" r="${r * 0.04}" fill="#fff"/>
    <ellipse cx="${cx - r * 0.58}" cy="${cy + r * 0.3}" rx="${r * 0.17}" ry="${r * 0.11}" fill="#f29a92" opacity=".75"/>
    <ellipse cx="${cx + r * 0.58}" cy="${cy + r * 0.3}" rx="${r * 0.17}" ry="${r * 0.11}" fill="#f29a92" opacity=".75"/>
    <path d="M${cx - r * 0.25} ${cy + r * 0.33} Q${cx} ${cy + r * 0.58} ${cx + r * 0.25} ${cy + r * 0.33}" fill="none" ${s}/>`;
}

function dorothyBody(winter: boolean): string {
  const dress = winter ? "#5a8fd0" : "#4f97cf";
  return `
    <!-- legs & ruby slippers -->
    <rect x="34" y="150" width="11" height="34" fill="#f6c9a0" ${s}/>
    <rect x="55" y="150" width="11" height="34" fill="#f6c9a0" ${s}/>
    <path d="M26 186 q12 -12 22 -2 v8 h-24z" fill="#d8233b" ${s}/>
    <path d="M52 186 q12 -12 22 -2 v8 h-24z" fill="#d8233b" ${s}/>
    <circle cx="36" cy="186" r="3" fill="#fff"/><circle cx="62" cy="186" r="3" fill="#fff"/>
    <!-- gingham dress -->
    <defs><pattern id="ging" width="12" height="12" patternUnits="userSpaceOnUse">
      <rect width="12" height="12" fill="#fff"/><rect width="6" height="12" fill="${dress}" opacity=".55"/>
      <rect width="12" height="6" fill="${dress}" opacity=".55"/></pattern></defs>
    <path d="M30 88 h40 l18 66 q-38 12 -76 0z" fill="url(#ging)" ${S}/>
    <path d="M36 88 h28 v26 q-14 8 -28 0z" fill="#fff" ${s}/>
    <!-- arms -->
    <path d="M30 94 q-16 18 -14 42" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/>
    <path d="M30 94 q-16 18 -14 42" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    <path d="M70 94 q16 18 14 42" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/>
    <path d="M70 94 q16 18 14 42" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    <circle cx="16" cy="138" r="6" fill="#f6c9a0" ${s}/><circle cx="84" cy="138" r="6" fill="#f6c9a0" ${s}/>
    <!-- braids -->
    <path d="M24 50 q-12 28 -4 46" fill="none" stroke="${O}" stroke-width="15" stroke-linecap="round"/>
    <path d="M24 50 q-12 28 -4 46" fill="none" stroke="#7a4527" stroke-width="9" stroke-linecap="round"/>
    <path d="M76 50 q12 28 4 46" fill="none" stroke="${O}" stroke-width="15" stroke-linecap="round"/>
    <path d="M76 50 q12 28 4 46" fill="none" stroke="#7a4527" stroke-width="9" stroke-linecap="round"/>
    <path d="M14 92 l10 -4 l-2 10z M86 92 l-10 -4 l2 10z" fill="${dress}" ${s}/>
    ${face(50, 52, 30)}
    <path d="M20 48 q4 -30 30 -30 q26 0 30 30 q-14 -14 -30 -12 q-18 -2 -30 12z" fill="#7a4527" ${S}/>
    ${winter
      ? `<path d="M20 36 q30 -40 60 0 z" fill="#d8233b" ${S}/><circle cx="50" cy="12" r="8" fill="#fff" ${s}/>
         <path d="M28 80 h44 l-4 12 h-36z" fill="#d8233b" ${s}/><rect x="56" y="86" width="12" height="28" rx="4" fill="#d8233b" ${s}/>`
      : `<path d="M36 22 q14 -10 28 0" fill="none" stroke="${dress}" stroke-width="7" stroke-linecap="round"/>`}`;
}

function totoBody(): string {
  return `
    <ellipse cx="46" cy="44" rx="32" ry="17" fill="#2c2426" ${S}/>
    <rect x="22" y="50" width="10" height="20" rx="4" fill="#2c2426" ${s}/>
    <rect x="56" y="50" width="10" height="20" rx="4" fill="#2c2426" ${s}/>
    <path d="M14 38 q-12 -14 -2 -24" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="74" cy="28" r="17" fill="#2c2426" ${S}/>
    <path d="M62 16 q-8 -8 -4 -16 q10 4 12 12z" fill="#2c2426" ${s}/>
    <path d="M82 14 q4 -10 12 -10 q0 10 -6 16z" fill="#2c2426" ${s}/>
    <circle cx="70" cy="26" r="3.5" fill="#fff"/><circle cx="82" cy="26" r="3.5" fill="#fff"/>
    <circle cx="70.5" cy="26.5" r="2" fill="${O}"/><circle cx="82.5" cy="26.5" r="2" fill="${O}"/>
    <ellipse cx="86" cy="34" rx="5" ry="3.6" fill="#111"/>
    <path d="M80 40 q4 6 8 0" fill="#e86a7b" ${s}/>
    <path d="M58 34 q8 6 18 4" fill="none" stroke="#d8233b" stroke-width="5" stroke-linecap="round"/>`;
}

function glindaBody(): string {
  return `
    <path d="M60 92 L18 236 q42 14 84 0z" fill="#f4a6cf" ${S}/>
    <path d="M60 92 L36 236 M60 92 L84 236" fill="none" stroke="#e57bb3" stroke-width="4"/>
    <path d="M30 160 q30 16 60 0 M24 200 q36 18 72 0" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/>
    <path d="M22 96 q-14 -26 10 -40 q-2 24 28 36z M98 96 q14 -26 -10 -40 q2 24 -28 36z" fill="#fbe1f0" opacity=".9" ${s}/>
    <path d="M86 112 q16 -6 18 -40" fill="none" stroke="${O}" stroke-width="12" stroke-linecap="round"/>
    <path d="M86 112 q16 -6 18 -40" fill="none" stroke="#f4a6cf" stroke-width="6" stroke-linecap="round"/>
    <line x1="104" y1="76" x2="112" y2="18" stroke="${O}" stroke-width="5"/>
    <path d="M112 2 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1z" fill="#ffe066" ${s}/>
    ${face(60, 66, 28)}
    <path d="M30 70 q-6 -44 30 -44 q36 0 30 44 q-8 -22 -30 -24 q-22 2 -30 24z" fill="#ffd36b" ${S}/>
    <path d="M40 28 l6 -20 8 12 6 -16 6 16 8 -12 6 20z" fill="#ffe066" ${s}/>
    <circle cx="60" cy="16" r="4" fill="#f4a6cf"/>`;
}

function emBody(): string {
  return `
    <path d="M32 92 h40 l14 108 h-68z" fill="#8a7f9a" ${S}/>
    <path d="M38 104 h28 l6 86 h-40z" fill="#fff" ${s}/>
    <path d="M32 96 q-16 20 -10 44 M72 96 q16 20 10 44" fill="none" stroke="${O}" stroke-width="12" stroke-linecap="round"/>
    <path d="M32 96 q-16 20 -10 44 M72 96 q16 20 10 44" fill="none" stroke="#8a7f9a" stroke-width="6" stroke-linecap="round"/>
    <circle cx="22" cy="142" r="6" fill="#f2c39b" ${s}/><circle cx="82" cy="142" r="6" fill="#f2c39b" ${s}/>
    ${face(52, 56, 28, "#f2c39b")}
    <path d="M24 56 q-2 -36 28 -36 q30 0 28 36 q-8 -20 -28 -20 q-20 0 -28 20z" fill="#b9b3b7" ${S}/>
    <circle cx="52" cy="18" r="13" fill="#b9b3b7" ${S}/>
    <circle cx="40" cy="56" r="9" fill="none" ${s}/><circle cx="64" cy="56" r="9" fill="none" ${s}/>
    <line x1="49" y1="56" x2="55" y2="56" ${s}/>
    <rect x="18" y="200" width="16" height="10" rx="3" fill="${O}"/><rect x="70" y="200" width="16" height="10" rx="3" fill="${O}"/>`;
}

/* ---------- the sprite catalogue ---------- */

const builders: Record<SpriteKey, () => SpriteDef> = {
  dorothy: () => wrap(1, 2, dorothyBody(false)),
  dorothyWinter: () => wrap(1, 2, dorothyBody(true)),
  dorothySwim: () => wrap(1.3, 1.1, `
    <ellipse cx="65" cy="88" rx="58" ry="16" fill="#8fd5ee" ${S}/>
    <path d="M10 88 q14 -8 26 0 q14 8 26 0 q14 -8 26 0 q14 8 26 0" fill="none" stroke="#fff" stroke-width="4"/>
    <path d="M40 88 q4 -26 25 -26 q21 0 25 26z" fill="#4f97cf" ${S}/>
    <circle cx="38" cy="58" r="13" fill="#ff7a59" ${S}/><circle cx="92" cy="58" r="13" fill="#ff7a59" ${S}/>
    <path d="M30 26 q-10 22 -2 34 M100 26 q10 22 2 34" fill="none" stroke="#7a4527" stroke-width="9" stroke-linecap="round"/>
    ${face(65, 34, 25)}
    <path d="M40 30 q3 -26 25 -26 q22 0 25 26 q-12 -12 -25 -10 q-14 -2 -25 10z" fill="#7a4527" ${S}/>`),
  toto: () => wrap(1, 0.75, totoBody()),
  totoSwim: () => wrap(1, 0.8, `
    <ellipse cx="50" cy="66" rx="44" ry="11" fill="#8fd5ee" ${S}/>
    <path d="M10 66 q10 -6 20 0 q10 6 20 0 q10 -6 20 0 q10 6 20 0" fill="none" stroke="#fff" stroke-width="4"/>
    <circle cx="50" cy="40" r="22" fill="#2c2426" ${S}/>
    <path d="M34 26 q-12 -8 -8 -22 q14 4 16 14z M66 26 q12 -8 8 -22 q-14 4 -16 14z" fill="#2c2426" ${s}/>
    <circle cx="42" cy="38" r="4" fill="#fff"/><circle cx="58" cy="38" r="4" fill="#fff"/>
    <circle cx="42.5" cy="38.5" r="2.2" fill="${O}"/><circle cx="58.5" cy="38.5" r="2.2" fill="${O}"/>
    <ellipse cx="50" cy="48" rx="6" ry="4" fill="#111"/>`),
  em: () => wrap(1.04, 2.12, emBody()),
  glinda: () => wrap(1.32, 2.42, glindaBody()),
  house: () => wrap(2.6, 2.3, `
    <rect x="178" y="30" width="26" height="70" fill="#9b5b45" ${S}/>
    <path d="M30 108 L130 30 L230 108z" fill="#b8473a" ${S}/>
    <path d="M60 96 L130 44 L200 96" fill="none" stroke="#8e2f27" stroke-width="5"/>
    <rect x="44" y="104" width="172" height="112" fill="#e7d2a6" ${S}/>
    ${[124, 140, 156, 172, 188, 204].map((y) => `<line x1="44" y1="${y}" x2="216" y2="${y}" stroke="#c9ad7c" stroke-width="3"/>`).join("")}
    <rect x="112" y="148" width="40" height="68" fill="#7b4a33" ${S}/>
    <circle cx="144" cy="184" r="3.5" fill="#ffd36b"/>
    <rect x="62" y="132" width="34" height="34" fill="#9ed7ef" ${S}/><path d="M79 132 v34 M62 149 h34" ${s}/>
    <rect x="168" y="132" width="34" height="34" fill="#9ed7ef" ${S}/><path d="M185 132 v34 M168 149 h34" ${s}/>
    <path d="M58 166 h42 M164 166 h42" stroke="${O}" stroke-width="6" stroke-linecap="round"/>
    <path d="M14 222 h232" stroke="${O}" stroke-width="5" stroke-linecap="round"/>
    ${[18, 38, 222, 242].map((x) => `<rect x="${x - 4}" y="186" width="8" height="36" fill="#f3e9d2" ${s}/>`).join("")}
    <path d="M14 198 h30 M216 198 h30" stroke="${O}" stroke-width="4"/>`),
  tornado: () => wrap(1.5, 3.3, `
    <path d="M6 20 Q75 -6 144 20 Q120 70 108 110 Q90 170 84 220 Q78 270 70 318 Q62 270 58 220 Q50 160 40 110 Q28 64 6 20z" fill="#9aa3a1" ${S}/>
    ${[30, 70, 115, 160, 205, 250, 290].map((y, i) => {
      const half = 66 - i * 9;
      return `<path d="M${75 - half} ${y} q${half} ${14 - i} ${half * 2} 0" fill="none" stroke="#6f7978" stroke-width="${6 - i * 0.6}" stroke-linecap="round"/>`;
    }).join("")}
    <path d="M20 26 q55 22 110 0" fill="none" stroke="#c9d0ce" stroke-width="6" stroke-linecap="round"/>
    <circle cx="40" cy="60" r="5" fill="#7a5a3a"/><rect x="104" y="90" width="9" height="6" fill="#b8473a" transform="rotate(20 108 93)"/>
    <path d="M30 130 l8 -4 4 8z" fill="#6a9a3a"/>`),
  birdPost: () => wrap(1, 1.7, `
    <rect x="42" y="90" width="16" height="80" fill="#9b6b45" ${S}/>
    <path d="M16 96 h68" stroke="${O}" stroke-width="10" stroke-linecap="round"/>
    <path d="M16 96 h68" stroke="#b98257" stroke-width="5" stroke-linecap="round"/>
    <path d="M26 78 q-14 10 -18 -2 q10 -2 22 -10z" fill="#2f6fb8" ${s}/>
    <ellipse cx="50" cy="62" rx="28" ry="24" fill="#4f9be0" ${S}/>
    <ellipse cx="54" cy="70" rx="16" ry="14" fill="#ffc9a8"/>
    <path d="M36 56 q12 16 28 4" fill="#2f6fb8" ${s}/>
    <circle cx="62" cy="48" r="5" fill="#fff" ${s}/><circle cx="63" cy="48" r="2.4" fill="${O}"/>
    <path d="M76 52 l16 4 -16 6z" fill="#ffb33b" ${s}/>
    <path d="M44 86 l-4 10 M58 86 l2 10" ${s}/>`),
  flower: () => wrap(0.9, 1.5, `
    <path d="M45 148 q-4 -50 0 -90" fill="none" stroke="${O}" stroke-width="9" stroke-linecap="round"/>
    <path d="M45 148 q-4 -50 0 -90" fill="none" stroke="#5aa043" stroke-width="5" stroke-linecap="round"/>
    <path d="M44 118 q-26 -4 -30 -24 q24 0 30 20z M46 104 q26 -6 30 -26 q-24 2 -30 22z" fill="#6cbf4e" ${s}/>
    ${Array.from({ length: 8 }, (_, i) => `<ellipse cx="45" cy="22" rx="11" ry="20" fill="#ffd93d" ${s} transform="rotate(${i * 45} 45 42)"/>`).join("")}
    <circle cx="45" cy="42" r="13" fill="#c9792a" ${S}/>
    <circle cx="41" cy="38" r="3" fill="#ffd93d"/>`),
  flowers: () => wrap(2.2, 1.2, (() => {
    const colors = ["#ff6fa3", "#ffd93d", "#ff8c42", "#b47cff", "#ff5d73", "#ffd93d", "#ff6fa3"];
    return `<path d="M6 116 q30 -40 60 -10 q30 -40 60 -6 q30 -36 60 -4 q20 -20 30 6z" fill="#5aa043" ${S}/>` +
      colors.map((color, i) => {
        const x = 20 + i * 30;
        const y = 34 + (i % 2) * 22;
        return `<path d="M${x} 116 V${y + 8}" stroke="${O}" stroke-width="6"/><path d="M${x} 116 V${y + 8}" stroke="#5aa043" stroke-width="3"/>
          ${[0, 72, 144, 216, 288].map((r) => `<circle cx="${x}" cy="${y - 9}" r="8" fill="${color}" ${s} transform="rotate(${r} ${x} ${y})"/>`).join("")}
          <circle cx="${x}" cy="${y}" r="6" fill="#fff4b8" ${s}/>`;
      }).join("");
  })()),
  door: () => wrap(1.7, 2.5, `
    <path d="M6 246 V90 Q6 6 85 6 Q164 6 164 90 V246z" fill="#4f8f3f" ${S}/>
    ${Array.from({ length: 14 }, (_, i) => `<circle cx="${20 + (i % 7) * 22}" cy="${30 + Math.floor(i / 7) * 190 + (i % 2) * 8}" r="14" fill="#5fa64b" opacity=".9"/>`).join("")}
    <path d="M38 240 V104 Q38 46 85 46 Q132 46 132 104 V240z" fill="#8a5a3c" ${S}/>
    <path d="M60 240 V108 M85 240 V60 M110 240 V108" stroke="#6d4329" stroke-width="5"/>
    <path d="M85 80 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2z" fill="#ffd93d" ${s}/>
    <circle cx="116" cy="170" r="7" fill="#ffd93d" ${s}/>
    <path d="M38 150 h94" stroke="${O}" stroke-width="4" opacity=".4"/>`),
  mapTorn: () => wrap(2.6, 1.9, `
    <path d="M10 14 L120 8 L108 50 L126 92 L104 132 L120 178 L14 182z" fill="#f0dca5" ${S}/>
    <path d="M144 10 L250 16 L246 184 L138 176 L124 136 L148 96 L128 54z" fill="#f0dca5" ${S} transform="rotate(6 190 96)"/>
    <path d="M30 140 q30 -40 60 -20 q20 14 6 -40" fill="none" stroke="#b8473a" stroke-width="4" stroke-dasharray="8 7"/>
    <path d="M160 60 q40 10 70 60" fill="none" stroke="#b8473a" stroke-width="4" stroke-dasharray="8 7" transform="rotate(6 190 96)"/>
    <circle cx="40" cy="40" r="14" fill="#9ed7ef" ${s}/><path d="M60 160 l10 -16 10 16z" fill="#6cbf4e" ${s}/>
    <path d="M210 150 l12 -24 12 24z M196 150 l10 -18 10 18z" fill="#4cb67b" ${s} transform="rotate(6 190 96)"/>
    <text x="64" y="40" font-family="Georgia" font-size="16" fill="${O}">Kansas</text>`),
  mapGlinda: () => wrap(2.6, 1.9, `
    <path d="M10 14 L250 10 L246 184 L14 182z" fill="#f0dca5" ${S}/>
    <path d="M120 10 L108 50 L126 92 L104 132 L120 182" fill="none" stroke="#c9ad7c" stroke-width="4"/>
    <rect x="100" y="64" width="40" height="18" fill="#fff8d6" opacity=".9" transform="rotate(-8 120 73)"/>
    <rect x="96" y="120" width="40" height="18" fill="#fff8d6" opacity=".9" transform="rotate(10 116 129)"/>
    <circle cx="130" cy="94" r="62" fill="#fff4fb" opacity=".7"/>
    ${face(130, 100, 34)}
    <path d="M94 106 q-8 -52 36 -52 q44 0 36 52 q-10 -26 -36 -28 q-26 2 -36 28z" fill="#ffd36b" ${S}/>
    <path d="M106 56 l7 -24 10 14 7 -18 7 18 10 -14 7 24z" fill="#ffe066" ${s}/>
    <path d="M30 150 q30 -40 60 -20" fill="none" stroke="#b8473a" stroke-width="4" stroke-dasharray="8 7"/>
    <path d="M200 60 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1z" fill="#ffe066" ${s}/>
    <text x="22" y="40" font-family="Georgia" font-size="18" font-style="italic" fill="${O}">Who is she?</text>`),
  city: () => wrap(2.6, 2.5, `
    <path d="M10 240 h240" stroke="${O}" stroke-width="5"/>
    ${[[30, 150, 34], [70, 90, 40], [118, 30, 48], [170, 80, 40], [212, 140, 34]].map(([x, top, width]) => `
      <rect x="${x}" y="${top + 40}" width="${width}" height="${240 - top - 40}" fill="#4cb67b" ${S}/>
      <path d="M${x - 4} ${top + 42} L${x + width / 2} ${top} L${x + width + 4} ${top + 42}z" fill="#2f9a62" ${S}/>
      <rect x="${x + width / 2 - 6}" y="${top + 60}" width="12" height="18" rx="6" fill="#d9ffe6" ${s}/>
      <line x1="${x + width / 2}" y1="${top}" x2="${x + width / 2}" y2="${top - 16}" ${s}/>
      <circle cx="${x + width / 2}" cy="${top - 18}" r="4" fill="#ffe066" ${s}/>`).join("")}
    <path d="M118 240 v-36 q24 -22 48 0 v36z" fill="#2f9a62" ${S}/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${30 + i * 25} ${120 + (i % 3) * 30} l3 6 6 0 -5 4 2 6 -6 -4 -6 4 2 -6 -5 -4 6 0z" fill="#e8fff1"/>`).join("")}`),
  snowman: () => wrap(1.3, 1.95, `
    <circle cx="65" cy="140" r="50" fill="#fbfdff" ${S}/>
    <circle cx="65" cy="70" r="36" fill="#fbfdff" ${S}/>
    <rect x="40" y="10" width="50" height="34" fill="#2c2426" ${S}/><rect x="30" y="40" width="70" height="10" rx="4" fill="#2c2426" ${S}/>
    <rect x="40" y="30" width="50" height="8" fill="#d8233b"/>
    <circle cx="54" cy="64" r="4.5" fill="${O}"/><circle cx="76" cy="64" r="4.5" fill="${O}"/>
    <path d="M64 74 l26 6 -26 4z" fill="#ff8c42" ${s}/>
    <path d="M50 88 q15 10 30 0" fill="none" ${s}/>
    <path d="M30 98 q35 18 70 0 v14 q-35 14 -70 0z" fill="#d8233b" ${s}/><rect x="82" y="104" width="14" height="36" rx="5" fill="#d8233b" ${s}/>
    <circle cx="65" cy="130" r="5" fill="${O}"/><circle cx="65" cy="152" r="5" fill="${O}"/>
    <path d="M18 120 l-16 -26 M8 104 l-8 2 M112 120 l16 -26 M122 104 l8 2" stroke="#7a4527" stroke-width="5" stroke-linecap="round"/>`),
  cakeTable: () => wrap(1.5, 1.45, `
    <path d="M14 82 h122 v12 h-122z" fill="#b98257" ${S}/>
    <path d="M28 94 v48 M122 94 v48" stroke="${O}" stroke-width="9" stroke-linecap="round"/>
    <path d="M28 94 v48 M122 94 v48" stroke="#b98257" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="75" cy="64" rx="48" ry="22" fill="#d79a5a" ${S}/>
    <ellipse cx="75" cy="58" rx="44" ry="18" fill="#ff8fc0" ${s}/>
    <ellipse cx="75" cy="58" rx="13" ry="6" fill="#d79a5a" ${s}/>
    ${["#ffd93d", "#4f97cf", "#fff", "#6cbf4e", "#ff5d73", "#ffd93d", "#4f97cf"].map((c, i) => `<rect x="${40 + i * 11}" y="${48 + (i % 3) * 7}" width="7" height="3" rx="1.5" fill="${c}" transform="rotate(${i * 37} ${43 + i * 11} ${50 + (i % 3) * 7})"/>`).join("")}
    <rect x="70" y="18" width="10" height="30" fill="#fff" ${s}/>
    <path d="M75 4 q8 8 0 14 q-8 -6 0 -14z" fill="#ffb33b" ${s}/>`),
  doughnut: () => wrap(0.8, 0.7, `
    <ellipse cx="40" cy="40" rx="34" ry="26" fill="#d79a5a" ${S}/>
    <path d="M10 36 q2 -22 30 -24 q28 2 30 24 q-6 10 -14 4 q-8 8 -16 2 q-8 8 -16 0 q-8 6 -14 -6z" fill="#ff8fc0" ${s}/>
    <ellipse cx="40" cy="36" rx="10" ry="6" fill="#d79a5a" ${s}/>
    <rect x="22" y="24" width="7" height="3" rx="1.5" fill="#ffd93d"/><rect x="52" y="22" width="7" height="3" rx="1.5" fill="#4f97cf" transform="rotate(30 55 23)"/>
    <rect x="30" y="46" width="7" height="3" rx="1.5" fill="#fff"/><rect x="50" y="44" width="7" height="3" rx="1.5" fill="#6cbf4e"/>`),
  glue: () => wrap(0.7, 1.05, `
    <rect x="14" y="36" width="42" height="62" rx="8" fill="#fff" ${S}/>
    <rect x="14" y="56" width="42" height="24" fill="#ffd93d" ${s}/>
    <text x="35" y="73" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="13" fill="${O}">GLUE</text>
    <path d="M24 36 l6 -18 h10 l6 18z" fill="#ff8c42" ${s}/>
    <rect x="31" y="4" width="8" height="14" rx="3" fill="#ff8c42" ${s}/>`),
  lake: () => wrap(5, 2.8, `
    <path d="M30 140 Q20 40 160 30 Q300 6 420 40 Q500 70 480 160 Q470 250 300 266 Q120 280 50 220 Q24 190 30 140z" fill="#3fa3d1" ${S}/>
    <path d="M60 140 Q60 70 170 60 Q300 40 400 70 Q450 100 440 160 Q420 230 290 238 Q140 246 80 200z" fill="#5cc0e8"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${100 + (i % 4) * 80} ${90 + Math.floor(i / 4) * 70} q16 -8 32 0" fill="none" stroke="#e6f8ff" stroke-width="5" stroke-linecap="round"/>`).join("")}
    ${[[40, 120], [460, 110], [250, 262]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="12" fill="#8a8f8c" ${s}/>`).join("")}`),
  adventureMap: () => wrap(3.6, 2.4, `
    <path d="M10 20 L120 6 L240 22 L350 8 L350 226 L240 234 L120 222 L10 236z" fill="#f0dca5" ${S}/>
    <path d="M120 6 V222 M240 22 V234" stroke="#c9ad7c" stroke-width="4"/>
    <path d="M50 190 C 90 130, 120 170, 170 120 S 260 70, 300 60" fill="none" stroke="#b8473a" stroke-width="6" stroke-dasharray="12 10" stroke-linecap="round"/>
    <path d="M40 200 l14 -18 14 18z" fill="#b8473a" ${s}/><rect x="44" y="200" width="20" height="14" fill="#e7d2a6" ${s}/>
    <circle cx="170" cy="120" r="14" fill="#ffd93d" ${s}/>
    <path d="M286 64 l8 -26 8 14 8 -20 8 20 8 -14 8 26z" fill="#4cb67b" ${s}/>
    <path d="M300 30 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1z" fill="#ffe066" ${s}/>
    <text x="30" y="46" font-family="Georgia" font-size="22" font-style="italic" fill="${O}">My Adventure</text>`),
  tree: () => wrap(1.4, 2.3, `
    <path d="M60 228 V140 q-2 -10 -14 -24 M80 228 V140 q2 -10 16 -26" fill="none" stroke="${O}" stroke-width="5"/>
    <path d="M56 228 V130 h28 V228z" fill="#8a5a3c" ${S}/>
    <circle cx="70" cy="70" r="52" fill="#4f9a3f" ${S}/>
    <circle cx="34" cy="100" r="30" fill="#5aa94a" ${S}/><circle cx="106" cy="100" r="30" fill="#5aa94a" ${S}/>
    <circle cx="56" cy="56" r="10" fill="#7cc864" opacity=".8"/><circle cx="92" cy="80" r="6" fill="#d8233b"/><circle cx="40" cy="96" r="6" fill="#d8233b"/>`),
  bunting: () => wrap(3.4, 3.4, `
    <rect x="12" y="20" width="12" height="316" fill="#b98257" ${S}/><rect x="316" y="20" width="12" height="316" fill="#b98257" ${S}/>
    <circle cx="18" cy="18" r="9" fill="#ffd93d" ${s}/><circle cx="322" cy="18" r="9" fill="#ffd93d" ${s}/>
    <rect x="44" y="34" width="252" height="102" rx="20" fill="#fff7e0" ${S}/>
    <text x="170" y="78" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="38" fill="#ff5d73" stroke="${O}" stroke-width="6" paint-order="stroke">Happy</text>
    <text x="170" y="122" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="38" fill="#ffd93d" stroke="${O}" stroke-width="6" paint-order="stroke">Birthday!</text>
    <path d="M18 150 Q170 220 322 150" fill="none" ${s}/>
    ${Array.from({ length: 9 }, (_, i) => {
      const t = (i + 0.5) / 9;
      const x = 18 + t * 304;
      const y = 150 + Math.sin(t * Math.PI) * 35;
      const color = ["#ff5d73", "#ffd93d", "#4f97cf", "#6cbf4e", "#b47cff"][i % 5];
      return `<path d="M${x - 14} ${y} L${x + 14} ${y} L${x} ${y + 30}z" fill="${color}" ${s}/>`;
    }).join("")}`)
};

/** Vocabulary spoken when a child taps a cut-out. */
export const SPRITE_WORDS: Record<SpriteKey, { en: string; ko: string }> = {
  house: { en: "house", ko: "집" },
  dorothy: { en: "Dorothy", ko: "도로시" },
  dorothyWinter: { en: "Dorothy", ko: "도로시" },
  dorothySwim: { en: "swim", ko: "수영하다" },
  toto: { en: "dog", ko: "강아지 토토" },
  totoSwim: { en: "Toto", ko: "토토" },
  em: { en: "Aunt Em", ko: "엠 아주머니" },
  birdPost: { en: "bird", ko: "새" },
  flower: { en: "yellow flower", ko: "노란 꽃" },
  flowers: { en: "flowers", ko: "꽃들" },
  door: { en: "door", ko: "문" },
  mapTorn: { en: "map", ko: "지도" },
  mapGlinda: { en: "Glinda", ko: "글린다" },
  glinda: { en: "Glinda", ko: "글린다" },
  city: { en: "Emerald City", ko: "에메랄드 시티" },
  tornado: { en: "windy", ko: "바람이 불어요" },
  snowman: { en: "snowman", ko: "눈사람" },
  cakeTable: { en: "Happy Birthday", ko: "생일 축하해" },
  doughnut: { en: "doughnut", ko: "도넛" },
  lake: { en: "blue lake", ko: "파란 호수" },
  adventureMap: { en: "map", ko: "지도" },
  tree: { en: "tree", ko: "나무" },
  bunting: { en: "Happy Birthday", ko: "생일 축하해" },
  glue: { en: "glue", ko: "풀" }
};

/** SVG data URL, used for DOM portraits. */
export function spriteDataUrl(key: SpriteKey): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sprite(key).svg)}`;
}

const cache = new Map<SpriteKey, SpriteDef>();
export function sprite(key: SpriteKey): SpriteDef {
  let def = cache.get(key);
  if (!def) {
    def = builders[key]();
    cache.set(key, def);
  }
  return def;
}

/* ---------- weather-dependent backdrop layers ---------- */

interface Palette { skyTop: string; skyBottom: string; cloud: string; hill: string; hillDark: string; ground: string }

export const PALETTES: Record<Weather | "storm", Palette> = {
  sunny: { skyTop: "#5fb8e8", skyBottom: "#c8ecf7", cloud: "#ffffff", hill: "#7cc35c", hillDark: "#5aa043", ground: "#8fcf68" },
  windy: { skyTop: "#6f8f86", skyBottom: "#c9d7a8", cloud: "#e5e9df", hill: "#a6b85a", hillDark: "#86993f", ground: "#b8c56a" },
  storm: { skyTop: "#3f5650", skyBottom: "#93a487", cloud: "#b9c2b7", hill: "#8a9a4a", hillDark: "#6f7f36", ground: "#9fab5a" },
  raining: { skyTop: "#5d6f80", skyBottom: "#a8b8c4", cloud: "#cdd6dd", hill: "#5e9a5a", hillDark: "#477d45", ground: "#6fa866" },
  snowing: { skyTop: "#6f93b8", skyBottom: "#e3eef6", cloud: "#ffffff", hill: "#eef5fa", hillDark: "#cfe0ec", ground: "#f4f8fb" },
  hot: { skyTop: "#f39a4b", skyBottom: "#ffe2a1", cloud: "#fff3d6", hill: "#d9b860", hillDark: "#c09a44", ground: "#e6c873" }
};

export function skySprite(weather: Weather | "storm"): SpriteDef {
  const p = PALETTES[weather];
  const sun = weather === "sunny" || weather === "hot";
  const darkClouds = weather === "raining" || weather === "storm" || weather === "windy";
  const cloud = (x: number, y: number, k: number, fill: string) => `
    <g transform="translate(${x} ${y}) scale(${k})" fill="${fill}" ${S}>
      <path d="M0 40 q0 -26 28 -26 q8 -22 36 -18 q20 -14 44 4 q30 -4 34 24 q20 4 18 16z"/>
    </g>`;
  return wrap(10, 7.2, `
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.skyTop}"/><stop offset="1" stop-color="${p.skyBottom}"/></linearGradient></defs>
    <path d="M6 716 V130 Q6 6 130 6 H870 Q994 6 994 130 V716z" fill="url(#sky)" ${S}/>
    ${sun ? `<circle cx="790" cy="130" r="${weather === "hot" ? 82 : 66}" fill="${weather === "hot" ? "#ffcf3d" : "#ffe36b"}" ${S}/>
      ${Array.from({ length: 12 }, (_, i) => `<line x1="790" y1="${weather === "hot" ? 28 : 44}" x2="790" y2="${weather === "hot" ? 4 : 20}" stroke="${O}" stroke-width="5" stroke-linecap="round" transform="rotate(${i * 30} 790 130)"/>`).join("")}
      <circle cx="770" cy="120" r="6" fill="${O}"/><circle cx="810" cy="120" r="6" fill="${O}"/><path d="M770 146 q20 16 40 0" fill="none" ${s}/>` : ""}
    ${cloud(90, 80, 1.3, p.cloud)}${cloud(380, 50, darkClouds ? 1.8 : 1.1, darkClouds ? p.cloud : p.cloud)}
    ${darkClouds ? cloud(560, 110, 1.5, p.cloud) + cloud(200, 150, 1.2, p.cloud) : cloud(560, 160, 0.8, p.cloud)}
    ${weather === "snowing" ? Array.from({ length: 26 }, (_, i) => `<circle cx="${40 + (i * 137) % 920}" cy="${60 + (i * 71) % 560}" r="${4 + (i % 3) * 2}" fill="#fff" opacity=".85"/>`).join("") : ""}
    ${weather === "raining" ? Array.from({ length: 30 }, (_, i) => `<line x1="${40 + (i * 131) % 820}" y1="${200 + (i * 53) % 460}" x2="${30 + (i * 131) % 820}" y2="${226 + (i * 53) % 460}" stroke="#e8f2f8" stroke-width="3" stroke-linecap="round" opacity=".6"/>`).join("") : ""}`);
}

export function hillsSprite(weather: Weather | "storm"): SpriteDef {
  const p = PALETTES[weather];
  return wrap(10.4, 1.8, `
    <path d="M4 176 V110 Q130 20 270 90 Q420 -6 570 80 Q730 10 880 86 Q980 50 1036 90 V176z" fill="${p.hillDark}" ${S}/>
    <path d="M4 176 V140 Q180 70 360 130 Q550 60 750 124 Q900 80 1036 130 V176z" fill="${p.hill}" ${S}/>
    ${weather === "snowing" ? "" : Array.from({ length: 10 }, (_, i) => `<path d="M${50 + i * 100} ${150 - (i % 3) * 8} q6 -14 12 0" fill="none" stroke="${p.hillDark}" stroke-width="4" stroke-linecap="round"/>`).join("")}`);
}

export function groundSprite(weather: Weather | "storm"): SpriteDef {
  const p = PALETTES[weather];
  return wrap(10, 6.6, `
    <path d="M20 40 Q220 0 500 14 Q800 0 980 44 Q996 300 960 600 Q700 656 500 640 Q240 656 40 600 Q4 300 20 40z" fill="${p.ground}" ${S}/>
    ${weather === "snowing" ? "" : Array.from({ length: 22 }, (_, i) => `<path d="M${80 + (i * 97) % 840} ${80 + (i * 61) % 500} l6 -16 l6 16 M${88 + (i * 97) % 840} ${80 + (i * 61) % 500} l8 -12" fill="none" stroke="${p.hillDark}" stroke-width="4" stroke-linecap="round"/>`).join("")}
    ${weather === "raining" ? [[220, 420], [640, 160], [780, 500]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="60" ry="18" fill="#8fb7c9" opacity=".75"/>`).join("") : ""}`);
}
