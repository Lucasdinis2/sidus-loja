import type { Cam } from "@/content/film";

/**
 * Matemática de enquadramento compartilhada entre o shader do filme e os
 * hotspots em DOM — garante que os pontos acompanhem a câmera exatamente.
 */

export type View = { cx: number; cy: number; sx: number; sy: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function lerpCam(a: Cam, b: Cam, t: number): Cam {
  return { z: a.z + (b.z - a.z) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Janela visível da foto (em UV da foto) para um quadro com `frameAspect`. */
export function computeView(frameAspect: number, imageAspect: number, cam: Cam): View {
  let sx = 1;
  let sy = 1;
  if (frameAspect > imageAspect) sy = imageAspect / frameAspect;
  else sx = frameAspect / imageAspect;
  sx /= cam.z;
  sy /= cam.z;
  const cx = sx <= 1 ? clamp(cam.x, sx / 2, 1 - sx / 2) : cam.x;
  const cy = sy <= 1 ? clamp(cam.y, sy / 2, 1 - sy / 2) : cam.y;
  return { cx, cy, sx, sy };
}

/** Ponto da foto (0–1) → posição no quadro (0–1). */
export function imageToFrame(view: View, x: number, y: number) {
  return { x: (x - view.cx) / view.sx + 0.5, y: (y - view.cy) / view.sy + 0.5 };
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export { clamp };
