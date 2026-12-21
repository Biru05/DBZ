// Coordinates are in stage pixels. Only the scene moves; HUD and labels stay anchored.
const clamp = (x) => Math.min(1, Math.max(0, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const colors = ["#ffad37", "#47dbff"];
const tau = Math.PI * 2;
const palette = {
  kaioken: "#ff362b",
  warp: "#7feeff",
  spirit: "#24c9ff",
  dragon: "#ffb01e",
  kame: "#219bff",
  victory: "#ffce48",
  galick: "#b246ff",
  flash: "#ffe442",
  impact: "#ff9037",
  bang: "#46baff",
};
const chargeFrames = {
  spirit: 0,
  kame: 1,
  dragon: 2,
  warp: 3,
  bang: 0,
  flash: 1,
  galick: 2,
  victory: 3,
};
function specialPose(kind, t) {
  if (t >= 0.79) return;
  if (kind === "dragon" || kind === "victory")
    return t > 0.27 ? chargeFrames[kind] : undefined;
  if (kind === "bang" || kind === "impact") return 0;
  if (t < 0.29) return chargeFrames[kind];
}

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

  // The sequence uses normalized time. All projectiles reach the target at 55%.
  function orb(x, y, radius, color, t) {
    glow(x, y, radius * 1.85, color);
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, "#ffffff");
    light.addColorStop(0.65, "#edffff");
    light.addColorStop(1, color);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fill();
    ctx.strokeStyle = "#ffffffcf";
    ctx.lineWidth = 1.6;
    for (let i = 0; i <= level; i++) {
      ctx.beginPath();
      const angle = t * 9 + i * 2;
      ctx.ellipse(x, y, radius * 1.16, radius * 0.86, angle, 0, Math.PI * 1.4);
      ctx.stroke();
    }
  }

  function streaks(x, y, r, color, t) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    for (let j = 0; j < 6 + level * 4; j++) {
      const d = ((j * 41) % 37) / 37 - 0.5;
      const shift = ((t * 4 + j * 0.57) % 1) - 0.5;
      ctx.moveTo(x + d * r, y + r * shift);
      ctx.lineTo(x + d * r, y + r * (shift + 0.32));
    }
    ctx.stroke();
  }

  function signature(kind, t, x, dir, target, y, charge, strike, color) {
    const power = 1 - ramp(t, 0.55, 0.76);
    if (power <= 0) return;
    const hand = x + dir * size * 0.3;
    const scale = size * power;
    if (kind === "spirit" || kind === "bang") {
      const spirit = kind === "spirit";
      const start = spirit ? x + dir * size * 0.04 : hand;
      const startY = spirit ? floor - size * 1.045 : y;
      const cx = start + (target - start) * strike;
      const cy = startY + (y - startY) * strike;
      const radius = Math.max(1, scale * (spirit ? 0.195 : 0.145) * charge);
      if (spirit && t < 0.32) {
        ctx.fillStyle = "#e0ffff";
        for (let i = 0; i < 12 + level * 10; i++) {
          const angle = i * 2.4;
          const d = size * (1 - ((t * 3 + i * 0.13) % 1)) * 0.78;
          ctx.beginPath();
          ctx.arc(
            cx + Math.cos(angle) * d,
            cy + Math.sin(angle) * d,
            2,
            0,
            tau,
          );
          ctx.fill();
        }
      }
      orb(cx, cy, radius, color, t);
      return;
    }
    if (kind === "dragon" || kind === "kaioken" || kind === "victory") {
      const dragon = kind === "dragon";
      const rush = kind === "kaioken";
      if (rush) {
        ctx.save();
        ctx.translate(x, y + size * 0.13);
        ctx.scale(size * 0.42, size * 0.58);
        ctx.globalAlpha = charge * power;
        ctx.lineWidth = 0.024;
        ctx.strokeStyle = "#ff7462";
        const aura = ctx.createRadialGradient(0, 0, 0.28, 0, 0, 1.15);
        aura.addColorStop(0, "#ff180000");
        aura.addColorStop(0.7, "#ff230a99");
        aura.addColorStop(1, "#ff240000");
        ctx.fillStyle = aura;
        ctx.beginPath();
        for (let j = 0; j < 40; j++) {
          const a = (tau * j) / 40;
          const r = j % 2 ? 1 + 0.12 * Math.sin(j * 13 + t * 35) : 0.78;
          ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      glow(hand, y, Math.max(1, charge * scale * 0.3), color);
      if (t > 0.26) {
        ctx.save();
        ctx.translate(hand, y);
        ctx.scale(dir, 1);
        const length = Math.min(w * 0.38, size * 1.45) * strike;
        ctx.globalAlpha = power;
        ctx.lineCap = "round";
        for (let i = 0; i < 3 + level; i++) {
          ctx.strokeStyle = i === 0 ? "#fff6bb" : color;
          ctx.lineWidth = (i === 0 ? 4 : 2) * power;
          ctx.beginPath();
          if (dragon) {
            for (let j = 0; j <= 32; j++) {
              const u = j / 32;
              ctx.lineTo(
                -length * u,
                size *
                  (u * 0.31 + Math.sin(u * 11 + t * 10 + i * 0.38) * u * 0.24),
              );
            }
          } else if (rush) {
            const offset = (i - 2) * size * 0.09;
            ctx.moveTo(-length, offset);
            ctx.lineTo(0, offset * 0.35);
          } else {
            ctx.arc(
              -size * 0.24,
              0,
              size * (0.25 + i * 0.027),
              -1.5 + strike,
              1.3 + strike,
            );
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      return;
    }
    if (t < 0.29) {
      const twoHands = kind === "flash";
      const offset =
        kind === "galick"
          ? -0.23
          : kind === "kame"
            ? -0.17
            : twoHands
              ? 0.39
              : 0.25;
      const radius = Math.max(1, size * charge * (twoHands ? 0.22 : 0.28));
      glow(
        x + dir * size * offset,
        kind === "kame" ? floor - size * 0.42 : y,
        radius,
        color,
      );
      if (twoHands) glow(x - dir * size * offset, y, radius, color);
      if (kind === "warp" && t > 0.16) streaks(x, y, size, color, t);
      return;
    }
    const tip = hand + (target - hand) * strike;
    const radius =
      scale *
      { impact: 0.028, flash: 0.175, galick: 0.105, warp: 0.11, kame: 0.125 }[
        kind
      ];
    beam(hand, tip, y, radius, color, t);
    glow(tip, y, radius * 2.1, color);
    if (kind === "galick" || kind === "flash") {
      ctx.strokeStyle = kind === "galick" ? "#ffd2f6" : "#fffabf";
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let j = 0; j <= 30; j++) {
          const ripple =
            kind === "galick"
              ? Math.sin(j * 0.6 - t * 24)
              : Math.sin(j * 73 + Math.floor(t * 22)) * 0.4 + 1;
          ctx.lineTo(
            hand + ((tip - hand) * j) / 30,
            y + side * radius * 1.4 * ripple,
          );
        }
        ctx.stroke();
      }
    }
    if (kind === "impact") streaks(tip, y, scale * 0.55, color, t);
  }

  function reset() {
    ctx.clearRect(0, 0, w, h);
    landscape.style.transform = "";
    fighters.forEach((f) => {
      f.style.transform = "";
      f.removeAttribute("data-pose");
      f.removeAttribute("data-frame");
    });
  }

  function frame(e, t, final) {
    if (!visible) return;
    if (quality() !== level) resize();
    ctx.clearRect(0, 0, w, h);
    const clash = e.attacker === 2;
    const sign = e.attacker === 1 ? -1 : 1;
    const kind = e.technique;
    const color = palette[kind] || colors[e.attacker] || "#ffe6a3";
    const rush = kind
      ? kind === "kaioken" || kind === "victory" || kind === "dragon"
      : !clash && !e.superHit && /Rush|Meteor/.test(e.move);
    const wave = e.superHit || e.move === "Energy wave" || (kind && !rush);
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
      const warp = attack && kind === "warp";
      const entry = attack
        ? (warp ? (t < 0.265 ? 0 : 1) : strike) * recover
        : 0;
      const special = attack && kind ? specialPose(kind, t) : undefined;
      const fighter = fighters[i];
      if (special === undefined) {
        if (fighter.hasAttribute("data-frame"))
          fighter.removeAttribute("data-frame");
      } else if (fighter.dataset.frame !== String(special))
        fighter.dataset.frame = special;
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
      const advance = warp
        ? Math.max(0.08 * w, 0.42 * w - size * 0.69)
        : rush
          ? 0.42 * w - size * 0.54
          : 0.036 * w;
      const back = attack ? charge * (1 - strike) * size * 0.065 : 0;
      const x = w * (i ? 0.71 : 0.29);
      const dx = dir * (advance * entry - back - size * 0.18 * hit);
      const leap =
        Math.sin(Math.PI * strike) *
        (rush ? (e.move === "Meteor strike" ? 0.26 : 0.095) : 0.02);
      const dy =
        -size * (leap + 0.12 * hit) +
        (kind === "spirit" && attack
          ? size * 0.075 * charge * (1 - strike)
          : 0);
      const tilt = dir * ((rush ? 5 : -4) * entry - hit * 18);
      fighters[i].style.transform =
        "translate3d(" +
        ((x + dx - center) * zoom + center - x + shake) +
        "px," +
        dy +
        "px,0) rotate(" +
        tilt +
        "deg) scale(" +
        (warp && t > 0.2 && t < 0.265 ? 0 : zoom) +
        ")";
      if (attack && kind) {
        const projectedX = (x + dx - center) * zoom + center + shake;
        signature(
          kind,
          t,
          projectedX,
          dir,
          target,
          y + dy,
          charge,
          strike,
          color,
        );
        continue;
      }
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
