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

// A turn begins exactly where the previous exchange settled. Positions are
// relative to the stage, so expanding the arena never invalidates the route.
const mix = (a, b, p) => a + (b - a) * p;
function ease(t, a, b) {
  const p = ramp(t, a, b);
  return p * p * (3 - 2 * p);
}
function movementPlan(events, builds, styles, span) {
  // Express distances in stage widths. A throw travels fewer screen pixels on
  // a phone, but the same number of body lengths until it runs out of stage.
  const edge = Math.max(.13, span * .48);
  const limit = x => Math.max(edge, Math.min(1 - edge, x));
  let start = [0.29, 0.71];
  return events.map((event, index) => {
    const clash = event.attacker === 2;
    const actor = clash ? 0 : event.attacker;
    const warp = event.technique === "warp";
    const {route: action, force, landing, rush} = event.staging || {
      route: "range", force: .5, landing: .80,
      rush: event.technique ? ["victory","kaioken","dragon"].includes(event.technique)
        : !event.superHit && !clash && /Rush|Meteor/.test(event.move)
    };
    const reversal = action === "reversal";
    const pursuit = action === "pursuit";
    const dir = Math.sign(start[1 - actor] - start[actor]) * (warp ? -1 : 1);
    const defender = 1 - actor;
    const impactSide = pursuit ? .70 : reversal ? (rush ? .56 : .63)
      : rush ? (index % 3 ? .60 : .665) : .665 + .045 * Math.cos(event.turn * 2);
    const target = warp ? .5 : dir > 0 ? impactSide : 1 - impactSide;
    const reach = rush ? span * .49 : warp ? Math.min(.285, span * .87) : .44;
    const contact = [];
    contact[actor] = limit(clash ? .5 - dir * .205 : target - dir * reach);
    contact[defender] = limit(clash ? .5 + dir * .205 : target);
    const end = contact.map((position, side) => {
      const facing = side === actor ? dir : -dir;
      if (side === actor && !clash) {
        const retreat = rush ? (pursuit ? .25 : .52) : .13;
        return limit(position - facing * Math.min(.14, span * retreat));
      }
      const mass = builds[side] === "heavy" ? .76 : builds[side] === "air" ? 1.12 : 1;
      const distance = Math.min(.175, span * (.23 + .5 * force) * mass);
      return limit(position - facing * distance);
    });
    const build = builds[actor];
    const style = (styles[actor] + Math.floor(index / 2)) % 3;
    const first = reversal ? .34 : pursuit ? .25 : build === "heavy" ? .365 : build === "quick" ? .275 : .315;
    const second = pursuit ? .39 : build === "heavy" ? .465 : .435;
    const slip = builds[1-actor] !== "heavy" && (style !== 2 || build === "quick");
    const counter = !clash && events[index - 1]?.attacker === defender;
    const response = builds[defender] === "heavy" ? "plant"
      : builds[defender] === "air" ? "vault"
      : ["plant", "vault", "step"][(styles[defender] + Math.floor(index / 2)) % 3];
    const turn = { start, contact, end, response, actor, dir, warp, rush, clash, style, first, second, slip, counter, reversal, pursuit, force, landing };
    start = end;
    return turn;
  });
}

