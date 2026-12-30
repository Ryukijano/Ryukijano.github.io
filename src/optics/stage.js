/**
 * What every optic stands on: one canvas, one WebGL2 context, one clock.
 *
 * An optic is a module that exports `create(gl)` and gets back an object:
 *
 *   step(dt)       move on by `dt` seconds, never more than a twentieth
 *   draw(view)     paint; `view` is { width, height, crop, ratio }
 *   set(value)     the reader has moved the rule
 *   settle()       stand at the moment the still shows, at the present value
 *   point(x, y, down)   the pointer, in the still's own frame, 0 to 1 from the top left
 *   leave()        the pointer has gone
 *   reading()      { text, value }: what is measured now, and where the rule should stand
 *   ready          a promise, where there are pictures to fetch or much to work out first
 *
 * It may leave out all but `step`, `draw` and `settle`. It must be exact about time:
 * the same steps give the same picture, because the still is taken from it.
 */

/** The stills are this shape, and the canvas shows as much of it as fits, as object-fit: cover does. */
export const SHAPE = 16 / 9;
/** Wider than this and the graphics card is working for nobody. */
const MOST = 1800;

/** How much of the still's frame a canvas of this shape shows, across and down. */
export const cover = (width, height) => {
  const shape = width / height;
  return shape > SHAPE ? [1, SHAPE / shape] : [shape / SHAPE, 1];
};

/** The one triangle that covers the canvas. `u` runs 0 to 1 from the bottom left of the still's frame. */
export const SCREEN = `#version 300 es
uniform vec2 crop;out vec2 u;
void main(){vec2 p=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1);u=.5+.5*p*crop;gl_Position=vec4(p,0,1);}`;

/**
 * Light into ink. A soft shoulder, so that overlapping lights never burn out;
 * the screen's own curve; and a dither (Jimenez, 2014) that keeps the falloffs
 * from showing as rings. Black stays black.
 */
export const FINISH = `
vec3 finish(vec3 c){
  c=c/(1.+.42*c);
  c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  return c+(n-.5)/255.*step(2./255.,max(c.r,max(c.g,c.b)));
}`;

/** Does a piece of work `count` times, a few at once, and lets the page breathe between them. */
export async function inTurns(count, work) {
  let from = performance.now();
  for (let k = 0; k < count; k += 1) {
    work(k);
    if (performance.now() - from < 7) continue;
    await new Promise((next) => setTimeout(next));
    from = performance.now();
  }
}

/** A linked program and its uniforms by name. Throws with the compiler's words. */
export function program(gl, vertex, fragment) {
  const prog = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(prog, shader);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getAttachedShaders(prog).map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(prog));
  }
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i += 1) {
    const { name } = gl.getActiveUniform(prog, i);
    at[name.replace('[0]', '')] = gl.getUniformLocation(prog, name);
  }
  return { prog, at };
}

/** Puts `create`'s optic on a canvas. Null where there is no WebGL2. */
export function stage(canvas, create, { report } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  gl.clearColor(0, 0, 0, 1);
  const optic = create(gl);
  let raf = 0;
  let last = 0;
  let slow = 0;
  let scale = 1;
  let said = '';

  function draw() {
    if (gl.isContextLost()) return;
    const ratio = scale * Math.min(window.devicePixelRatio || 1, 1.5, MOST / (canvas.clientWidth || MOST));
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    gl.viewport(0, 0, width, height);
    optic.draw({ width, height, crop: cover(width, height), ratio });
    const now = optic.reading?.();
    const saying = now && `${now.text} ${now.value}`;
    if (saying === said) return;
    said = saying;
    report?.(now);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = now - last;
    last = now;
    // A card that cannot keep up draws fewer pixels, not fewer frames.
    slow = 0.9 * slow + 0.1 * dt;
    if (slow > 30 && scale > 0.5) [slow, scale] = [16, scale * 0.8];
    optic.step(Math.min(dt, 50) / 1000);
    draw();
  }

  let gone = false;
  // Pictures an optic had to fetch: it was black until now.
  optic.ready?.then(() => gone || raf || draw());

  return {
    /** Kept once the optic has all it needs to draw. */
    ready: optic.ready ?? Promise.resolve(),
    draw,
    run(on) {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!on) return;
      last = performance.now();
      slow = 16;
      raf = requestAnimationFrame(tick);
    },
    set(value) {
      optic.set?.(value);
      if (raf) return;
      optic.settle();
      draw();
    },
    point(x, y, down) {
      const [across, deep] = cover(canvas.clientWidth, canvas.clientHeight);
      optic.point?.(0.5 + (x - 0.5) * across, 0.5 + (y - 0.5) * deep, down);
    },
    leave: () => optic.leave?.(),
    act() {
      optic.act?.();
      if (!raf) draw();
    },
    /** The still, or any moment `seconds` after it, for the script that prints it and the tests that check it. */
    photograph(seconds = 0) {
      optic.settle();
      for (let k = 0; k < Math.round(seconds * 60); k += 1) optic.step(1 / 60);
      draw();
    },
    destroy() {
      gone = true;
      cancelAnimationFrame(raf);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
