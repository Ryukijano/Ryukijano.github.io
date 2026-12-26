/** The two canvas toys on /playground. Loaded only there. */

function stage(canvas, draw) {
  const ctx = canvas.getContext('2d');
  const size = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  };
  const resize = new ResizeObserver(size);
  resize.observe(canvas);
  const stock = new MutationObserver(() => draw());
  stock.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return {
    ctx,
    ink: () => getComputedStyle(canvas).color,
    destroy() {
      resize.disconnect();
      stock.disconnect();
    },
  };
}

/** u_t + (u^2/2)_x = nu u_xx on a ring: Godunov flux, explicit diffusion. */
export function burgers(canvas) {
  const N = 320;
  const DX = 2 / N;
  let nu = 0.005;
  let u;
  let past;
  let raf = 0;
  let count = 0;
  const start = () => {
    u = Float64Array.from({ length: N }, (_, i) => Math.sin(Math.PI * i * DX) * 0.9 + 0.12);
    past = [u.slice()];
  };

  const flux = (a, b) => Math.max(Math.max(a, 0) ** 2, Math.min(b, 0) ** 2) / 2;
  function advance(time) {
    let peak = 0.1;
    for (const v of u) peak = Math.max(peak, Math.abs(v));
    const limit = 0.4 * Math.min(DX / peak, (DX * DX) / (2 * nu));
    const steps = Math.ceil(time / limit);
    const dt = time / steps;
    for (let s = 0; s < steps; s += 1) {
      const next = new Float64Array(N);
      for (let i = 0; i < N; i += 1) {
        const l = u[(i + N - 1) % N];
        const r = u[(i + 1) % N];
        next[i] = u[i] - (dt / DX) * (flux(u[i], r) - flux(l, u[i])) + ((nu * dt) / (DX * DX)) * (l - 2 * u[i] + r);
      }
      u = next;
    }
  }

  function draw() {
    if (!view) return;
    const { ctx } = view;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = view.ink();
    const rows = 34;
    const lines = past.slice(-rows);
    lines.forEach((line, k) => {
      const depth = (k + rows - lines.length) / (rows - 1);
      const y = h * (0.2 + 0.62 * depth);
      const inset = w * 0.1 * (1 - depth);
      ctx.beginPath();
      for (let i = 0; i <= N; i += 1) {
        const x = inset + ((w - 2 * inset) * i) / N;
        ctx.lineTo(x, y - line[i % N] * h * 0.13 * (0.6 + 0.4 * depth));
      }
      ctx.globalAlpha = 0.12 + 0.88 * depth ** 1.6;
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
  }

  function tick() {
    raf = requestAnimationFrame(tick);
    count += 1;
    if (count % 2) return;
    advance(0.012);
    if (count % 6 === 0) {
      past.push(u.slice());
      if (past.length > 40) past.shift();
    } else past[past.length - 1] = u.slice();
    draw();
  }

  let view = null;
  start();
  view = stage(canvas, draw);
  // A paused first frame still shows the wave breaking, not a flat start.
  for (let i = 0; i < 26; i += 1) {
    advance(0.036);
    past.push(u.slice());
  }

  return {
    run(on) {
      cancelAnimationFrame(raf);
      raf = 0;
      if (on) raf = requestAnimationFrame(tick);
      else draw();
    },
    set(value) {
      nu = value;
    },
    push(event) {
      const box = canvas.getBoundingClientRect();
      const centre = event ? ((event.clientX - box.left) / box.width) * N : N * 0.3;
      for (let i = 0; i < N; i += 1) {
        const d = Math.min(Math.abs(i - centre), N - Math.abs(i - centre));
        u[i] += 0.9 * Math.exp(-((d / 16) ** 2));
      }
      past.push(u.slice());
      draw();
    },
    reset() {
      start();
      draw();
    },
    destroy() {
      cancelAnimationFrame(raf);
      view.destroy();
    },
  };
}

/** Best-improvement 2-opt, one swap a step. */
export function tour(canvas) {
  let cities = [];
  let timer = 0;
  // Cities are stored as shares of the sheet, so distance needs its shape.
  let tall = 0.5;
  const measure = () => {
    tall = canvas.clientHeight / canvas.clientWidth || 0.5;
  };
  const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * tall);
  const length = () => cities.reduce((sum, a, i) => sum + dist(a, cities[(i + 1) % cities.length]), 0);
  const deal = () => {
    measure();
    cities = [];
    let tries = 0;
    while (cities.length < 32 && tries < 4000) {
      tries += 1;
      const p = [0.05 + 0.9 * Math.random(), 0.09 + 0.82 * Math.random()];
      if (cities.every((q) => dist(p, q) > 0.07)) cities.push(p);
    }
  };

  function draw() {
    if (!view) return;
    const { ctx } = view;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = view.ink();
    ctx.fillStyle = view.ink();
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    cities.forEach(([x, y]) => ctx.lineTo(x * w, y * h));
    ctx.closePath();
    ctx.stroke();
    cities.forEach(([x, y]) => ctx.fillRect(x * w - 4, y * h - 4, 8, 8));
  }

  function improve() {
    const n = cities.length;
    let gain = 1e-9;
    let swap = null;
    for (let i = 0; i < n - 1; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        const [a, b, c, d] = [cities[i], cities[i + 1], cities[j], cities[(j + 1) % n]];
        const saved = dist(a, b) + dist(c, d) - dist(a, c) - dist(b, d);
        if (saved > gain) [gain, swap] = [saved, [i + 1, j]];
      }
    }
    if (!swap) return false;
    const [i, j] = swap;
    cities = [...cities.slice(0, i), ...cities.slice(i, j + 1).reverse(), ...cities.slice(j + 1)];
    return true;
  }

  let view = null;
  deal();
  view = stage(canvas, draw);

  return {
    run() {},
    add(event) {
      clearTimeout(timer);
      const box = canvas.getBoundingClientRect();
      if (cities.length >= 80) return 'Eighty cities is the limit here.';
      cities.push([(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height]);
      draw();
      return `${cities.length} cities.`;
    },
    shuffle() {
      clearTimeout(timer);
      deal();
      draw();
      return `${cities.length} cities in no particular order.`;
    },
    solve(report, atOnce) {
      clearTimeout(timer);
      measure();
      const before = length();
      let swaps = 0;
      const finish = () => {
        draw();
        report(
          swaps
            ? `${swaps} swaps, and the route is ${Math.round((1 - length() / before) * 100)}% shorter.`
            : 'No swap makes this route shorter.',
        );
      };
      const step = () => {
        if (!improve()) return finish();
        swaps += 1;
        draw();
        report(`Swap ${swaps}`);
        timer = setTimeout(step, 130);
        return undefined;
      };
      if (atOnce) {
        while (improve()) swaps += 1;
        finish();
      } else step();
    },
    destroy() {
      clearTimeout(timer);
      view.destroy();
    },
  };
}
