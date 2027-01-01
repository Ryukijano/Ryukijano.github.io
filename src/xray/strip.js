/** The paper strip: what the network has answered lately, seven thin lines, the newest at the right edge. */
const LONG = 4; // seconds across it
const [LOW, HIGH] = [-125, 185]; // degrees, all that the joints are ever told
/** Which of the seven angles belong to what the lens is on. */
const OWN = { shoulder: [0, 1, 2], elbow: [3], wrist: [4, 5], hand: [6] };

const EDGE = 32; // pixels left of it, for what its two rules mean

/** `reading` is as moves.js gives it. Time stands still on it while the robot does. */
export function drawStrip(canvas, { past, clock, arm, part, lit }, { ink, muted, accent, rule, face }) {
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (!w) return;
  const [W, H] = [Math.round(w * ratio), Math.round(h * ratio)];
  if (canvas.width !== W || canvas.height !== H) Object.assign(canvas, { width: W, height: H });
  const c = canvas.getContext('2d');
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.clearRect(0, 0, w, h);
  const y = (deg) => 1 + ((HIGH - deg) / (HIGH - LOW)) * (h - 2);
  c.font = `12px ${face}`;
  c.textBaseline = 'middle';
  for (const deg of [0, 90]) {
    c.fillStyle = rule;
    c.fillRect(EDGE, Math.round(y(deg)), w - EDGE, 1);
    c.fillStyle = muted;
    c.fillText(`${deg}°`, 0, Math.round(y(deg)) + 1);
  }
  const kept = past.t.length;
  const from = Math.max(0, past.n - kept);
  let first = past.n - 1;
  while (first > from && past.t[(first - 1) % kept] > clock - LONG) first -= 1;
  const own = (lit && OWN[part]) || [];
  const line = (i) => {
    c.beginPath();
    for (let n = first; n < past.n; n += 1) {
      const k = n % kept;
      c.lineTo(w - 1 - ((clock - past.t[k]) / LONG) * (w - EDGE), y((past.q[arm][k * 7 + i] * 180) / Math.PI));
    }
    c.stroke();
  };
  c.lineJoin = 'round';
  c.strokeStyle = ink;
  c.lineWidth = 1;
  c.globalAlpha = own.length ? 0.55 : 0.8;
  for (let i = 0; i < 7; i += 1) if (!own.includes(i)) line(i);
  c.strokeStyle = accent;
  c.lineWidth = 1.75;
  c.globalAlpha = 1;
  own.forEach(line);
}

/** The strip at the still, from the few moments of it that came with the page (`strip` in words.js): each a time and seven degrees. */
export function kept({ arm, strip }) {
  const past = { n: strip.length, t: strip.map(([t]) => t), q: [] };
  past.q[arm] = strip.flatMap(([, ...q]) => q.map((v) => (v * Math.PI) / 180));
  return { past, clock: 0, arm };
}
