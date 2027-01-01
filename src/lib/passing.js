/** Pixels a finger goes sideways before it means the slider and not the page. */
const SLACK = 6;

/**
 * A slider jumps to wherever a finger comes down on it, also one that is only on its
 * way up the page. In `box`, nobody hears of it until the finger has lifted or gone
 * sideways, and if the page took the swipe the slider goes back to where it was.
 */
export function passing(box) {
  let held = null;
  const hear = () => {
    const { slider } = held;
    held = null;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const on = {
    pointerdown({ target, pointerType, clientX: x, clientY: y }) {
      held = pointerType === 'touch' && target.type === 'range' ? { slider: target, value: target.value, x, y } : null;
    },
    pointermove({ clientX, clientY }) {
      const across = held && Math.abs(clientX - held.x);
      if (across >= SLACK && across > Math.abs(clientY - held.y)) hear();
    },
    pointerup: () => held && hear(),
    pointercancel() {
      if (held) held.slider.value = held.value;
      held = null;
    },
    input: (event) => held?.slider === event.target && event.stopPropagation(),
  };
  for (const [name, heard] of Object.entries(on)) box.addEventListener(name, heard, true);
  return () => {
    for (const [name, heard] of Object.entries(on)) box.removeEventListener(name, heard, true);
  };
}