export function director(arena, fighters, quality, trimExtras = () => false) {
  const canvas = document.createElement("canvas");
  canvas.className = "impact-layer";
  canvas.setAttribute("aria-hidden", "true");
  arena.append(canvas);
  const ctx = canvas.getContext("2d");
  const landscape = arena.querySelector(".landscape");
  let w, h, floor, size, level, currentEvents, routes;
  const light = document.createElement("div");
  light.className = "impact-light";
  light.setAttribute("aria-hidden","true");
  arena.insertBefore(light,arena.querySelector(".cast"));
  const builds = fighters.map(f=>f.dataset.build);
  const shade = document.createElement("div");
  shade.className = "focus-shade";
  shade.setAttribute("aria-hidden","true");
  arena.insertBefore(shade,canvas);
  let lastEvent, lastTime, lastShade;
  const stage = Number(arena.dataset.stage) || 0;
  const dust = ["#ffbc69","#91ffcd","#fff0c1","#adcee1"][stage];
  // Deterministic trajectories keep debris fixed during hit stop and pause.
  function groundReaction(x, phase, force, direction = 0) {
    if (!level || phase <= 0 || phase >= 1) return;
    ctx.save();
    ctx.fillStyle = dust;
    ctx.globalAlpha = .85 * (1-phase*phase);
    ctx.beginPath();
    for (let j=0;j<(trimExtras() ? 7 : level*9);j++) {
      const spread = .17 + (j*37%17)/22;
      const drag = direction * (.32 + .2 * spread);
      const dx = ((j % 2 ? -1 : 1) * spread + drag) * size * phase * force;
      const rise = 4*phase*(1-phase)*size*(.04+(j*23%13)/55)*force;
      const a = x+dx, b = floor-rise, r = size*(.006+(j%4)*.004);
      ctx.moveTo(a-r,b);
      if(stage===1) ctx.quadraticCurveTo(a,b-r*3,a+r*2,b-r);
      else ctx.lineTo(a+r,b-r*1.6);
      ctx.lineTo(a+r*.6,b+r*.7);
      ctx.closePath();
    }
    ctx.fill();
    if (direction && !trimExtras()) {
      // The first puff spreads across the floor. Two thinner streaks trail
      // the slide in the direction opposite the impulse.
      ctx.globalAlpha = .48 * (1 - phase);
      ctx.beginPath();
      for (let j = 0; j < 3; j++) {
        const center = x + direction * size * (.08 + phase * (.16 + .11 * j));
        const radius = size * (.055 + phase * .17) * force;
        ctx.moveTo(center + radius, floor - j * 2);
        ctx.ellipse(center, floor - j * 2, radius, radius * .10, 0, 0, tau);
      }
      ctx.fill();
    }
    ctx.restore();
  }
  let visible = true, canvasClean = false;
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  observer.observe(arena);

  function resize() {
    const width = arena.clientWidth, height = arena.clientHeight;
    if (w === width && h === height && level === quality()) return;
    lastEvent = null;
    currentEvents = null;
    w = width;
    h = height;
    floor = h * 0.85;
    size = Math.min(h * 0.48, w * 0.405);
    level = quality();
    if (!level) landscape.style.transform = "";
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      [w > 900 ? .46 : .65, w>900 ? .67 : .9, w>900 ? .8 : 1.35][level],
      Math.sqrt(540000 / Math.max(1, w * h)),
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

  function signature(kind, t, x, dir, target, y, charge, strike, color, size, body) {
    const power = 1 - ramp(t, 0.55, 0.76);
    if (power <= 0) return;
    const hand = x + dir * size * 0.3;
    const scale = size * power;
    if (kind === "spirit" || kind === "bang") {
      const spirit = kind === "spirit";
      const start = spirit ? x + dir * size * 0.04 : hand;
      const startY = spirit ? floor - size * 1.075 : y;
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
      if (body.nearHand) {
        const wrist = body.nearHand;
        glow(wrist[0],wrist[1],Math.max(1,charge*scale*.145),color);
      } else glow(hand, y, Math.max(1, charge * scale * 0.3), color);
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
      if (body.nearHand) {
        const a = body.nearHand, b = body.farHand;
        const radius = Math.max(1, size*charge*(twoHands ? .19:.24));
        if (twoHands) {
          glow(a[0],a[1],radius,color);
          glow(b[0],b[1],radius,color);
        } else {
          const cast = ease(t,.21,.29);
          glow(mix((a[0]+b[0])/2,hand,cast),mix((a[1]+b[1])/2,y,cast),radius,color);
        }
        if (kind==="warp" && t>.16) streaks(x,y,size,color,t);
        return;
      }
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
        kind === "kame" ? y + size * 0.21 : y,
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

  // One recycled trail per fighter. The pose inherits its already decoded
  // sheet. No image readbacks, per-frame node creation or extra downloads.
  const trails = fighters.map((f) => {
    const ghost = document.createElement("div");
    ghost.className =
      "echo " + (f.classList.contains("rig1") ? "echo-right" : "");
    ghost.hidden = true;
    ghost.setAttribute("aria-hidden", "true");
    f.before(ghost);
    return ghost;
  });
  const styles = fighters.map((f) => Number(f.dataset.style || 0));
  function trail(i, p, t, route) {
    const ghost = trails[i],
      source = fighters[i];
    const visible =
      level && !trimExtras() &&
      !p.hidden && !source.classList.contains("articulated") &&
      ((route.rush && p.attacking && t > 0.28 && t < 0.51) ||
        (p.hurt && t > 0.58 && t < 0.76) ||
        (!p.attacking && t > 0.07 && t < 0.16));
    if (!visible) {
      if (!ghost.hidden) ghost.hidden = true;
      return;
    }
    if (!ghost.firstChild) {
      const image = source.querySelector(".pose");
      if (!image) return;
      const sprite = image.cloneNode(false);
      sprite.classList.replace("pose", "echo-image");
      ghost.append(sprite);
    }
    if (ghost.hidden) {
      ghost.hidden = false;
      ghost.dataset.pose = p.hurt ? "hurt" : "punch";
    }
    if (ghost.style.height !== size + "px") ghost.style.height = size + "px";
    const phase = p.hurt
      ? ramp(t, 0.58, 0.76)
      : p.attacking
        ? ramp(t, 0.28, 0.51)
        : ramp(t, 0.07, 0.16);
    const distance = size * Math.sin(phase * Math.PI) * (p.hurt ? 0.26 : -0.38);
    ghost.style.opacity = (0.29 * Math.sin(Math.PI * phase)).toFixed(2);
    ghost.style.transform =
      "translateX(" + distance * p.dir + "px) " + source.style.transform;
  }

  const marks = fighters.map(() => ({ left: 0, top: 0 }));
  const shadows = fighters.map(() => {
    const shadow = document.createElement("div");
    shadow.className = "contact-shadow";
    shadow.hidden = true;
    shadow.setAttribute("aria-hidden", "true");
    arena.querySelector(".cast").prepend(shadow);
    return shadow;
  });

  function reset() {
    lastEvent=null;
    shade.style.opacity="0";
    light.style.opacity="0";
    lastShade=null;
    arena.classList.remove("power-shot");
    ctx.clearRect(0, 0, w, h);
    landscape.style.transform = "";
    shadows.forEach((shadow) => (shadow.hidden = true));
    trails.forEach((ghost) => (ghost.hidden = true));
    fighters.forEach((f) => {
      f.querySelector("svg")?.poseAvatar?.("guard");
      f.classList.remove("articulated");
      f.style.transform = "";
      f.style.opacity = "";
      for (const attr of ["pose", "frame", "motion"]) delete f.dataset[attr];
    });
  }
  function footwork(route, i, e, t, final) {
    const { actor, dir, start, end, warp, rush, clash } = route;
    const attacking = i === actor || clash;
    const facing = i === actor ? dir : -dir;
    const before = warp && t < 0.26;
    const approach = ease(t, 0.015, 0.3);
    const { style, first, second, slip, counter, reversal, pursuit, force, landing } = route;
    const build=builds[actor];
    const close = ease(t, build==="heavy" ? .31 : build==="quick" ? .18 : style === 2 ? .29 : .225, build==="quick" ? .455 : .53);
    const push = ease(t, .55, .69);
    const settle = ease(t, 0.72, 1);
    const lift = Math.sin(Math.PI * ease(t, 0.07, 0.54));
    const flightTime = ramp(t,.55,landing);
    const knockback = 4*flightTime*(1-flightTime);
    const stagger = Math.sin(Math.PI * (1 - (1 - flightTime) ** 2));
    const contact = w * route.contact[i];
    const from = w * start[i],
      to = w * end[i];
    const windup = from - facing * Math.min(size * 0.2, w * 0.045);
    let x,
      alt = 0,
      tilt = 0,
      motion;
    if (attacking) {
      if (warp) {
        // Cross the camera axis while the sprite is hidden. Carry the camera
        // across with it instead of snapping to the new midpoint on reveal.
        x = mix(from + dir * .04 * w * approach, contact, ease(t, .175, .26));
        alt = 0.17 * size * lift;
      } else if (rush) {
        x = mix(mix(from, windup, approach), contact, close);
        alt =
          size *
          lift *
          (e.technique === "dragon" || e.turn % 2 === 0 ? 0.235 : 0.13);
        // Low lunge, diving strike or a delayed, explosive close.
        if (style === 0) alt *= 0.52;
        if (style === 1) alt = size * 0.275 * lift;
        if (style === 2) alt += size * 0.065 * lift;
        tilt =
          (style === 1 ? 14 : 8) * lift -
          9 * Math.sin(Math.PI * ease(t, 0, 0.23));
        if (style === 1) tilt += 10 * Math.sin(Math.PI * ease(t, 0.33, 0.53));
        if (t < 0.17) motion = "launch";
        else if (t < 0.41) motion = "dash";
      } else {
        // Sink into the firing stance, then accelerate off the back foot.
        const grounded = build === "heavy" || e.technique === "spirit";
        const load = Math.sin(Math.PI * ease(t, 0, .29));
        const launch = ease(t, counter ? .055 : .11, .395);
        const altitude = grounded ? 0 : build === "air" ? .27 : [.08, .215, .14][style];
        const airborne = ease(t, .115, .355) * (1 - ease(t, clash ? .36 : .53, clash ? .55 : .82));
        const dip = grounded ? .055 : .032;
        x = mix(from, contact, launch) - facing * size * (counter ? .085 : .14) * load;
        alt = size * (altitude * airborne - dip * load);
        tilt = -10 * load + 7 * Math.sin(Math.PI * launch);
        if (t < .125 && !e.technique) motion = "launch";
        else if (t < .22 && !grounded && !e.technique) motion = "rise";
      }
      if (!clash) {
        // Follow through before stepping out of striking distance.
        const kick = rush ? .035 : -.09;
        const impulse = Math.sin(Math.PI * push);
        const exit = ease(t, rush ? .60 : .55, rush ? .97 : .80);
        x = mix(x, to, exit) + facing * size * kick * impulse;
        tilt += (rush ? 8 : -11) * impulse;
        if (rush) alt += size * .135 * 4 * exit * (1 - exit);
        if (t > .72 && t < .875 && rush) motion = "rise";
        else if (t >= .875 && t < .965) motion = "launch";
      }
    } else {
      // A plant, a retreat or a vault all end at the same recorded contact.
      const vault = route.response === "vault";
      const plant = route.response === "plant";
      const read = ease(t, .015, .155);
      const shift = warp ? ease(t, .02, .245) : ease(t, plant ? .12 : .085, rush ? .45 : .505);
      const turn = warp ? -facing : facing;
      const step = plant ? .07 : vault ? .14 : .25;
      const feint = from + turn * Math.min(size * step, w * .075) * read;
      x = mix(feint, contact, shift);
      const flight = 4 * shift * (1 - shift);
      alt = size * (plant ? .026 : vault ? .235 : .10) * flight;
      tilt = (plant ? -6 : vault ? -14 : 12) * flight;
      if (plant || t > .405 || (warp && t > .235)) motion = "block";
      else if (t < .14) motion = "launch";
      else motion = vault ? "rise" : "dash";
    }
    if ((!attacking || clash) && t >= .55) {
      // Clear the anticipation pose so the hurt frame can take priority.
      motion = undefined;
      const mass = builds[i] === "heavy" ? .78 : builds[i] === "air" ? 1.1 : 1;
      const skid = ease(t, landing, .965);
      const travel = .84 * (1 - (1 - flightTime) ** 2) + .16 * skid;
      x = mix(contact, to, travel);
      alt = size * (.064 + .20 * force) * mass * knockback;
      tilt = -(17 + force * 23) * mass * stagger;
      const bounce = Math.sin(Math.PI * skid);
      if (final) {
        tilt -= 65 * settle - 9 * bounce;
        alt += size * (.052 * bounce - .07 * settle);
      } else {
        alt += size * .048 * force * bounce;
        tilt += 11 * force * bounce;
        if (t >= landing) motion = "launch";
      }
    }
    // Use the same playhead for flight, windup and recovery. Aerial pairs
    // share elevation at contact, so damage still lands on the original beat.
    if (!clash && !warp && e.technique!=="spirit") {
      const air = rush && (build === "air" || reversal || e.turn % 4 === 2);
      if(air){
        const flight=ease(t,attacking ? .12:.25,.5)*(1-ease(t,.56,landing));
        alt+=size*.15*flight;
      }
      if (attacking && rush) {
        if(build==="heavy"){
          const coil=Math.sin(Math.PI*ease(t,0,.34));
          x-=facing*size*.14*coil;
          tilt-=12*coil;
          if(t<.26)motion="launch";
        }else if(build==="quick"){
          const feint=Math.sin(Math.PI*ease(t,.01,.22));
          x+=facing*size*.27*feint;
          if(t>.11 && t<.38)motion="dash";
        }
      }
      alt=Math.min(alt,size*.31);
    }
    // The first two beats test the guard. Only the strike at .55 deals HP damage.
    if (rush && t < .55) {
      const heavy = build === "heavy";
      const ready = ease(t, heavy ? .19 : .085, first);
      // Delay the last extension until the hook has retracted.
      const extension = ease(t, second + .02, .55);
      const jab = Math.sin(Math.PI*ease(t,first-.065,first+.065));
      const hook = Math.sin(Math.PI*ease(t,second-.055,second+.055));
      const recoil = (1 - Math.max(jab, hook)) * (1 - extension);
      const paired = build==="air" || reversal || e.turn%4===2;
      const height = paired ? size*.15 : 0;
      if (attacking) {
        if (counter && t<first) {
          // Release the previous landing into a low return dash.
          const spring = Math.sin(Math.PI*ease(t,0,first));
          x = mix(x, mix(from,contact,ease(t,0,first)),spring);
          alt *= 1-.76*spring;
          tilt += 15*spring;
          if (spring>.3) motion = "dash";
        }
        x = mix(x,contact-facing*size*(heavy ? .17:.105)*recoil,ready);
        tilt = mix(tilt, 10*jab-9*hook-12*recoil,ready);
        alt = mix(alt,height + size*(.045*jab+.09*hook),ready);
        if (ready > .85) {
          motion = recoil > .62 ? "block" : undefined;
          if (t > second && extension < .54 && hook < .48) motion = "launch";
        }
      } else {
        if (counter && t<first) {
          const retreat = Math.sin(Math.PI*ease(t,0,first));
          x -= facing*size*.23*retreat;
          tilt -= 16*retreat;
          if (retreat>.32) motion = "block";
        }
        x = mix(x,contact-facing*size*((slip ? .19:.04)*jab+.055*hook),ready);
        alt = mix(alt,height+size*(slip ? .18*jab:0),ready);
        tilt = mix(tilt,-(slip?22:8)*jab-12*hook,ready);
        if (ready>.75) motion = slip && jab>.35 ? "rise" : "block";
      }
    }
    // Stage a lead change as a retreat and return. When the leader presses
    // forward, the opponent gives ground. Both converge on the same impact.
    if (!clash && (reversal || pursuit)) {
      const step = Math.sin(Math.PI*ease(t,0,rush ? first : .46));
      const follow = Math.sin(Math.PI*ease(t,.56,.98));
      if (reversal && attacking) {
        x -= facing*size*.24*step;
        tilt -= 14*step;
        if (!rush) alt += size*.115*step;
        if (t>.055 && t<.19) motion="launch";
      } else if (pursuit && attacking) {
        x += facing*size*(.13*step+.19*follow);
        tilt += 11*step+6*follow;
        if (t>.04 && t<.17) motion="dash";
      } else if (pursuit) {
        x -= facing*size*.16*step;
        if (step>.4) motion="block";
      }
    }
    if (!attacking && !warp && t < .55) {
      const brace = Math.sin(Math.PI*ease(t,.29,.55));
      const heavy = builds[i] === "heavy";
      alt -= size*(heavy ? .025 : .055)*brace;
      tilt -= (heavy ? 5 : 11)*brace;
      if (!motion && brace>.5) motion="block";
    }
    alt = Math.min(alt,size*.31);
    // A recovering defender plants and springs into their own next attack.
    if (!attacking && !final && t > landing) {
      const load = Math.sin(Math.PI*ease(t,landing,1));
      const weight = builds[i]==="heavy" ? .045 : .09;
      x -= facing * size * weight * .25 * load;
      tilt += 13*load;
      alt -= size*.035*load;
      if (t > .966) motion = undefined;
    }
    if (final && attacking && !clash && t>.78) {
      const stance = ease(t,.78,.98);
      tilt -= 7*stance;
      alt *= 1-stance;
      motion = undefined;
    }
    const direction = before ? -facing : facing;
    return {
      x,
      alt,
      tilt: tilt * facing,
      dir: direction,
      motion,
      hurt: (!attacking || clash) && t >= 0.55 && (t < landing || final),
      hidden: attacking && warp && t > 0.175 && before,
      attacking,
    };
  }

  // The playhead is shared with the simulation. No timers or independent
  // particle loop: a paused or replayed shot has exactly the same geometry.
  function drawAscension(x, ground, radius, progress, strength, detail) {
    const release = ramp(progress,.54,.98);
    const pulse = Math.sin(Math.PI * ramp(progress,.49,.68));
    ctx.save();
    ctx.translate(x,ground);
    ctx.scale(radius,radius);
    ctx.lineJoin="round";
    ctx.globalAlpha=strength;
    const halo = ctx.createRadialGradient(0,-.47,.17,0,-.47,.7);
    halo.addColorStop(0,"#ffdf5800");
    halo.addColorStop(.45,"#ffcd3866");
    halo.addColorStop(1,"#ff940000");
    ctx.fillStyle=halo;
    ctx.fillRect(-.7,-1.17,1.4,1.4);

    // Two tapered curtains leave the face and silhouette readable.
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.scale(sign,1);
      ctx.beginPath();
      ctx.moveTo(.05,0);
      for(let k=0;k<12;k++){
        const y=k/12;
        const edge=.15+.25*Math.sin(Math.PI*(y+.04));
        const flicker=.045*Math.sin(36*progress+4*k+sign);
        ctx.lineTo(edge+flicker,-y*.96);
        ctx.lineTo(edge+.09+flicker,-y*.96-.14-.04*pulse);
      }
      ctx.lineTo(.02,-1.13-.08*pulse);
      ctx.bezierCurveTo(.35,-.76,.42,-.22,.05,0);
      const flame=ctx.createLinearGradient(0,0,0,-1.15);
      flame.addColorStop(0,"#ff9e1ab0");
      flame.addColorStop(.43,"#fffcaada");
      flame.addColorStop(1,"#ffe33822");
      ctx.fillStyle=flame;
      ctx.fill();
      if(detail && progress>.25){
        ctx.beginPath();
        const phase=Math.floor(progress*18)+sign*3;
        for(let j=0;j<11;j++){
          const dx=.36+.09*Math.sin(phase*3+j*7.5)+.04*Math.cos(phase+j);
          ctx.lineTo(dx,-.13-j*.078);
        }
        ctx.strokeStyle="#ffbb45";
        ctx.lineWidth=.019;
        ctx.stroke();
        ctx.strokeStyle="#fffedd";
        ctx.lineWidth=.007;
        ctx.stroke();
      }
      ctx.restore();
    }
    if(detail) {
      // Lift fragments from the floor, then scatter them along ballistic arcs.
      const lift=ease(progress,.03,.51)*(1-release*release);
      ctx.fillStyle=dust;
      ctx.beginPath();
      for(let k=0;k<detail*8;k++){
        const offset=(k%2 ? -1:1)*(.31+(k*7%13)*.026+release*.53);
        const y=-lift*(.04+(k*11%17)*.03)-.5*release*(1-release);
        const r=.008+.005*(k%4);
        ctx.moveTo(offset-r,y);
        ctx.lineTo(offset+.4*r,y-1.7*r);
        ctx.lineTo(offset+r,y+.3*r);
        ctx.closePath();
      }
      ctx.fill();
    }
    if(pulse>0){
      ctx.globalAlpha=.48*pulse;
      glow(0,-.48,.81,"#ffdf60");
    }
    if(release>0 && release<1){
      ctx.globalAlpha=(1-release)**2;
      ctx.strokeStyle="#fff8bf";
      ctx.lineWidth=.042*(1-release)+.005;
      const r=.24+2.9*(1-(1-release)**2);
      ctx.beginPath();
      ctx.ellipse(0,0,r,r*.115,0,0,tau);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0,-.45,r*.68,0,tau);
      ctx.stroke();
    }
    ctx.restore();
  }

  function frame(e, t, final, events, ascent=null) {
    if (!visible) return;
    if (quality() !== level) resize();
    // The contact hold repeats the same frame until the clock releases it.
    if(ascent===null && lastEvent===e && lastTime===t) return;
    lastEvent=e; lastTime=t;
    if (currentEvents !== events) {
      currentEvents = events;
      routes = movementPlan(events, builds, styles, size / w);
    }
    const route = routes[e.turn - 1];
    const { actor, clash, rush, warp } = route;
    const { first, second, slip } = route;
    const kind = e.technique;
    const wave = e.superHit || e.move === "Energy wave" || (kind && !rush);
    const color = palette[kind] || colors[e.attacker] || "#ffe6a3";
    const charge = ramp(t, 0, 0.29);
    const strike = ramp(t, 0.29, 0.55) ** 2;
    const after = ramp(t, 0.55, 0.98);
    const impact = t < 0.55 ? 0 : (1 - after) ** 4;
    const focus = ease(t, 0, 0.48) * (1 - ease(t, 0.57, 1));
    const dramatic=level>0 && (final || e.superHit || route.reversal);
    const powering = ascent!==null;
    const intensity = powering ? ease(ascent,0,.44)*(1-ease(ascent,.69,1)) : 0;
    const detail = trimExtras() ? 0 : level;
    const letterbox = powering ? detail>0 && ascent<.88 : dramatic && t>.04 && t<.84;
    if (arena.classList.contains("power-shot")!==letterbox)
      arena.classList.toggle("power-shot",letterbox);
    const points = fighters.map((f,i) => footwork(route,i,e,t,final));
    if (powering) {
      for (const i of e.transformed) {
        const body=points[i];
        body.motion = undefined;
        body.alt += size*.055*intensity;
        body.tilt -= body.dir*5*intensity;
      }
    }
    // Leave space for a rotated silhouette, including the final fall.
    // Reserve it before camera projection so the actor and VFX stay together.
    let framing = 0;
    for (const p of points) {
      const lean = Math.abs(Math.sin(p.tilt * Math.PI / 180));
      const clearance = final && p.hurt ? .31 : .19;
      const margin = Math.max(w * .13, size * (.48 + clearance * lean));
      framing = Math.max(framing, margin * 2);
      p.x = Math.max(margin, Math.min(w - margin, p.x));
    }
    const midpoint = (points[0].x + points[1].x) * .5;
    let pan = 0, zoom = 1, shake = 0;
    if (level) {
      // Frame the thrower, hand off to the target, then settle on the winner.
      // The HUD is outside this projection. Constrain the whole shot before
      // projecting the actors so the camera cannot pull them apart at an edge.
      const strength = level === 2 ? 1 : .72;
      const gather = ease(t,0,.22)*(1-ease(t,.24,.49));
      const follow = ease(t, rush ? .29 : .36, .58) * (1 - ease(t, .68, .98));
      const finish = final && !clash ? ease(t,.64,.97) : 0;
      const lead = clash || warp ? 0 : (points[actor].x-midpoint);
      const pushIn = (final ? .225 : dramatic ? .17 : rush ? .035 : .065)*gather;
      const approach = rush ? .17 : route.pursuit ? .11 : .065;
      const push = powering ? intensity*(w<560 ? .115 : .23) : 0;
      const requested = 1 + push + strength*(pushIn + approach*focus +
        (route.reversal ? .068 : .025)*follow + .18*finish + .055*impact);
      const span = Math.abs(points[0].x-points[1].x);
      // Leave room below the HUD even when the camera catches a jump.
      const elevation = Math.max(0, points[0].alt, points[1].alt);
      const headroom = (floor - h * .205) / (size + elevation);
      zoom = Math.min(requested, Math.max(1, headroom), Math.max(1, w / (span + framing)));
      const track = (w*.5-midpoint)*focus*(rush ? .7 : .28);
      const bias = lead * ((dramatic ? -.5 : -.27) * gather + .42 * follow - .45 * finish);
      const center = (w*.5-midpoint)*finish*.55;
      const room = Math.max(0,(w-(span+framing)*zoom)*.5);
      const offset = w*.5-midpoint;
      const direction = clash ? 0 : Math.sign(points[1-actor].x-points[actor].x);
      shake = direction * strength * impact * (2+route.force*6) * Math.cos(after*31);
      const subject = powering && !clash ? points[e.transformed[0]].x : midpoint;
      const desired = strength*(track+bias+center)+shake + (w*.5-subject)*.55*intensity;
      const limit = w*(.036 + .65*(zoom-1));
      pan = Math.max(offset-room, Math.min(offset+room, Math.max(-limit,Math.min(limit,desired))));
      // The backdrop has 2% overscan. Clamp travel to the visible crop.
      const scale = 1 + (zoom - 1) * .74;
      const crop = (.52 * scale - .5);
      const drift = pan * (rush ? .58 : .37);
      const cameraX = Math.max(-w * crop, Math.min(w * crop, drift));
      const cameraY = Math.min(h * crop, elevation * .26 + impact * size * .016);
      landscape.style.transform = `translate3d(${cameraX}px,${cameraY}px,0) scale(${scale})`;
    }
    // In performance mode retire the nearly transparent burst early. Keep
    // updating the rigs and HUD at display rate throughout the recovery.
    if ((!level || trimExtras()) && light.style.opacity !== "0") light.style.opacity = "0";
    const resting = !powering && !level && (t > .83 || (rush && !kind && t < first && slip));
    if (!resting || !canvasClean) ctx.clearRect(0, 0, w, h);
    canvasClean = resting;
    for (const [i, p] of points.entries()) {
      const fighter = fighters[i];
      const special = p.attacking && kind ? specialPose(kind, t) : undefined;
      if (special === undefined) {
        if (fighter.hasAttribute("data-frame")) delete fighter.dataset.frame;
      } else if (fighter.dataset.frame !== String(special))
        fighter.dataset.frame = special;
      if (p.motion) {
        if (fighter.dataset.motion !== p.motion)
          fighter.dataset.motion = p.motion;
      } else if (fighter.hasAttribute("data-motion"))
        delete fighter.dataset.motion;
      const pose = p.hurt
        ? "hurt"
        : p.attacking && t > 0.215 && t < 0.79
          ? rush
            ? "punch"
            : "blast"
          : "guard";
      if (fighter.dataset.pose !== pose) fighter.dataset.pose = pose;
      if (!fighter.classList.contains("posed")) fighter.firstElementChild.poseAvatar?.(p.motion || pose);
      const baseline = w * (i ? 0.71 : 0.29);
      p.x = (p.x - midpoint) * zoom + midpoint + pan;
      const fall = final && p.hurt ? ease(t, .72, .985) : 0;
      // Let the knees absorb a dip without sinking the boots into the ground.
      if (fighter.drawBody && !p.hidden) {
        p.lift = ease(p.alt/size,0,.28);
        p.compression = Math.max(0,-p.alt/size)*240*(1-fall);
        p.alt += p.compression*size/240;
      }
      p.alt *= zoom;
      p.y = floor - size * .63 * zoom - p.alt;
      // While airborne, rotate about the torso. Move the pivot back to the
      // feet on landing. A KO falls onto the floor within the camera crop.
      const pivot = size * zoom * (fall * .42 + (1 - fall) * .34 * clamp(p.alt / (size * .18)));
      if (fighter.drawBody && !p.hidden) {
        const power = powering && e.transformed.includes(i) ? intensity : 0;
        let drawn = false;
        try {
          drawn = fighter.drawBody(p,e,t,route,final,power,detail);
        } catch {
          // A lost drawing context must never interrupt turn resolution.
          delete fighter.drawBody;
          delete p.nearHand;
          delete p.farHand;
        }
        fighter.classList.toggle("articulated",drawn);
        // The spine already carries the lean. Keep full rotation for a KO.
        if (drawn) p.tilt *= mix(.09+.29*p.lift,1,fall);
      }
      const radians = p.tilt * Math.PI / 180;
      const shiftX = pivot * Math.sin(radians);
      const shiftY = pivot * (1 - Math.cos(radians));
      // Project both wrists through the same camera and pivot as the body.
      if (p.nearHand) {
        const unit = size*zoom/240;
        for (const hand of [p.nearHand,p.farHand]) {
          const x = hand[0]*p.dir*unit, y = hand[1]*unit;
          hand[0] = p.x-shiftX+x*Math.cos(radians)-y*Math.sin(radians);
          hand[1] = floor-p.alt-shiftY+x*Math.sin(radians)+y*Math.cos(radians);
        }
      }
      const mirror = p.dir * (i ? -1 : 1);
      fighter.style.transform =
        "translate3d(" +
        (p.x - baseline - shiftX) +
        "px," +
        (-p.alt - shiftY + size * .10 * fall) +
        "px,0) rotate(" +
        p.tilt +
        "deg) scale(" +
        mirror * zoom +
        "," +
        zoom +
        ")";
      if ((fighter.style.opacity==="0")!==p.hidden) fighter.style.opacity = p.hidden ? "0" : "";
      if(level || !trails[i].hidden) trail(i,p,t,route);
      const shadow = shadows[i];
      const separation = clamp(p.alt / (size * zoom * .32));
      shadow.style.opacity = String(.96 - .66 * separation);
      const hideShadow = p.hidden;
      if (shadow.hidden !== hideShadow) shadow.hidden = hideShadow;
      shadow.style.transform =
        "translate3d(" +
        p.x +
        "px,0,0) translateX(-50%) scale(" +
        (zoom * (1 - .5 * separation)) +
        ")";
      marks[i].left = p.x / w;
      marks[i].top = Math.max(.24, (p.y - size * zoom * .32) / h);
      if (level && p.motion === "dash") {
        ctx.strokeStyle = colors[i] + "99";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let j = 0; j < level * 7; j++) {
          const sy = p.y + size * (0.05 + 0.42 * (((j * 13) % 19) / 19));
          ctx.moveTo(p.x - p.dir * size * 0.1, sy);
          ctx.lineTo(
            p.x - p.dir * size * (0.5 + 0.55 * (((j * 17) % 23) / 23)),
            sy + size * 0.08,
          );
        }
        ctx.stroke();
      }
      if (level && p.motion === "launch") {
        ctx.fillStyle = "#ffe7bb88";
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const phase = (t * 6 + k * 0.39) % 1;
          const sx = p.x + (k % 2 ? 1 : -1) * size * (0.12 + phase * 0.41);
          const sy = floor - size * 0.075 * Math.sin(phase * Math.PI);
          ctx.moveTo(sx, sy);
          ctx.arc(sx, sy, 1 + (1 - phase) * size * 0.015, 0, tau);
        }
        ctx.fill();
      }
    }
    // Composite a fixed vignette instead of rasterising a full canvas gradient.
    const dim=powering ? intensity*(detail ? .78 : .44) : dramatic && !trimExtras() ? Math.round(20*(.37*focus + .08*impact))/20 : 0;
    if(lastShade!==dim){shade.style.opacity=String(dim);lastShade=dim;}
    if (powering) {
      light.style.opacity = "0";
      for (const i of e.transformed) {
        const p = points[i];
        drawAscension(p.x, floor-p.alt, size*zoom, ascent, intensity, detail);
      }
      return;
    }
    if (resting) return;
    const victim = points[1 - actor];
    const target = clash ? w * 0.5 : victim.x;
    const targetY = clash ? (points[0].y + points[1].y) / 2 : victim.y;
    const reachSize = size * zoom;
    // Pool a single soft light behind the cast. It tracks the projectile
    // before contact and briefly illuminates the ground on impact.
    if (level && !trimExtras()) {
      const source = points[actor];
      const brightness = t < .55
        ? (wave ? .46 : .21) * charge * (source.hidden ? 0 : 1)
        : (final ? .92 : .66) * (1-after)**2;
      const x = clash ? w/2 : mix(source.x + source.dir*reachSize*.27,target,strike);
      const y = mix(source.y,targetY,strike);
      light.style.color = color;
      light.style.opacity = String(Math.round(brightness*32)/32);
      light.style.transform = "translate3d("+x+"px,"+y+"px,0) translate(-50%,-50%) scale("+
        (.6 + .42*charge + .45*impact + (final ? .32 : 0))+")";
    }
    for (const [i, p] of points.entries()) {
      if (!p.attacking) continue;
      if (warp && p.hidden) {
        streaks(p.x, p.y, size, color, t);
        continue;
      }
      const hand = p.x + p.dir * reachSize * .3;
      const gap = target - hand;
      // Rotate the projectile plane about the firing hand to follow airborne targets.
      const aim = !rush && kind !== "spirit" && t >= 0.29 && Math.abs(gap) > 1;
      const reach = aim
        ? hand + p.dir * Math.hypot(gap, targetY - p.y)
        : target;
      if (aim) {
        ctx.save();
        ctx.translate(hand, p.y);
        ctx.rotate(Math.atan((targetY - p.y) / gap));
        ctx.translate(-hand, -p.y);
      }
      if (kind)
        signature(kind, t, p.x, p.dir, reach, p.y, charge, strike, color, reachSize, p);
      else {
        if (t < 0.55)
          glow(
            hand,
            p.y,
            Math.max(1, charge * size * (wave ? 0.36 : 0.18)),
            colors[i],
          );
        if (!rush && !wave && !clash && t > 0.29 && t < 0.59) {
          const tip = mix(hand, reach, strike);
          beam(mix(tip, hand, 0.27), tip, p.y, size * 0.034, colors[i], t);
          orb(tip, p.y, size * 0.066, colors[i], t);
        } else if (!rush && (wave || clash) && t > 0.29 && t < 0.78) {
          const tip = mix(hand, reach, strike);
          const radius = Math.max(
            1,
            size * (wave ? 0.15 : 0.045) * (1 - ramp(t, 0.56, 0.78)),
          );
          beam(
            wave || clash ? hand : mix(tip, hand, 0.34),
            tip,
            p.y,
            radius,
            colors[i],
            t,
          );
          glow(tip, p.y, radius * 2.1, colors[i]);
        }
      }
      if (aim) ctx.restore();
    }
    if (rush && t<.55) {
      const beat = t>=second ? second : first;
      const phase = ramp(t,beat,beat+.082);
      if (t>=beat && phase<1 && !(slip && beat===first)) {
        const guardX = target + victim.dir * reachSize * .205;
        const guardY = targetY + size*(beat===first ? .055:-.045);
        ctx.save();
        ctx.globalAlpha = 1-phase;
        ctx.strokeStyle = beat===first ? "#fff3ad" : "#adf7ff";
        ctx.lineWidth = Math.max(2,size*.022*(1-phase));
        ctx.beginPath();
        const angle = victim.dir===1 ? 0 : Math.PI;
        ctx.arc(guardX-victim.dir*size*.12,guardY,size*(.14+.12*phase),angle-1.13,angle+1.13);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (level) {
      // Anchor debris to the landing point on the ground, even during a skid.
      const project = x => (x * w - midpoint) * zoom + midpoint + pan;
      const phase = ramp(t, route.landing, 1);
      for (let i = 0; i < 2; i++) {
        if (!clash && i === actor) continue;
        const landingX = mix(route.contact[i], route.end[i], .84);
        groundReaction(project(landingX), phase, final ? 1.55 : wave ? 1.2 : .8, points[i].dir);
      }
      if (rush) groundReaction(project(route.start[actor]), ramp(t, .12, .36), .62);
    }
    if (level && t > route.landing && !clash) {
      const phase = ease(t, route.landing, 1);
      const radius = size * (0.08 + 0.62 * phase);
      ctx.save();
      ctx.globalAlpha = 0.75 * (1 - phase);
      // Tiles lift on the tournament floor. Other stages shed dust or spray.
      if (stage===2 && (final || e.superHit)) {
        ctx.fillStyle=dust;
        for(let j=-2;j<=2;j++){
          const lift=size*(.06+.03*Math.abs(j))*4*phase*(1-phase);
          ctx.fillRect(target+j*radius*.56,floor-lift,size*.044,size*.019);
        }
      }
      ctx.strokeStyle = dust;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(target, floor, radius, radius * 0.12, 0, 0, tau);
      if (stage===1) {
        ctx.moveTo(target+radius*.65,floor);
        ctx.ellipse(target,floor,radius*.65,radius*.078,0,0,tau);
      } else if (stage===3 || stage===0) {
        for(let j=0;j<6;j++) {
          const d=j%2 ? -1 : 1;
          ctx.moveTo(target,floor);
          ctx.lineTo(target+d*radius*.43,floor+(j-2)*radius*.05);
          ctx.lineTo(target+d*radius*.58,floor+(j-3)*radius*.04);
          ctx.lineTo(target+d*radius*(.85+j*.07),floor+(j-2)*radius*.07);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
    if (t >= 0.55)
      burst(
        target,
        targetY,
        after,
        color,
        Math.min(1.35, size / 270) * (wave ? 1.25 : 1) * (final ? 1.3 : 1),
      );
  }

  return {
    frame,
    marks,
    reset,
    destroy() {
      bounds.disconnect();
      observer.disconnect();
      shade.remove();
      light.remove();
      arena.classList.remove("power-shot");
      canvas.remove();
      shadows.forEach((shadow) => shadow.remove());
      trails.forEach((ghost) => ghost.remove());
    },
  };
}
