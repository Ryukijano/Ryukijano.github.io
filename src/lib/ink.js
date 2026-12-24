/** Cropping a print, shared by the still and the canvas drawn over it. */

/** The same crop as object-fit: cover, with the print's own vertical focus. */
export function crop({ w, h, focus }, width, height) {
  const scale = Math.max(width / w, height / h);
  const sx = width / (w * scale);
  const sy = height / (h * scale);
  return [sx, sy, (1 - sx) / 2, (1 - sy) * focusShare(focus, sy)];
}

/** Where the crop window starts, as the share object-position expects. */
export function focusShare(focus, visible) {
  if (visible >= 1) return 0.5;
  return Math.min(1, Math.max(0, (focus - visible / 2) / (1 - visible)));
}
