// Coordinates are in stage pixels. Only the scene moves; HUD and labels stay anchored.
const clamp = (x) => Math.min(1, Math.max(0, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const colors = ["#ffad37", "#47dbff"];
const tau = Math.PI * 2;

export function director(arena, fighters, quality) {
  const canvas = document.createElement("canvas");
  canvas.className = "impact-layer";
  canvas.setAttribute("aria-hidden", "true");
  arena.append(canvas);
  const ctx = canvas.getContext("2d");
  const landscape = arena.querySelector(".landscape");
  let w, h, floor, size, level;
  let visible = true;
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  observer.observe(arena);

  function resize() {
    w = arena.clientWidth;
    h = arena.clientHeight;
    floor = h * 0.85;
    size = Math.min(h * 0.56, w * 0.455);
    level = quality();
    if (!level) landscape.style.transform = "";
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      [0.55, 0.9, 1.5][level],
      Math.sqrt(1900000 / Math.max(1, w * h)),
    );
    canvas.width = Math.ceil(w * ratio);
    canvas.height = Math.ceil(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    fighters.forEach((f) => (f.style.height = size + "px"));
  }
  const bounds = new ResizeObserver(resize);
  bounds.observe(arena);
  resize();

  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.17, color);
    g.addColorStop(1, color + "00");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function burst(x, y, p, color, scale) {
    if (p >= 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = (1 - p) ** 1.4;
    glow(0, 0, 116, color);
    ctx.lineWidth = 5 * (1 - p);
    ctx.strokeStyle = "#fff5ce";
    ctx.beginPath();
    ctx.ellipse(0, 0, 22 + 140 * p, 30 + 180 * p, -0.35, 0, tau);
    ctx.stroke();
    // Batch rays by tint. Fixed angles keep shards coherent from frame to frame.
    for (const tint of [color, "#fffde7"]) {
      ctx.beginPath();
      ctx.fillStyle = tint;
      const count = 9 + 8 * level;
      for (let i = 0; i < count; i++) {
        const a = (tau * i) / count + (tint === color ? 0 : 0.17);
        const dx = Math.cos(a),
          dy = Math.sin(a);
        const d = p * (80 + ((i * 47) % 150));
        const end = d + (1 - p) * (48 + ((i * 71) % 135));
        const thickness = (1 - p) * (i % 3 === 0 ? 11 : 4);
        ctx.moveTo(dx * d - dy * thickness, dy * d + dx * thickness);
        ctx.lineTo(dx * end, dy * end);
        ctx.lineTo(dx * d + dy * thickness, dy * d - dx * thickness);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  function beam(from, to, y, r, color, t) {
    ctx.lineCap = "round";
    for (const [width, tint] of [
      [2.8, color + "42"],
      [1.7, color],
      [0.87, "white"],
    ]) {
      ctx.lineWidth = r * width;
      ctx.strokeStyle = tint;
      ctx.beginPath();
      ctx.moveTo(from, y);
      ctx.lineTo(to, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 4 + level * 3; i++) {
      const x = from + (to - from) * ((i * 0.31 + t * 3) % 1);
      ctx.moveTo(x, y + r * 1.45);
      ctx.ellipse(x, y, r * 0.32, r * 1.45, -0.18, Math.PI / 2, Math.PI * 2.5);
    }
    ctx.stroke();
  }

  function reset() {
    ctx.clearRect(0, 0, w, h);
    landscape.style.transform = "";
    fighters.forEach((f) => {
      f.style.transform = "";
      f.removeAttribute("data-pose");
    });
  }

  function frame(e, t, final) {
    if (!visible) return;
    if (quality() !== level) resize();
    ctx.clearRect(0, 0, w, h);
    const clash = e.attacker === 2;
    const sign = e.attacker === 1 ? -1 : 1;
    const color = colors[e.attacker] || "#ffe6a3";
    const rush = !clash && !e.superHit && /Rush|Meteor/.test(e.move);
    const wave = e.superHit || e.move === "Energy wave";
    const charge = ramp(t, 0, 0.29);
    const strike = ramp(t, 0.29, 0.55) ** 2;
    const after = ramp(t, 0.55, 0.98);
    const recover = 1 - ramp(t, 0.68, 1) ** 0.65;
    const recoil = Math.sin(Math.PI * Math.sqrt(after));
    const strength = Math.min(1.35, size / 270) * (wave ? 1.25 : 1);
    const impact = t < 0.55 ? 0 : (1 - after) ** 4;
    const zoom = level ? 1 + (wave ? 0.105 : 0.055) * charge * recover : 1;
    const shake = level ? Math.sin(t * 119) * impact * 7 : 0;
    const target = w * (clash ? 0.5 : 0.5 + 0.21 * sign);
    const focus = (target - w * 0.5) * strike;
    const y = floor - size * 0.63;
    const center = w / 2 + focus;
    if (level)
      landscape.style.transform =
        "translate3d(" +
        (shake * 0.45 - focus * (zoom - 1) * 0.5) +
        "px,0,0) scale(" +
        zoom +
        ")";
    for (let i = 0; i < 2; i++) {
      const dir = i ? -1 : 1;
      const attack = clash || i === e.attacker;
      const entry = attack ? strike * recover : 0;
      const hit = !attack || clash ? recoil : 0;
      const pose =
        hit > 0.18
          ? "hurt"
          : attack && t > 0.21 && t < 0.79
            ? rush
              ? "punch"
              : "blast"
            : "guard";
      if (fighters[i].dataset.pose !== pose) fighters[i].dataset.pose = pose;
      const advance = rush ? 0.42 * w - size * 0.54 : 0.036 * w;
      const back = attack ? charge * (1 - strike) * size * 0.065 : 0;
      const x = w * (i ? 0.71 : 0.29);
      const dx = dir * (advance * entry - back - size * 0.18 * hit);
      const leap =
        Math.sin(Math.PI * strike) *
        (rush ? (e.move === "Meteor strike" ? 0.26 : 0.095) : 0.02);
      const dy = -size * (leap + 0.12 * hit);
      const tilt = dir * ((rush ? 5 : -4) * entry - hit * 18);
      fighters[i].style.transform =
        "translate3d(" +
        ((x + dx - center) * zoom + center - x + shake) +
        "px," +
        dy +
        "px,0) rotate(" +
        tilt +
        "deg) scale(" +
        zoom +
        ")";
      if (attack && t < 0.55) {
        const hand = x + dir * size * 0.29;
        glow(
          hand,
          y,
          Math.max(1, charge * size * (wave ? 0.36 : 0.18)),
          colors[i],
        );
        if (level && rush && t > 0.28) {
          ctx.strokeStyle = colors[i] + "aa";
          ctx.beginPath();
          for (let j = 0; j < level * 12; j++) {
            const lineY = y + dy + size * (((j * 31) % 47) / 47 - 0.5) * 0.68;
            ctx.moveTo(x + dx, lineY);
            ctx.lineTo(x + dx - dir * strike * (40 + j * 9), lineY + dir * 2);
          }
          ctx.stroke();
        }
      }
      if (attack && !rush && t > 0.29 && t < 0.78) {
        const from = x + dir * size * 0.29;
        const tip = from + (target - from) * strike;
        const radius = Math.max(
          1,
          size * (wave ? 0.15 : 0.045) * (1 - ramp(t, 0.56, 0.78)),
        );
        beam(
          wave || clash ? from : tip - (tip - from) * 0.34,
          tip,
          y,
          radius,
          colors[i],
          t,
        );
        glow(tip, y, radius * 2.1, colors[i]);
      }
    }
    if (t >= 0.55) burst(target, y, after, color, strength * (final ? 1.3 : 1));
  }
  return {
    frame,
    reset,
    destroy() {
      bounds.disconnect();
      observer.disconnect();
      canvas.remove();
    },
  };
}
