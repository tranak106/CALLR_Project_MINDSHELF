"use client";

import * as THREE from "three";
import type { BookshelfItem } from "@/components/Bookshelf";
import { stampLevel, themeStamp } from "@/lib/journal";

/** Deterministic PRNG for repeatable wood grain & subtle noise. */
function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Generates a procedural oak wood albedo map and matching grayscale bumpMap.
 * `vertical = false` -> horizontal grain for shelf boards / side panels (#4a3a30).
 * `vertical = true`  -> vertical grain for recessed back panel (#2c231e).
 */
export function createOakTexture(
  baseHex: string,
  vertical = false,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  const [br, bg, bb] = hexToRgb(baseHex);
  const rand = mulberry32(vertical ? 9137 : 4219);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Subtle plank bands
  const planks = vertical ? 6 : 4;
  const bandSize = size / planks;
  for (let p = 0; p < planks; p++) {
    const shade = (rand() - 0.5) * 14;
    const r = Math.max(0, Math.min(255, Math.round(br + shade)));
    const g = Math.max(0, Math.min(255, Math.round(bg + shade * 0.9)));
    const b = Math.max(0, Math.min(255, Math.round(bb + shade * 0.8)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    if (vertical) ctx.fillRect(p * bandSize, 0, bandSize, size);
    else ctx.fillRect(0, p * bandSize, size, bandSize);

    // Soft plank seam
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    bCtx.fillStyle = "#484848";
    if (vertical) {
      ctx.fillRect(p * bandSize, 0, 1.5, size);
      bCtx.fillRect(p * bandSize, 0, 2, size);
    } else {
      ctx.fillRect(0, p * bandSize, size, 1.5);
      bCtx.fillRect(0, p * bandSize, size, 2);
    }
  }

  // Flowing oak grain fibers
  for (let i = 0; i < 240; i++) {
    const pos = rand() * size;
    const dark = rand() > 0.38;
    const alpha = 0.04 + rand() * 0.09;
    const width = 0.8 + rand() * 2.4;
    const waveAmp = 2 + rand() * 7;
    const waveFreq = 0.008 + rand() * 0.016;
    const phase = rand() * Math.PI * 2;

    const lightStroke = vertical ? "rgba(225,190,155," : "rgba(210,175,140,";
    ctx.strokeStyle = dark ? `rgba(12,7,4,${alpha})` : `${lightStroke}${alpha * 0.65})`;
    ctx.lineWidth = width;
    bCtx.strokeStyle = dark ? `rgba(55,55,55,${alpha * 2.4})` : `rgba(195,195,195,${alpha * 1.8})`;
    bCtx.lineWidth = width;

    ctx.beginPath();
    bCtx.beginPath();
    for (let s = 0; s <= size; s += 16) {
      const offset = Math.sin(s * waveFreq + phase) * waveAmp;
      const x = vertical ? pos + offset : s;
      const y = vertical ? s : pos + offset;
      if (s === 0) {
        ctx.moveTo(x, y);
        bCtx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
    }
    ctx.stroke();
    bCtx.stroke();
  }

  // Fine oak pores
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 14;
    ctx.fillStyle = "rgba(10,6,3,0.12)";
    bCtx.fillStyle = "rgba(40,40,40,0.35)";
    if (vertical) {
      ctx.fillRect(x, y, 1, len);
      bCtx.fillRect(x, y, 1.2, len);
    } else {
      ctx.fillRect(x, y, len, 1);
      bCtx.fillRect(x, y, len, 1.2);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/**
 * Generates a soft alpha gradient texture for fake-AO shadow planes inside cubbies.
 */
export function createAoGradientTexture(
  direction: "top-down" | "bottom-up" | "left-right" | "right-left",
  maxAlpha = 0.58,
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;

  const grad =
    direction === "top-down"
      ? ctx.createLinearGradient(0, 0, 0, 64)
      : direction === "bottom-up"
        ? ctx.createLinearGradient(0, 64, 0, 0)
        : direction === "left-right"
          ? ctx.createLinearGradient(0, 0, 64, 0)
          : ctx.createLinearGradient(64, 0, 0, 0);

  grad.addColorStop(0, `rgba(6, 4, 2, ${maxAlpha})`);
  grad.addColorStop(0.45, `rgba(6, 4, 2, ${maxAlpha * 0.35})`);
  grad.addColorStop(1, "rgba(6, 4, 2, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/** Generates a warm cream paper-edge texture (#efe6d0) for 3D book page blocks. */
export function createPageBlockTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#efe6d0";
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(120,104,82,0.18)" : "rgba(255,252,245,0.22)";
    ctx.fillRect(0, y, 128, 1.4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const stampImages = new Map<string, HTMLImageElement>();

/**
 * Sticks the learner's journal stamp onto a cover texture, like a paper sticker.
 * The picture may still be loading, so the texture is flagged again when it lands.
 */
function stickStamp(
  tex: THREE.CanvasTexture,
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  src: string,
) {
  let img = stampImages.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    stampImages.set(src, img);
  }
  const stamp = img;
  const paint = () => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#fbf8f2";
    ctx.beginPath();
    ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.drawImage(stamp, -size / 2, -size / 2, size, size);
    ctx.restore();
    tex.needsUpdate = true;
  };
  if (stamp.complete && stamp.naturalWidth) paint();
  else stamp.addEventListener("load", paint, { once: true });
}

/** Generates a crisp editorial book spine CanvasTexture (supports upright & locked books). */
export function createBookSpineTexture(book: BookshelfItem): THREE.CanvasTexture {
  const w = 180;
  const h = 640;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  // Spine base color + gentle cylindrical shading
  ctx.fillStyle = book.cover.color;
  ctx.fillRect(0, 0, w, h);

  const cyl = ctx.createLinearGradient(0, 0, w, 0);
  cyl.addColorStop(0, "rgba(255,255,255,0.16)");
  cyl.addColorStop(0.14, "rgba(255,255,255,0.03)");
  cyl.addColorStop(0.5, "rgba(0,0,0,0)");
  cyl.addColorStop(0.86, "rgba(0,0,0,0.16)");
  cyl.addColorStop(1, "rgba(0,0,0,0.34)");
  ctx.fillStyle = cyl;
  ctx.fillRect(0, 0, w, h);

  // Subtle cloth/paper grain
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);

  const ink = book.cover.ink;
  const isLocked = Boolean(book.locked);

  // Top motif
  if (isLocked) {
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(32, 42);
    ctx.lineTo(w - 32, 42);
    ctx.moveTo(52, 60);
    ctx.lineTo(w - 52, 60);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    const accent = book.code.startsWith("EDU")
      ? "#e86a42"
      : book.code.startsWith("ENV")
        ? "#6fb3b8"
        : book.code.startsWith("SCI")
          ? "#e8b954"
          : book.code.startsWith("MAT")
            ? "#e8c37a"
            : book.code.startsWith("HIS")
              ? "#d9825b"
              : "#d6a46c";

    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(24, 30, w - 48, 4);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = accent;
    if (book.cover.ornament === "rule") {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(w / 2, 82, 34, Math.PI, 0);
      ctx.stroke();
    } else if (book.cover.ornament === "dot") {
      ctx.beginPath();
      ctx.arc(w / 2, 68, 18, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(w / 2, 68, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = ink;
    ctx.fillRect(24, 102, w - 48, 3);
    ctx.globalAlpha = 1;
  }

  // Vertical title rotated 90deg clockwise
  ctx.save();
  ctx.translate(w / 2, h / 2 - 12);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const titleText = isLocked ? "TO BE UPDATED" : book.shortTitle;
  if (isLocked) {
    ctx.font = '500 22px "IBM Plex Mono", ui-monospace, monospace';
  } else if (book.cover.font === "serif") {
    ctx.font = '400 32px "Instrument Serif", Georgia, serif';
  } else if (book.cover.font === "mono") {
    ctx.font = '500 24px "IBM Plex Mono", ui-monospace, monospace';
  } else {
    ctx.font = '600 26px "Inter", system-ui, sans-serif';
  }

  // Fit inside max spine text span (~360px)
  let display = titleText;
  while (display.length > 8 && ctx.measureText(display).width > 320) {
    display = display.slice(0, -2).trimEnd() + "…";
  }
  ctx.fillText(display, 0, 0);
  ctx.restore();

  // Bottom code + lock / check glyph
  const earned = themeStamp(book.theme, isLocked ? 0 : stampLevel(book.quizScore));

  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.88;
  ctx.textAlign = "center";
  ctx.font = '500 20px "IBM Plex Mono", ui-monospace, monospace';
  if (isLocked) {
    // Crisp padlock icon
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(w / 2 - 14, h - 82, 28, 22);
    ctx.beginPath();
    ctx.arc(w / 2, h - 82, 9, Math.PI, 0);
    ctx.stroke();
  } else if (!earned && book.status === "done") {
    ctx.font = '600 24px "Inter", sans-serif';
    ctx.fillText("✓", w / 2, h - 72);
    ctx.font = '500 20px "IBM Plex Mono", ui-monospace, monospace';
  }
  ctx.fillText(book.code, w / 2, earned ? h - 16 : h - 34);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (earned) stickStamp(tex, ctx, w / 2, h - 100, 128, earned.src);
  return tex;
}

/** Generates an editorial front-cover CanvasTexture revealed when a book is selected & rotated. */
export function createBookCoverTexture(book: BookshelfItem): THREE.CanvasTexture {
  const w = 360;
  const h = 520;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = book.cover.color;
  ctx.fillRect(0, 0, w, h);

  // Subtle vignette
  const v = ctx.createLinearGradient(0, 0, w, h);
  v.addColorStop(0, "rgba(255,255,255,0.08)");
  v.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);

  // Framed editorial border
  ctx.strokeStyle = book.cover.ink;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.globalAlpha = 1;

  // Code label at top
  ctx.fillStyle = book.cover.ink;
  ctx.globalAlpha = 0.78;
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.fillText(book.code, 42, 64);

  // Wrapped title
  ctx.globalAlpha = 1;
  ctx.fillStyle = book.cover.ink;
  ctx.font = book.locked
    ? '500 28px "IBM Plex Mono", monospace'
    : '400 42px "Instrument Serif", Georgia, serif';

  const words = (book.locked ? "TO BE UPDATED" : book.shortTitle).split(" ");
  let line = "";
  let y = 148;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w - 84 && line) {
      ctx.fillText(line, 42, y);
      line = word;
      y += 48;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 42, y);

  // Publisher footer
  ctx.globalAlpha = 0.65;
  ctx.font = '400 15px "Inter", sans-serif';
  ctx.fillText("MindShelf · English Across Subjects", 42, h - 46);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // Stamp in the top-right corner of the front cover
  const earned = themeStamp(book.theme, book.locked ? 0 : stampLevel(book.quizScore));
  if (earned) stickStamp(tex, ctx, w - 70, 76, 92, earned.src);
  return tex;
}
