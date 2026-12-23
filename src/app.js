(() => {
  "use strict";
  const root = document.getElementById("app"),
    S = {
      rows: [],
      motion: true,
      profiles: [],
      mode: "Dokkan",
      typeAdv: true,
      evolution: false,
      rarity: "All rarities",
      variant: "All variants",
      pick: [null, null],
      slot: 0,
      page: "roster",
      search: "",
      series: "All series",
      saga: "All sagas",
      limit: 48,
      stage: 0,
      speed: 1,
      history: [],
      timer: null,
      paused: false,
      index: 0,
    };
  const E = (tag, cls, text, parent) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    if (parent) parent.append(n);
    return n;
  };
  const button = (text, fn, parent, cls = "btn") => {
    let b = E("button", cls, text, parent);
    b.type = "button";
    b.onclick = fn;
    return b;
  };
  const activeAnimations = new Set(),
    effectTimers = new Set();
  const canMove = () => S.motion && !reduced.matches;
  function later(fn, ms) {
    let id = setTimeout(() => {
      effectTimers.delete(id);
      fn();
    }, ms);
    effectTimers.add(id);
    return id;
  }
  function animateNode(node, frames, opts) {
    if (!canMove() || !node || typeof node.animate !== "function") return null;
    let a = node.animate(frames, opts);
    activeAnimations.add(a);
    const done = () => activeAnimations.delete(a);
    a.onfinish = done;
    a.oncancel = done;
    return a;
  }
  function clearEffects() {
    clock = null;
    S.replaying = null;
    S.lineupObserver?.disconnect();
    S.lineupObserver = null;
    S.releaseChart?.();
    S.releaseChart = null;
    scene?.destroy();
    scene = null;
    for (const key of [
      "arena",
      "fighters",
      "cut",
      "grid",
      "count",
      "more",
      "log",
      "result",
      "banner",
      "move",
      "bars",
      "trails",
      "hpt",
      "meters",
      "start",
      "pause",
      "skip",
      "expand",
      "round",
    ]) {
      S[key] = null;
    }
    effectTimers.forEach(clearTimeout);
    effectTimers.clear();
    activeAnimations.forEach((a) => a.cancel());
    activeAnimations.clear();
    document.body.style.overflow = "";
    S.peek = null;
    S.expanded = false;
  }
  function popClose(node, after) {
    if (!node || node.classList.contains("closing")) return;
    node.classList.add("closing");
    const remove = () => {
      node.remove();
      if (after) after();
    };
    if (canMove()) later(remove, 180);
    else remove();
  }
  function hidePeek() {
    if (S.peek) {
      let old = S.peek;
      S.peek = null;
      popClose(old);
    }
  }
  function quickPeek(r, anchor) {
    hidePeek();
    const p = E("aside", "peek-card", undefined, root);
    S.peek = p;
    p.setAttribute("aria-hidden", "true");
    portrait(r, p, "peek-art");
    const t = E("div", "peek-content", undefined, p);
    E("small", "eyebrow", r.mode + " / QUICK LOOK", t);
    E("b", "peek-name", r.name, t);
    E("p", "", r.title, t);
    if (r.mode === "Saga Power") E("strong", "", fmt(r.power) + " POWER", t);
    else
      E(
        "strong",
        "",
        `HP ${fmt(r.hp)} · ATK ${fmt(r.atk)}${r.def === null ? "" : " · DEF " + fmt(r.def)}`,
        t,
      );
    if (r.superAttack) E("p", "peek-super", r.superAttack, t);
    E("small", "", r.basis, t);
    const rect = anchor.getBoundingClientRect(),
      w = Math.min(350, window.innerWidth - 24),
      h = 220;
    p.style.width = w + "px";
    p.style.left =
      Math.max(12, Math.min(rect.left, window.innerWidth - w - 12)) + "px";
    p.style.top =
      Math.max(12, Math.min(rect.top - h - 10, window.innerHeight - h - 12)) +
      "px";
  }
  function attachPeek(card, r, index) {
    card.style.setProperty("--card-delay", Math.min(index, 11) * 22 + "ms");
    let pending = null;
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      pending = later(() => {
        if (card.isConnected) quickPeek(r, card);
      }, 200);
    });
    const leave = () => {
      clearTimeout(pending);
      effectTimers.delete(pending);
      hidePeek();
    };
    card.addEventListener("pointerleave", leave);
    card.addEventListener("focus", () => {
      if (card.matches(":focus-visible")) quickPeek(r, card);
    });
    card.addEventListener("blur", leave);
    card.addEventListener("pointermove", (e) => {
      if (!canMove()) return;
      const b = card.getBoundingClientRect();
      card.style.setProperty(
        "--tilt-x",
        ((e.clientY - b.top) / Math.max(1, b.height) - 0.5) * -5 + "deg",
      );
      card.style.setProperty(
        "--tilt-y",
        ((e.clientX - b.left) / Math.max(1, b.width) - 0.5) * 7 + "deg",
      );
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  }
  function motionControls(parent) {
    const b = button(
      canMove() ? "MOTION ON" : "MOTION OFF",
      () => {
        S.motion = !S.motion;
        applyQuality();
        if (!S.motion) {
          activeAnimations.forEach((a) => a.cancel());
          activeAnimations.clear();
        }
        b.textContent = S.motion ? "MOTION ON" : "MOTION OFF";
        b.setAttribute("aria-pressed", String(S.motion));
      },
      parent,
      "motion-toggle",
    );
    b.setAttribute("aria-pressed", String(S.motion));
    b.setAttribute("aria-label", "Motion");
    b.title = "Toggle decorative character and interface animations";
  }
  // A single playhead drives the impact, HUD and log. Pausing preserves sub-turn time.
  let scene,
    clock,
    frameId,
    lastFrame,
    debt = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lowDevice =
    navigator.connection?.saveData || navigator.hardwareConcurrency <= 4;
  let trimExtras = false;
  let autoLevel = lowDevice ? 0 : 1;
  S.quality = "Auto";
  const quality = () =>
    S.quality === "Auto"
      ? autoLevel
      : ["Performance", "Balanced", "Cinematic"].indexOf(S.quality);

  function applyQuality() {
    root.dataset.quality = ["performance", "balanced", "cinematic"][quality()];
    root.classList.toggle("motion-off", !canMove());
    const toggle = root.querySelector(".motion-toggle");
    if (toggle) {
      toggle.disabled = reduced.matches;
      toggle.textContent = canMove() ? "MOTION ON" : "MOTION OFF";
      toggle.setAttribute("aria-pressed", String(canMove()));
      toggle.title = reduced.matches
        ? "Reduced motion enabled in system settings"
        : "Toggle animations";
    }
    if (!canMove()) {
      scene?.reset();
      S.cut?.classList.add("hidden");
      if (clock?.pending) completeEvolution();
      activeAnimations.forEach(a => a.cancel());
    }
  }
  reduced.addEventListener("change", applyQuality);
  function stop() {
    cancelAnimationFrame(frameId);
    lastFrame = null;
  }
  function schedule() {
    stop();
    if (clock && !S.paused && !document.hidden)
      frameId = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", schedule);

  function tick(now) {
    const dt = lastFrame == null ? 0 : now - lastFrame;
    lastFrame = now;
    // Count missed refresh intervals. Intermittent dropped frames should
    // also trigger a step down. Ignore suspensions and isolated long tasks.
    if (!trimExtras && (S.quality === "Cinematic" || (S.quality === "Auto" && autoLevel > 0)) && dt > 0 && dt < 100 && canMove()) {
      debt = Math.max(0, debt + (dt > 23 ? Math.min(2, Math.round(dt / 16.67) - 1) : -0.06));
      if (debt >= 3.5) {
        if (S.quality === "Cinematic") trimExtras = true;
        else autoLevel--;
        debt = 0;
        applyQuality();
      }
    }
    clock.time += Math.min(80, dt) * S.speed;
    const event = S.match.events[clock.turn];
    const final = clock.turn === S.match.events.length - 1;
    const knockout = final && event.hp.includes(0);
    // Extra presentation time comes after recovery, never inside a damage step.
    if (clock.charging) {
      const progress = Math.min(1, clock.time / 1520);
      if (progress >= .54 && !clock.revealed) revealEvolution();
      if (clock.revealed) {
        const fade = Math.min(1,(progress-.54)*9);
        S.move.style.opacity = String(.54+.46*fade);
        clock.statLine.style.transform = "translateY("+((1-fade)*5)+"px)";
      }
      scene?.frame(event, 1, false, S.match.events, progress);
      if (progress >= 1) completeEvolution();
      frameId = requestAnimationFrame(tick);
      return;
    }
    const { windup, travel, recovery } = event.staging;
    // Map elapsed milliseconds to the atlas drawing keys. All media use
    // the same contact instant, even if the frame crosses it at 4x speed.
    const contact = windup + travel;
    const elapsed = clock.time;
    const hit = elapsed >= contact;
    const cinematic = knockout && canMove() && S.speed === 1;
    const hold = cinematic ? 355 : event.staging.hold;
    const release = Math.min(1, Math.max(0, elapsed - contact - hold) / recovery);
    const t = !hit
      ? elapsed < windup
        ? .29 * elapsed / windup
        : .29 + .26 * (elapsed - windup) / travel
      : .55 + .45 * (cinematic ? release ** 1.55 : release);
    if (clock.turn === 0 && t > 0.23 && S.banner.textContent === "FIGHT!")
      S.banner.textContent = "";
    if (!clock.cued) {
      clock.cued = true;
      S.round.textContent = String(event.turn).padStart(2, "0");
      S.move.textContent = event.move.toUpperCase();
      if (
        event.superHit &&
        canMove() &&
        quality() > 0 &&
        event.attacker !== 2
      ) {
        S.cut.replaceChildren();
        portrait((event.forms || S.pick)[event.attacker], S.cut, "cutin-art");
        E("strong", "", event.move, S.cut);
        S.cut.classList.remove("hidden");
      }
    }
    if (!clock.cutDone && t > (event.technique ? 0.16 : 0.32)) {
      clock.cutDone = true;
      S.cut.classList.add("hidden");
    }
    // Draw contact once, then keep that frame while the knockout caption lands.
    const frozen = cinematic && hit && release === 0 && S.index > clock.turn;
    if (!frozen && canMove()) scene?.frame(event, t, knockout, S.match.events);
    if (hit && S.index === clock.turn) {
      step(true);
      if (final) {
        S.banner.textContent = S.match.winner === null ? "DRAW" : "K.O.!";
        S.arena.classList.add("decided");
        if (cinematic) S.arena.classList.add("impact-stop");
      }
    }
    if (t >= 1) {
      if (final) {
        S.arena.classList.add("played");
        finish();
        return;
      }
      if (clock.pending) {
        clock.charging = true;
        clock.time = 0;
        S.arena.dataset.ascension = "gather";
        S.move.textContent = event.transformed.map(i => S.pick[i].name).join(" + ") + " · ENERGY FULL";
      } else clock = { turn: S.index, time: 0 };
    }
    frameId = requestAnimationFrame(tick);
  }

  // The row order matches each four-column atlas. Load only sheets used in this match.
  const rosterPoses = new Map();
  for (const [sheet, names] of Object.entries({
    allies: ["Gotenks","Android 18","Tenshinhan","Yamcha"],
    veterans: ["Bardock","Android 17","Master Roshi","Android 16"],
    celestials: ["Kaio del norte (Kaito)", "Marcarita", "Android 15", "Zeno"],
    frontiers: ["Janemba", "Bulma", "Chi-Chi", "Ginyu"],
    invaders: ["Whis", "Raditz", "Android 13", "Zarbon"],
    champions: ["Mr. Satan", "Android 19", "Kibito", "Dodoria"],
    guardians: ["Nail", "Babidi", "Android 20 (Dr. Gero)", "Launch"],
    cosmos: ["Toppo", "Dende", "Dyspo", "Android 14"],
    heroes: ["Piccolo", "Gohan", "Freezer", "Celula"],
    rivals: ["Bills", "Jiren", "Gogeta", "Vegetto"],
    legends: ["Krillin", "Trunks", "Majin Buu", "Broly"],
  }))
    names.forEach((name, row) => rosterPoses.set(name, { sheet, row }));

  function golden(r) {
    return /^(super saiyan (goku|vegeta)( \(angel\))?|(goku|vegeta) \((mssj|ssj)\))$/i.test(r.name);
  }
  function beginScene(arena) {
    const group = E("div", "cast", undefined, arena);
    const sheets = new Map();
    function decode(src) {
      if (!sheets.has(src)) {
        const image = new Image();
        image.src = src;
        sheets.set(src,image.decode());
      }
      return sheets.get(src);
    }
    if (S.match.evolution) decode("assets/gold.webp").catch(()=>{});
    const poses = new Image();
    poses.decoding = "async";
    if (S.pick.some((r) => !golden(r) && ["Goku", "Vegeta"].includes(profileFor(r)?.name))) {
      poses.src = "assets/poses.webp";
      const mobility = new Image();
      mobility.src = "assets/mobility.webp";
      mobility
        .decode()
        .then(() => {
          if (arena.isConnected) arena.classList.add("mobility-ready");
        })
        .catch(() => {}); // Base poses and movement work without the extra frames.
    }
    S.fighters = S.pick.map((record, i) => {
      const rig = E("div", "rig rig" + i, undefined, group);
      const art = svgEl(
        "svg",
        { viewBox: "-150 -310 300 350", "aria-hidden": "true" },
        rig,
      );
      const name = profileFor(record)?.name;
      rig.dataset.build = ["Broly","Jiren","Majin Buu","Android 16","Dodoria","Toppo"].includes(name) ? "heavy"
        : ["Gotenks","Dyspo","Krillin","Trunks","Android 17","Vegeta"].includes(name) ? "quick"
        : ["Bills","Whis","Freezer","Piccolo","Zeno","Marcarita"].includes(name) ? "air" : "balanced";
      // A repeatable movement style for every roster entry, including fallback art.
      const identity = name || record.name;
      rig.dataset.style =
        [...identity].reduce((n, c) => n + c.charCodeAt(0), 0) % 3;
      if (golden(record)) {
        decode("assets/gold.webp").then(() => {
          if (!rig.isConnected) return;
          E("div","pose golden " + name,undefined,rig).setAttribute("aria-hidden","true");
          rig.classList.add("posed");
          arena.classList.add("mobility-ready","techniques-ready");
        }).catch(()=>{});
      } else if (name === "Goku" || name === "Vegeta") {
        poses
          .decode()
          .then(() => {
            if (!rig.isConnected) return;
            const pose = E("div", "pose " + name, undefined, rig);
            if (rig.dataset.evolved) pose.classList.add("golden");
            pose.setAttribute("aria-hidden", "true");
            rig.classList.add("posed");
          })
          .catch(() => {}); // The base image remains visible if decoding fails.
      }
      const entry = rosterPoses.get(name);
      if (entry) {
        const src = "assets/" + entry.sheet + ".webp";
        const travel = "assets/" + entry.sheet + "-run.webp";
        decode(travel).then(() => {
          if (!rig.isConnected) return;
          rig.style.setProperty("--travel","url(" + new URL(travel,document.baseURI).href + ")");
          rig.classList.add("mobile-rig");
        }).catch(()=>{});
        decode(src)
          .then(() => {
            if (!rig.isConnected) return;
            const pose = E("div", "pose roster-pose", undefined, rig);
            pose.setAttribute("aria-hidden", "true");
            pose.style.backgroundImage = "url(" + src + ")";
            pose.style.backgroundPositionY = (entry.row * 100) / 3 + "%";
            rig.classList.add("posed", "roster-rig");
          })
          .catch(() => {}); // Keep the base artwork on decode failure.
      }
      const sprite = fighter(art, record, i);
      sprite.setAttribute("transform", i ? "scale(-1 1)" : "");
      return rig;
    });
    if (S.match.events.some((e) => e.technique && !golden(S.pick[e.attacker]))) {
      const art = new Image();
      art.src = "assets/techniques.webp";
      art
        .decode()
        .then(() => {
          if (arena.isConnected) arena.classList.add("techniques-ready");
        })
        .catch(() => {}); // Keep the original poses if optional art fails.
    }
    import("./director.js?v=21")
      .then((module) => {
        if (arena.isConnected && !S.finished)
          scene = module.director(arena, S.fighters, quality, () => trimExtras);
      })
      .catch(() => {
        if (arena.isConnected)
          toast("Effects unavailable. Combat and stats are still active.");
      });
  }

  function startBattle() {
    if (S.finished) {
      battleScreenReset();
      return;
    }
    if (clock) return;
    S.main
      .querySelectorAll(".opening-moves select,.evo-switch button")
      .forEach((input) => (input.disabled = true));
    const rules = S.main.querySelector(".type-toggle input");
    if (rules) rules.disabled = true;
    S.start.disabled = true;
    S.pause.disabled = false;
    S.arena.classList.add("fight-running");
    S.pause.focus({ preventScroll: true });
    S.banner.textContent = "FIGHT!";
    S.log.replaceChildren();
    debt = 0;
    trimExtras = false;
    clock = { turn: 0, time: 0 };
    schedule();
  }

  function hitFeedback(e) {
    if (!canMove()) return;
    const targets = e.attacker === 2 ? [0, 1] : [1 - e.attacker];
    for (const i of targets) {
      const label = E(
        "div",
        "hit-number hit" + i,
        "−" + exactStat.format(e.hpLost[i]) + " HP",
        S.arena,
      );
      const mark = scene?.marks[i];
      if (mark?.left) {
        label.style.left = mark.left * 100 + "%";
        label.style.top = mark.top * 100 + "%";
      }
      const anim = animateNode(
        label,
        [
          { opacity: 0, transform: "translate(-50%,20px) scale(.7)" },
          {
            opacity: 1,
            transform: "translate(-50%,0) scale(1.16)",
            offset: 0.18,
          },
          {
            opacity: 1,
            transform: "translate(-50%,-9px) scale(1)",
            offset: 0.62,
          },
          { opacity: 0, transform: "translate(-50%,-32px)" },
        ],
        { duration: 580 / S.speed },
      );
      if (anim)
        anim.finished.then(
          () => label.remove(),
          () => label.remove(),
        );
      else label.remove();
    }
  }

  function pauseVisuals(paused) {
    S.arena?.classList.toggle("is-paused", paused);
    activeAnimations.forEach((a) => {
      if (paused) a.pause();
      else a.play();
    });
    if (paused) S.previousBanner = S.banner.textContent;
    S.banner.textContent = paused ? "PAUSED" : S.previousBanner;
  }
  function toggleArena() {
    S.expanded = !S.expanded;
    root.classList.toggle("arena-expanded", S.expanded);
    document.body.style.overflow = S.expanded ? "hidden" : "";
    S.expand.textContent = S.expanded ? "↙ COLLAPSE ARENA" : "↗ EXPAND ARENA";
    S.expand.setAttribute("aria-pressed", String(S.expanded));
    root
      .querySelectorAll("header,footer,.mode-bar,.battle-below,.opening-moves,.evo-panel")
      .forEach((node) => {
        node.inert = S.expanded;
      });
  }

  const fmt = (n) =>
    n >= 1e15
      ? (n / 1e15).toFixed(2) + " Q"
      : n >= 1e12
        ? (n / 1e12).toFixed(2) + " T"
        : n >= 1e9
          ? (n / 1e9).toFixed(2) + " B"
          : n >= 1e6
            ? (n / 1e6).toFixed(2) + " M"
            : n >= 1e3
              ? (n / 1e3).toFixed(1) + " K"
              : n.toLocaleString();
  const modes = ["Dokkan", "Pettan", "Saga Power"];
  const pools = new Map();
  const pool = () => pools.get(S.mode) || [];
  const metric = (r) => (r.mode === "Saga Power" ? r.power : r.atk);
  const statLabel = () => (S.mode === "Saga Power" ? "POWER LEVEL" : "ATTACK");
  const stages = [
    {
      name: "Rocky Wasteland",
      sub: "A classic showdown beneath a burning sky",
      sky: "#9c4d25",
      ground: "#ae6633",
    },
    {
      name: "Planet Namek",
      sub: "Emerald skies. A battle beyond Earth.",
      sky: "#246b69",
      ground: "#68883f",
    },
    {
      name: "World Tournament",
      sub: "Step into the ring. Make your power count.",
      sky: "#287aac",
      ground: "#cbb783",
    },
    {
      name: "City Ruins",
      sub: "One final clash among the fallen towers",
      sky: "#273f4d",
      ground: "#535d62",
    },
  ];
  function normalize(n) {
    return String(n)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  const aliases = {
    hercule: "mr satan",
    "dr gero": "android 20 dr gero",
    "android 20": "android 20 dr gero",
    "king kai": "kaio del norte kaito",
    "captain ginyu": "ginyu",
    freezer: "frieza",
    freeza: "frieza",
    celula: "cell",
    bills: "beerus",
    vegetto: "vegito",
    tenshinhan: "tien",
    "majin buu": "buu",
  };
  function canon(n) {
    let v = normalize(n);
    return aliases[v] || v;
  }
  const profileCache = new Map();
  function profileFor(r) {
    if (!profileCache.has(r.name)) profileCache.set(r.name, matchProfile(r));
    return profileCache.get(r.name);
  }
  function matchProfile(r) {
    const name = canon(r.name);
    let exact = S.profiles.find((p) => p.canonical === name);
    if (exact) return exact;
    // A single portrait is misleading for teams and lookalikes.
    const subject = r.name.replace(/\([^)]*\)/g, " ");
    if (/&|\/|\band\b/i.test(subject) || /^(?:cell jrs?|baby (?:gohan|trunks|janemba)|clone|duplicate)\b/.test(name)) return null;
    // Absorption cards list the absorbed fighter in parentheses.
    if (/^majin buu \(/i.test(r.name))
      return S.profiles.find(p=>p.name==="Majin Buu");
    if (/^hercule \(/i.test(r.name))
      return S.profiles.find(p=>p.name==="Mr. Satan");
    if (
      /\b(?:goku black|king vegeta|baby vegeta|goku jr|vegeta jr)\b/.test(name)
    )
      return null;
    const subjectName = " " + name + " ";
    let hits = S.profiles.filter((p) =>
      subjectName.includes(" " + p.canonical + " "),
    );
    hits = hits.filter(
      (p) =>
        !hits.some((q) => q !== p && q.canonical.includes(p.canonical)),
    );
    return hits.length === 1 ? hits[0] : null;
  }
  function portrait(r, parent, cls = "portrait") {
    const prof = profileFor(typeof r === "string" ? { name: r } : r);
    if (prof && prof.asset) {
      if (["portrait", "archive-art", "peek-art"].includes(cls)) {
        const id = Number(prof.asset.split("/").pop().split(".")[0]);
        const thumb = E("span", cls + " thumb", undefined, parent);
        thumb.style.backgroundPosition =
          ((id % 8) * 100) / 7 + "% " + (Math.floor(id / 8) * 100) / 7 + "%";
        if (golden(r)) {
          thumb.style.backgroundImage = "url(assets/ss-"+prof.name+".webp)";
          thumb.style.backgroundPosition = "center top";
          thumb.style.backgroundSize = "contain";
        }
        thumb.setAttribute("aria-hidden", "true");
        return thumb;
      }
      const img = E("img", cls, undefined, parent);
      img.src = golden(r) ? "assets/ss-" + prof.name + ".webp" : prof.asset;
      img.alt = golden(r) ? r.name : prof.name + " base-character artwork";
      img.decoding = "async";
      if (cls === "hero-portrait") img.fetchPriority = "high";
      img.loading = cls === "hero-portrait" ? "eager" : "lazy";
      img.onerror = () => {
        img.style.display = "none";
        E("span", "art-fallback", "?", parent);
      };
      return img;
    }
    const a = E("div", cls + " silhouette", undefined, parent);
    a.textContent = (r.name || r)
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
    a.setAttribute("role", "img");
    a.setAttribute("aria-label", "Artwork unavailable for this character");
    return a;
  }
  function showProfile(r) {
    hidePeek();
    const previous = document.activeElement,
      p = profileFor(r),
      overlay = E("div", "profile-modal", undefined, root),
      box = E("section", "profile-box", undefined, overlay);
    const close = () =>
      popClose(overlay, () => {
        if (previous?.isConnected) previous.focus();
      });
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", r.name + " character details");
    button("CLOSE ×", close, box, "btn outline close-profile").focus();
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
      if (e.key === "Tab") {
        const items = [...box.querySelectorAll("button,[tabindex]")];
        if (items.length === 1) {
          e.preventDefault();
          items[0].focus();
        }
      }
    });
    portrait(r, box, "profile-art");
    E("div", "eyebrow", r.mode + " / CARD DETAILS", box);
    E("h2", "", r.name, box);
    E("p", "", r.title, box);
    E("p", "", r.basis, box);
    if (r.mode !== "Profile") {
      E("h3", "", "COMBAT STATS", box);
      E(
        "p",
        "",
        r.mode === "Saga Power"
          ? "Power level: " + r.power.toLocaleString()
          : `HP ${r.hp.toLocaleString()} · Attack ${r.atk.toLocaleString()} · Defense ${r.def === null ? "not supplied" : r.def.toLocaleString()} · Type ${r.element || "—"}`,
        box,
      );
    }
    if (rosterPoses.has(p?.name) || golden(r)) {
      E("h3","","BATTLE POSES",box);
      const strip = E("div","pose-strip","",box);
      const pack = rosterPoses.get(p.name);
      const row = pack ? pack.row : Number(p.name==="Vegeta");
      for (let i=0;i<8;i++) {
        const frame = E("div","","",strip);
        const move = i>=4;
        frame.title = ["Guard","Punch","Blast","Recoil","Launch","Dash","Rise","Block"][i];
        frame.style.backgroundImage = "url(assets/" + (pack ? pack.sheet+(move?"-run":"") : "gold") + ".webp)";
        frame.style.backgroundSize = pack ? "400% 400%" : "400% 600%";
        frame.style.backgroundPosition = (i%4)*100/3+"% "+(pack ? row*100/3 : (row+2*Number(move))*20)+"%";
      }
    }
    if (p && !golden(r) && canon(p.name)!==canon(r.name))
      E("p","proxy-note","Uses the base artwork for "+p.name+". Stats belong to the selected record.",box);
    const moves = fighterTechniques(r);
    if (moves) {
      E("h3", "", "ARENA TECHNIQUES", box);
      E("p", "", moves.map(([title]) => title).join(" · "), box);
    }
    if (r.superAttack) {
      E("h3", "", "SUPER ATTACK", box);
      E("p", "", r.superAttack, box);
    }
    if (r.passive) {
      E("h3", "", "PASSIVE / REFERENCE ONLY", box);
      E("p", "", r.passive, box);
    }
    if (r.transforms) {
      E("h3", "", "TRANSFORMATION / REFERENCE ONLY", box);
      E("p", "", r.transforms, box);
    }
    if (r.categories) {
      E("h3", "", "CATEGORIES", box);
      E("p", "", r.categories, box);
    }
    if (p) {
      E("h3", "", "CHARACTER PROFILE / " + p.name, box);
      E("p", "", p.race + " · " + p.affiliation, box);
      E(
        "p",
        "",
        `Profile Ki: ${p.ki} · Max Ki: ${p.maxKi} (original text; not used in combat)`,
        box,
      );
      E("small", "", "BACKGROUND / ORIGINAL SPANISH TEXT", box);
      E("p", "bio", p.description, box);
      E(
        "small",
        "",
        "Artwork depicts the base character, not necessarily the selected card form.",
        box,
      );
    } else
      E("p", "", "No unambiguous character profile matched this card.", box);
    overlay.onclick = (e) => {
      if (e.target === overlay) close();
    };
  }
  function changeMode(mode) {
    stop();
    S.evolution = false;
    S.mode = mode;
    S.slot = 0;
    S.savedOnly = false;
    S.series = "All series";
    S.saga = "All sagas";
    S.search = "";
    S.rarity = "All rarities";
    S.variant = "All variants";
    S.limit = 48;
    S.hp = null;
    S.pick = defaults();
    S.page = "roster";
    render();
    S.main.querySelector(".mode-tab.selected").focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  function defaults() {
    const rs = pool();
    let a = rs.find((r) => /^(super saiyan )?goku$/i.test(r.name)) || rs[0],
      b =
        rs.find((r) => /^(super saiyan )?vegeta$/i.test(r.name)) ||
        rs.find((r) => r.id !== a.id);
    return [a, b];
  }

  function error(err) {
    stop();
    root.textContent = "";
    E("h1", "", "Arena could not load", root);
    E("p", "error", err.message || String(err), root);
    button("Retry", () => location.reload(), root);
  }

  function shenronBanner(header) {
    const banner = E("div", "shenron-banner", undefined, header);
    banner.setAttribute("role", "img");
    banner.setAttribute(
      "aria-label",
      "Shenron, the emerald wish dragon, with blinking red eyes",
    );
    const svg = svgEl(
      "svg",
      { viewBox: "0 0 2172 724", class: "shenron-art", "aria-hidden": "true" },
      banner,
    );
    svgEl(
      "image",
      { href: "assets/banner.webp", width: 2172, height: 724 },
      svg,
    );
    const eyes = [
      {
        cx: 1009,
        cy: 350,
        rotation: 32,
        lid: "M974 316 Q1017 333 1049 375 Q1006 389 976 359Z",
      },
      {
        cx: 1168,
        cy: 350,
        rotation: -32,
        lid: "M1202 316 Q1157 333 1130 375 Q1177 389 1200 359Z",
      },
    ];
    eyes.forEach((eye, i) => {
      const g = svgEl("g", { class: "shenron-eye eye" + i }, svg);
      svgEl(
        "ellipse",
        {
          cx: eye.cx,
          cy: eye.cy,
          rx: 30,
          ry: 17,
          transform: `rotate(${eye.rotation},${eye.cx},${eye.cy})`,
          class: "shenron-eye-glow",
          fill: "#ff1028",
        },
        g,
      );
      svgEl(
        "path",
        {
          d: eye.lid,
          fill: "#214f13",
          stroke: "#0c270a",
          "stroke-width": 3,
          class: "shenron-eye-lid",
        },
        g,
      );
    });
  }

  function shell() {
    root.textContent = "";
    root.className =
      "arena-app glass-edition" + (S.motion ? "" : " motion-off");
    root.dataset.page = S.page;
    let ambience = E("div", "ambient-field", undefined, root);
    ambience.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 3; i++) E("span", "orb orb" + i, undefined, ambience);
    const header = E("header", "", undefined, root);
    shenronBanner(header);
    const brand = E("div", "brand", undefined, header);
    const constellation = E("div", "header-orbs", undefined, header);
    constellation.setAttribute("aria-hidden", "true");
    for (let i = 1; i <= 7; i++) {
      const orb = E("i", "", "", constellation);
      orb.style.top = 9 - (i - 4) ** 2 + "px";
      const centerStar = i === 1 || i === 5 || i === 7;
      if (centerStar) E("span", "", "", orb);
      const count = i - Number(centerStar);
      for (let j = 0; j < count; j++) {
        const star = E("span", "", "", orb);
        const angle = (j * 360 / count) + (count === 4 || count === 2 ? 45 : 0);
        star.style.transform = "rotate(" + angle + "deg) translateY(-120%) rotate(" + -angle + "deg)";
      }
      orb.style.setProperty("--orbit", i);
    }
    const title = E("div", "", undefined, brand);
    const franchise = E("span", "franchise", "DRAGON BALL ", title);
    E("b", "", "Z", franchise);
    E("h1", "", "BATTLEVERSE", title);
    E("small", "", "BATTLE SIMULATOR • COMBAT ANALYTICS", title);
    let nav = E("nav");
    [
      ["roster", "01  FIGHTERS"],
      ["stages", "02  STAGE"],
      ["battle", "03  BATTLE"],
      ["intel", "04  SCOUTER"],
    ].forEach(([id, label]) =>
      button(
        label,
        () => go(id),
        nav,
        "nav " + (S.page === id ? "active" : ""),
      ),
    );
    E(
      "span",
      "live",
      S.rows.length
        ? "● " + S.rows.length.toLocaleString() + " BATTLE RECORDS"
        : "CONNECTING…",
      header,
    );
    S.main = E("main", "", undefined, root);
    {
      const bar = E("div", "mode-bar", undefined, S.main);
      bar.append(nav);
      const systems = E("div", "systems", undefined, bar);
      systems.setAttribute("role", "group");
      systems.setAttribute("aria-label", "Battle system");
      modes.forEach((m) =>
        button(
          m,
          () => {
            if (m !== S.mode) changeMode(m);
          },
          systems,
          "mode-tab " + (S.mode === m ? "selected" : ""),
        ),
      );
      E(
        "small",
        "",
        S.mode === "Dokkan"
          ? "HP + ATTACK + DEFENSE"
          : S.mode === "Pettan"
            ? "HP + ATTACK"
            : "ORIGINAL SAGA POWER LEVELS",
        bar,
      );
    }
    motionControls(header);
    applyQuality();
    nav.querySelector(".active")?.setAttribute("aria-current", "page");
    S.main
      .querySelectorAll(".mode-tab")
      .forEach((tab) =>
        tab.setAttribute(
          "aria-pressed",
          String(tab.classList.contains("selected")),
        ),
      );
    if (!S.rows.length) {
      nav.inert = true;
      S.main.querySelector(".mode-bar").inert = true;
    }
    let foot = E("footer", "", undefined, root);
    if (S.page === "roster" && window.playIntro) {
      button("↻ REPLAY INTRO", window.playIntro, foot, "btn outline replay-intro");
    }
    const credits = E("details", "credits", undefined, foot);
    E("summary", "", "Credits & acknowledgements", credits);
    const panel = E("div", "credit-panel", undefined, credits);
    function credit(title) {
      const line = E("p", "", undefined, panel);
      E("strong", "", title, line);
      return line;
    }
    function link(line, title, href) {
      const anchor = E("a", "", title, line);
      anchor.href = href;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }
    credit("Original franchise").append("Dragon Ball Z · Akira Toriyama, Shueisha & Toei Animation");
    const intro = credit("Cinematic intro");
    intro.append("@insertitle99 & @zegidesignai · Created with ");
    link(intro, "Higgsfield AI", "https://higgsfield.ai/");
    intro.append(" · ");
    link(intro, "Source video", "https://www.youtube.com/shorts/eCMpv-Co2PQ");
    const music = credit("Music");
    music.append("Firestarter (Empirion Mix) · ");
    link(music, "The Prodigy", "https://www.youtube.com/@theprodigy");
    music.append(" · Remixed by Empirion");
    E("p", "", "BATTLEVERSE is an independent, non-commercial fan project for education, data visualisation and portfolio use. All characters, artwork, music and trademarks belong to their respective owners. The project has no affiliation with or endorsement from the rights holders.", panel);
    if (!S.rows.length) foot.style.visibility = "hidden";
    E(
      "span",
      "",
      "SOURCES / Dokkan · Pettan · Saga power · Character profiles / Bundled data snapshot",
      foot,
    );
    E(
      "span",
      "",
      S.loaded
        ? "Loaded " + S.loaded + " · Fan-made power simulation"
        : "Loading battle data…",
      foot,
    );
  }
  function go(page) {
    if (S.page === page) return;
    if (page === "battle" && !S.pick.every(Boolean)) {
      S.page = "roster";
      render();
      toast("Choose a fighter for both sides first.");
      return;
    }
    if (S.page === "battle") stop();
    S.page = page;
    render();
    S.main.querySelector(".nav.active").focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  function toast(t) {
    const n = E("div", "toast", t, root);
    n.setAttribute("role","status");
    setTimeout(() => n.remove(), 3000);
  }
  function render() {
    stop();
    clearEffects();
    shell();
    if (!S.rows.length) {
      S.main.setAttribute("aria-busy", "true");
      const ghost = E("div", "selection-hero skeleton", undefined, S.main);
      E("div", "fighter-panel", undefined, ghost);
      E("p", "loading", "Loading fighters…", ghost);
      E("div", "fighter-panel", undefined, ghost);
      return;
    }
    ({ roster, stages: stageScreen, battle: battleScreen, intel: loadCharts })[
      S.page
    ]();
  }
  async function loadCharts() {
    const page = S.main;
    const pending = E("p", "loading", "Loading match analysis…", page);
    try {
      const [, analysis] = await Promise.all([
        window.d3 || import("./d3.min.js"),
        import("./analysis.js?v=23"),
      ]);
      if (!page.isConnected) return;
      pending.remove();
      intel(analysis);
      page.querySelectorAll(".power-chart rect").forEach((bar, i) => {
        const id = S.pick[i % 2].id;
        bar.dataset.record = id;
        animateNode(bar, [{ opacity: 0.25 }, { opacity: 1 }], {
          duration: 280,
          delay: i * 32,
          fill: "backwards",
        });
      });
    } catch (error) {
      if (page.isConnected)
        E("p", "error", "Analysis unavailable. Reload to retry.", page);
      console.error(error);
    }
  }
  // Keep the active corner and the next action reachable deep in the grid.
  function syncDock() {
    S.main.querySelectorAll(".lineup-slot").forEach((item, i) => {
      const r = S.pick[i];
      item.querySelector("b").textContent = r.name;
      item.title = r.name + " / " + r.title + " / " + r.basis;
      item.setAttribute("aria-pressed", String(i === S.slot));
    });
  }
  function lineupDock(hero) {
    const dock = E("div", "lineup-dock", "", S.main);
    dock.hidden = true;
    S.pick.forEach((r, i) => {
      const slot = button(
        "",
        () => {
          S.slot = i;
          refreshLineup();
          slot.focus({ preventScroll: true });
        },
        dock,
        "lineup-slot",
      );
      E("small", "", "P" + (i + 1), slot);
      E("b", "", r.name, slot);
    });
    button("STAGE →", () => go("stages"), dock, "btn primary");
    syncDock();
    S.lineupObserver = new IntersectionObserver(([entry]) => {
      dock.hidden = entry.isIntersecting || entry.boundingClientRect.bottom > 0;
    });
    S.lineupObserver.observe(hero);
  }
  function refreshLineup() {
    syncDock();
    const hero = S.main.querySelector(".selection-hero");
    const old = hero.querySelectorAll(".fighter-panel");
    old.forEach((node, i) => {
      const holder = document.createDocumentFragment();
      panelFighter(S.pick[i], i, holder);
      node.replaceWith(holder);
    });
    S.main.querySelector(".section-heading span").textContent =
      "Picking for P" + (S.slot + 1);
    for (const card of S.grid.querySelectorAll("button")) {
      const sides = S.pick.flatMap((r, i) =>
        r.id === card.dataset.record ? ["P" + (i + 1)] : [],
      );
      if (!sides.length && !card.classList.contains("picked")) continue;
      card.className =
        "fighter-card" +
        (sides.length ? " picked " + sides[0].toLowerCase() : "");
      card.querySelector(".pick-badge")?.remove();
      if (sides.length) E("span", "pick-badge", sides.join(" / "), card);
    }
  }
  function panelFighter(r, i, parent) {
    const c = E("section", "fighter-panel side" + i, undefined, parent);
    button(
      i === 0 ? "P1 / RED CORNER" : "P2 / BLUE CORNER",
      () => {
        S.slot = i;
        refreshLineup();
        S.main.querySelector(".chosen").focus({ preventScroll: true });
      },
      c,
      "corner " + (S.slot === i ? "chosen" : ""),
    );
    if (!r) {
      E("h2", "", "SELECT A FIGHTER", c);
      return;
    }
    const save = button(
      saved.has(r.id) ? "★" : "☆",
      () => {
        if (saved.has(r.id)) saved.delete(r.id);
        else saved.add(r.id);
        try {
          localStorage.setItem("arena.saved", JSON.stringify([...saved]));
        } catch {}
        c.parentElement.querySelectorAll(".save").forEach((node, side) => {
          const on = saved.has(S.pick[side].id);
          node.textContent = on ? "★" : "☆";
          node.setAttribute("aria-pressed", String(on));
        });
        if (S.savedOnly) {
          S.limit = 48;
          drawCards();
        }
      },
      c,
      "save",
    );
    save.title = "Favourite " + r.name;
    save.setAttribute("aria-label", save.title);
    save.setAttribute("aria-pressed", String(saved.has(r.id)));
    portrait(r, c, "hero-portrait");
    const content = E("div", "fighter-info", undefined, c);
    E(
      "div",
      "tag",
      r.mode === "Saga Power"
        ? r.series.toUpperCase()
        : r.rarity + " / " + r.element,
      content,
    );
    E("h2", "fighter-name", r.name, content).title = r.name;
    E("p", "saga-label", r.title, content);
    if (r.mode === "Saga Power") {
      E("small", "", "POWER LEVEL", content);
      E("strong", "power", fmt(r.power), content);
    } else {
      let stats = E("div", "fighter-stats", undefined, content);
      [
        ["HP", r.hp],
        ["ATK", r.atk],
        ...(r.def == null ? [] : [["DEF", r.def]]),
      ].forEach(([k, v]) => {
        let st = E("div", "", undefined, stats);
        E("small", "", k, st);
        E("strong", "", fmt(v), st).title = v.toLocaleString();
        const max = Math.max(1, ...S.pick.map((p) => p[k.toLowerCase()]));
        const meter = E("i", "stat-meter", "", st);
        meter.style.width = (100 * v) / max + "%";
        meter.title = k + " relative to the higher value in this pair";
      });
    }
    E("div", "exact", r.basis, content);
    button("PROFILE + SKILLS", () => showProfile(r), content, "profile-link");
  }
  let saved = new Set();
  try {
    saved = new Set(JSON.parse(localStorage.getItem("arena.saved") || "[]"));
  } catch {}
  function roster() {
    let hero = E("section", "selection-hero", undefined, S.main);
    panelFighter(S.pick[0], 0, hero);
    let vs = E("div", "versus", undefined, hero);

    E("strong", "", "VS", vs);

    button("SELECT STAGE  →", () => go("stages"), vs, "btn primary");
    panelFighter(S.pick[1], 1, hero);
    let strip = E("div", "section-heading", undefined, S.main);
    E("h2", "", "SELECT FIGHTERS", strip);
    E("span", "", "Picking for P" + (S.slot + 1), strip);
    const only = button("Sprite sets", () => {
      S.spritesOnly = !S.spritesOnly;
      only.setAttribute("aria-pressed",String(S.spritesOnly));
      S.limit=48;
      drawCards();
    },strip,"btn outline sprite-filter");
    only.title = "Show only records mapped to a character sprite set";
    only.setAttribute("aria-pressed",String(!!S.spritesOnly));
    strip.querySelector("span").setAttribute("aria-live", "polite");
    const filters = E("div", "filters", undefined, S.main);
    let search = E("input", "search", undefined, filters);
    search.placeholder = "Fighter or move";
    search.setAttribute("aria-label", "Search fighters or moves");
    const fav = button(
      "★",
      () => {
        S.savedOnly = !S.savedOnly;
        fav.setAttribute("aria-pressed", String(S.savedOnly));
        S.limit = 48;
        drawCards();
      },
      filters,
      "btn outline fav-filter",
    );
    fav.title = "Show favourites only";
    fav.setAttribute("aria-label", fav.title);
    fav.setAttribute("aria-pressed", String(!!S.savedOnly));
    search.value = S.search;
    search.oninput = () => {
      S.search = search.value;
      S.limit = 48;
      drawCards();
    };
    if (S.mode === "Saga Power") {
      select(
        filters,
        ["All series", ...new Set(pool().map((x) => x.series))],
        S.series,
        (v) => {
          S.series = v;
          S.saga = "All sagas";
          S.limit = 48;
          render();
        },
      );
      select(
        filters,
        [
          "All sagas",
          ...new Set(
            pool()
              .filter((x) => S.series === "All series" || x.series === S.series)
              .map((x) => x.title),
          ),
        ],
        S.saga,
        (v) => {
          S.saga = v;
          S.limit = 48;
          drawCards();
        },
      );
    } else {
      select(
        filters,
        ["All rarities", ...new Set(pool().map((x) => x.rarity))],
        S.rarity,
        (v) => {
          S.rarity = v;
          S.limit = 48;
          drawCards();
        },
      );
      if (S.mode === "Dokkan")
        select(
          filters,
          ["All variants", "Base only", "EZA only"],
          S.variant,
          (v) => {
            S.variant = v;
            S.limit = 48;
            drawCards();
          },
        );
    }
    button(
      "RANDOM MATCH",
      () => {
        S.hp = null;
        const matches = filteredRows();
        if (matches.length < 2)
          return toast("Select at least two records with your filters.");
        let rs = matches,
          i = Math.floor(Math.random() * rs.length),
          j = (i + 1 + Math.floor(Math.random() * (rs.length - 1))) % rs.length;
        S.pick = [rs[i], rs[j]];
        refreshLineup();
      },
      filters,
      "btn outline",
    );
    S.count = E("div", "count", "", S.main);
    S.count.setAttribute("role","status");
    button("Skip fighter cards", () => {
      const next = S.more.querySelector("button") || S.main.querySelector(".versus button");
      next.focus();
    }, S.main, "skip-cards");
    S.grid = E("div", "roster-grid", undefined, S.main);
    S.more = E("div", "more", undefined, S.main);
    lineupDock(hero);
    drawCards();
  }
  function filteredRows() {
    const query = S.search.toLowerCase().replace(/android #/g,"android ");
    return pool().filter(
      (r) =>
        (!S.savedOnly || saved.has(r.id)) &&
        (!S.spritesOnly || hasSprites(r)) &&
        (S.series === "All series" || r.series === S.series) &&
        (S.saga === "All sagas" || r.title === S.saga) &&
        (S.rarity === "All rarities" || r.rarity === S.rarity) &&
        (S.variant === "All variants" ||
          (S.variant === "EZA only"
            ? r.basis.startsWith("EZA")
            : r.basis.startsWith("Base"))) &&
        r.searchText.includes(query),
    );
  }
  function drawCards() {
    const rows = filteredRows();
    const visibleRows = rows.slice(S.limit - 48, S.limit);
    const pageKey = [S.savedOnly,S.limit,rows.length,...visibleRows.map(r=>r.id)].join("|");
    if (S.grid.dataset.pageKey === pageKey) return;
    S.grid.dataset.pageKey = pageKey;
    const fragment = document.createDocumentFragment();
    S.more.textContent = "";
    S.count.textContent =
      rows.length.toLocaleString() +
      " selectable records · " +
      (S.mode === "Dokkan"
        ? "Base and EZA are separate variants; last listed stat slot used."
        : S.mode === "Pettan"
          ? "Pettan supplies no defense stat; only HP and Attack affect combat."
          : "Same character in different sagas has separate power values.");
    hidePeek();
    visibleRows.forEach((r, cardIndex) => {
      let picked = S.pick.findIndex((x) => x && x.id === r.id),
        b = button(
          "",
          () => {
            S.hp = null;
            S.pick[S.slot] = r;
            const target = S.slot;
            const start = b.getBoundingClientRect();
            S.slot = 1 - S.slot;
            hidePeek();
            refreshLineup();
            const hero = S.main.querySelector(
              ".side" + target + " .hero-portrait",
            );
            const end = hero.getBoundingClientRect();
            if (end.bottom > 0 && end.top < innerHeight && canMove()) {
              const dx =
                start.left + start.width / 2 - end.left - end.width / 2;
              const dy =
                start.top + start.height / 2 - end.top - end.height / 2;
              animateNode(
                hero,
                [
                  {
                    transform:
                      "translate(" + dx + "px," + dy + "px) scale(.22)",
                    opacity: 0.25,
                  },
                  { transform: "none", opacity: 1 },
                ],
                { duration: 300, easing: "cubic-bezier(.2,.82,.25,1.08)" },
              );
            }
          },
          fragment,
          "fighter-card " + (picked >= 0 ? "picked p" + (picked + 1) : ""),
        );
      b.dataset.record = r.id;
      portrait(r, E("div", "crop", "", b));
      const t = E("div", "card-text", undefined, b);
      E("b", "", r.name, t);
      E("small", "", r.title, t);
      E(
        "strong",
        "",
        (r.mode === "Saga Power" ? "PL " : "ATK ") + fmt(metric(r)),
        t,
      );
      if (r.mode !== "Saga Power")
        E(
          "small",
          "type-label " + r.element,
          r.element + " / " + (r.basis.startsWith("EZA") ? "EZA" : r.rarity),
          t,
        );
      if (picked >= 0)
        E(
          "span",
          "pick-badge",
          S.pick.every((p) => p.id === r.id) ? "P1 / P2" : "P" + (picked + 1),
          b,
        );
      b.setAttribute("aria-label", r.name + " / " + r.title + " / " + r.basis);
      attachPeek(b, r, cardIndex);
    });
    S.grid.replaceChildren(fragment);
    if (!rows.length)
      E(
        "p",
        "",
        S.savedOnly
          ? "No matching favourites. Star a fighter in either corner or change the filters."
          : "No fighters match. Try another search or filter.",
        S.grid,
      );
    if (rows.length > S.limit)
      button(
        "NEXT 48  →",
        () => {
          S.limit += 48;
          drawCards();
          focusPage();
        },
        S.more,
        "btn outline",
      );
    if (S.limit > 48)
      button(
        "← PREVIOUS 48",
        () => {
          S.limit -= 48;
          drawCards();
          focusPage();
        },
        S.more,
        "btn outline",
      );
    if (rows.length > 48)
      E(
        "span",
        "count",
        String(S.limit - 47) +
          "–" +
          Math.min(rows.length, S.limit) +
          " of " +
          rows.length,
        S.more,
      );
  }
  function focusPage() {
    S.grid.querySelector("button")?.focus({ preventScroll: true });
    S.grid.scrollIntoView({ block: "start" });
  }
  function select(parent, opts, value, fn) {
    let s = E("select", "", undefined, parent);
    opts.forEach((o) => {
      let n = E("option", "", o, s);
      n.value = o;
    });
    s.setAttribute(
      "aria-label",
      opts[0].includes("speed") ? "Playback speed" : opts[0],
    );
    s.value = value;
    s.onchange = () => fn(s.value);
    return s;
  }
  function stageScreen() {
    if (!navigator.connection?.saveData && !lowDevice) {
      // One small local module. No stage-specific images are prefetched.
      import("./director.js?v=21").catch(() => {});
    }

    E("h2", "screen-title", "SELECT STAGE", S.main);
    E(
      "p",
      "muted",
      "Scenery only · Stage choice has no effect on damage.",
      S.main,
    );
    let preview = E("div", "stage-preview", undefined, S.main);
    world(preview, S.stage);
    let label = E("div", "stage-caption", undefined, preview);
    E("h2", "", stages[S.stage].name, label);
    E("p", "", stages[S.stage].sub, label);
    let grid = E("div", "stage-grid", undefined, S.main);
    stages.forEach((s, i) => {
      let b = button(
        "",
        () => {
          S.stage = i;
          if (
            preview.querySelector(".landscape:not(.outgoing)").classList.contains("stage" + i)
          )
            return;
          preview.querySelector(".outgoing")?.remove();
          const previous = preview.querySelector(".landscape");
          previous.classList.add("outgoing");
          world(preview, i);
          const next = preview.querySelector(".landscape:not(.outgoing)");
          preview.insertBefore(previous, next);
          const fade = animateNode(next, [{opacity:0}, {opacity:1}], {duration:320});
          if (fade) fade.finished.then(() => previous.remove(), () => previous.remove());
          else previous.remove();
          label.querySelector("h2").textContent = s.name;
          label.querySelector("p").textContent = s.sub;
          grid.querySelectorAll("button").forEach((item, index) => {
            item.classList.toggle("selected", i === index);
            item.setAttribute("aria-pressed", String(i === index));
            item.querySelector("small").textContent =
              i === index ? "✓ SELECTED" : "SELECT ARENA";
          });
        },
        grid,
        "stage-card " + (i === S.stage ? "selected" : ""),
      );
      b.setAttribute("aria-pressed", String(i === S.stage));
      let mini = E("div", "stage-mini", undefined, b);
      world(mini, i);
      E("b", "", s.name, b);
      E("small", "", i === S.stage ? "✓ SELECTED" : "SELECT ARENA", b);
    });
    let actions = E("div", "actions", undefined, S.main);
    button("← FIGHTERS", () => go("roster"), actions, "btn outline");
    button("ENTER BATTLE  →", () => go("battle"), actions, "btn primary");
  }
  function svgEl(tag, attrs, parent) {
    let n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (let k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.append(n);
    return n;
  }
  function world(parent, idx) {
    const backdrop = E("div", "landscape stage" + idx, undefined, parent);
    backdrop.style.backgroundColor = stages[idx].sky;
    backdrop.setAttribute("aria-hidden", "true");
    if (!parent.classList.contains("stage-mini")) {
      parent.dataset.stage = idx;
      if (!parent.querySelector(".atmosphere"))
        E("div", "atmosphere", "", parent).setAttribute("aria-hidden", "true");
    }
  }
  function hasSprites(record) {
    const name = profileFor(record)?.name;
    return rosterPoses.has(name) || name === "Goku" || name === "Vegeta";
  }

  // Local joint angles, measured clockwise from the resting vertical.
  // hip position, torso lean, rear/front thigh and shin, rear/front arm and elbow.
  const stance = {
    guard: [0,-92,8, 12,32,-49,40, -67,-63, 23,-145],
    punch: [9,-82,22, 28,25,-67,48, -110,4, 52,-137],
    blast: [-8,-88,11, 18,25,-58,40, -95,-10, -84,-24],
    hurt: [-12,-91,-28, -20,36,-66,27, 28,-61, 85,-34],
    launch: [-16,-56,39, 25,41,-85,66, 67,-61, -4,-44],
    dash: [-21,-99,66, 61,28,-16,98, 57,-25, 32,-7],
    rise: [0,-117,13, 0,29,-115,96, 42,-122, -64,-95],
    block: [-6,-82,2, 9,46,-62,57, -57,-113, -51,-111],
  };
  function fighter(parent,r,side) {
    const g = svgEl("g",{class:"avatar"},parent);
    const hash = Array.from(r.name).reduce((h,c)=>(h*31+c.codePointAt(0))>>>0,0);
    const hue = hash%360;
    const shell = "hsl("+hue+" 68% 45%)", light="hsl("+hue+" 92% 72%)";
    const dark="#11172b", gold=side?"#7aeaff":"#ffbe53";
    const group=(p,x=0,y=0)=>svgEl("g",{transform:"translate("+x+" "+y+")"},p);
    function plate(p,d,fill,stroke="#070c1b",width=3){
      return svgEl("path",{d,fill,stroke,"stroke-width":width,"stroke-linejoin":"round"},p);
    }
    const hips=group(g);
    function limb(p,x,y,leg,far) {
      const upper=group(group(p,x,y));
      const len=leg?57:45;
      const base=far?"#27304a":shell;
      plate(upper,leg?"M-15 -6 Q0 -19 17 -4 L13 44 5 61 -11 55Z":"M-13 -6 Q0 -18 14 -3 L12 36 0 51 -11 41Z",dark);
      plate(upper,leg?"M-15 -5 L14 -5 13 27 1 44 -12 28Z":"M-17 8 L-12 -10 4 -15 18 -5 16 12 2 21Z",base);
      plate(upper,"M-11 1 L12 0 9 6 -10 9Z",far?shell:light,"none");
      const lower=group(group(upper,0,len));
      plate(lower,leg?"M-13 -5 L2 -14 14 -4 9 40 25 48 26 54 -12 54 -10 38Z":"M-9 0 L7 -7 13 22 16 38 7 51 -6 51 -14 41 -11 28Z",dark);
      plate(lower,leg?"M-13 -2 L2 -12 15 0 10 32 -10 37Z":"M-11 0 L9 -4 15 26 -13 29Z",base);
      plate(lower,"M-10 3 L9 1 11 7 -9 11Z",gold,"none");
      return [upper,lower];
    }
    const back=limb(hips,-12,0,true,true);
    const front=limb(hips,13,0,true,false);
    const trunk=group(hips);
    const arm=limb(trunk,17,-64,false,true);
    plate(trunk,"M-22 6 L-21 -31 -38 -68 -21 -83 16 -83 36 -72 27 -39 19 6Z",dark);
    plate(trunk,"M-36 -67 L-17 -79 6 -66 24 -79 37 -66 24 -39 4 -29 -25 -43Z",shell);
    plate(trunk,"M-28 -65 L6 -54 30 -66 20 -51 5 -42Z",light,"none");
    plate(trunk,"M-24 -13 H22 V-1 L-22 3Z",gold);
    const head=group(trunk,0,-101);
    plate(head,"M-23 6 L-25 -16 -10 -29 12 -30 27 -14 28 5 15 24 -10 20Z",dark);
    plate(head,"M-28 -1 L-24 -20 -6 -32 15 -30 29 -14 2 -9 -9 10Z",shell);
    plate(head,"M-5 -6 L31 -12 23 1 8 5Z",gold);
    plate(head,"M-23 -15 L-6 -28 13 -27 -7 -21Z","#fff9","none");
    const near=limb(trunk,-21,-63,false,false);
    const joints=[trunk,...back,...front,...arm,...near];
    let previous;
    parent.poseAvatar=(name)=>{
      if(previous===name)return;
      previous=name;
      const [x,y,...angles]=stance[name];
      hips.style.transform="translate("+x+"px,"+y+"px)";
      joints.forEach((joint,i)=>joint.style.transform="rotate("+angles[i]+"deg)");
    };
    parent.poseAvatar("guard");
    return g;
  }
  // Choreography is applied after the engine has resolved every turn.
  const techniques = {
    Goku: [
      ["Kaioken Rush", "kaioken", /kaio.?ken.*(?:rush|attack)/i],
      [
        "Instant Transmission Kamehameha",
        "warp",
        /instant transmission.*kamehameha/i,
      ],
      ["Spirit Bomb", "spirit", /spirit bomb/i],
      ["Dragon Fist", "dragon", /dragon (?:twin )?fist/i],
      ["Kamehameha", "kame", /kamehameha/i],
    ],
    Vegeta: [
      ["Victory Rush", "victory", /victory rush/i],
      ["Galick Gun", "galick", /galick (?:gun|beam)/i],
      ["Final Flash", "flash", /final flash/i],
      ["Final Impact", "impact", /final impact/i],
      ["Big Bang Attack", "bang", /big bang attack/i],
    ],
  };
  const openers = [{}, {}];
  function fighterTechniques(record) {
    const name = profileFor(record)?.name;
    if (!Object.hasOwn(techniques, name)) return null;
    // Exclude team cards, lookalikes and records that only mention the fighter.
    if (
      /&|\/|\b(?:black|jr|baby|king|duplicate|ginyu|clone|and)\b/i.test(
        record.name,
      )
    )
      return null;
    const base = record.name.split("(")[0].trim();
    if (
      !/^(?:(?:super|full|power|saiyan|god|ss|evolved|majin|[234]) )*(?:goku|vegeta)$/i.test(
        base,
      )
    )
      return null;
    return techniques[name];
  }
  // Presentation only. Never re-roll a route on replay or use staging for HP.
  function stageExchanges(plan) {
    let hp = plan.maxHp;
    for (const e of plan.events) {
      const clash = e.attacker === 2;
      const actor = clash ? 0 : e.attacker;
      const target = 1-actor;
      const self = hp[actor] / plan.maxHp[actor];
      const rival = hp[target] / plan.maxHp[target];
      const loss = (hp[target] - e.hp[target]) / plan.maxHp[target];
      const reversal = !clash && self < rival && self > rival-loss;
      const pressure = !clash && self > rival && rival < .48;
      const knockout = e.hp.includes(0);
      const rush = e.technique
        ? ["victory","kaioken","dragon"].includes(e.technique)
        : !clash && !e.superHit && /Rush|Meteor/.test(e.move);
      const route = clash ? "clash" : e.technique === "warp" ? "warp"
        : e.technique === "spirit" ? "charge"
        : reversal ? "reversal" : pressure ? "pursuit"
        : rush ? "rush" : e.superHit ? "charge" : "range";
      const force = Math.min(1, loss * 2.2 + (e.superHit ? .2 : 0) + (knockout ? .28 : 0));
      const variation = (e.turn * 37 + Math.round(self*100)) % 89;
      const windup = (e.technique === "spirit" ? 860 : e.superHit ? 550 :
        route === "warp" ? 290 : pressure ? 175 : reversal ? 320 : rush ? 210 : 285) + variation + (knockout ? 140 : reversal ? 75 : 0);
      const travel = (rush ? 435 : e.technique ? 335 : clash ? 310 : 245)
        + (reversal ? -40 : 0) + (e.turn % 3)*23;
      const hold = knockout ? 185 : Math.round(26 + force*70 + (reversal ? 25 : 0));
      const recovery = knockout ? 1050 : Math.round(365 + force*175 + (pressure ? -55 : 0));
      const landing = .76 + force*.085;
      e.staging = {route, rush, force, windup, travel, hold, recovery, landing};
      hp = e.hp;
    }
    return plan;
  }
  function choreograph(plan, sets) {
    const queues = sets.map((moves, i) => {
      if (!moves) return null;
      const opener = openers[i];
      const start =
        opener.id === S.pick[i].id
          ? moves.findIndex(([name]) => name === opener.move)
          : -1;
      return start > 0
        ? moves.slice(start).concat(moves.slice(0, start))
        : [...moves];
    });
    for (const event of plan.events) {
      const queue = queues[event.attacker];
      if (!queue) continue;
      // Keep recorded supers verbatim, including variation and skill-level labels.
      const recorded = event.superHit && (event.forms || S.pick)[event.attacker].superAttack;
      const chosen = recorded
        ? sets[event.attacker].find(([, , pattern]) => pattern.test(recorded))
        : queue[0];
      if (!chosen) continue;
      event.technique = chosen[1];
      if (!recorded) event.move = chosen[0];
      queue.splice(queue.indexOf(chosen), 1);
      queue.push(chosen);
    }
    return stageExchanges(plan);
  }
  function openingControls(sets) {
    if (!sets.some(Boolean) || S.match.events[0]?.attacker === 2) return;
    const panel = E("div", "opening-moves", undefined, S.main);
    E("strong", "", "Opening moves", panel);
    sets.forEach((moves, i) => {
      if (!moves) return;
      const record = S.pick[i];
      const label = E("label", "", undefined, panel);
      label.dataset.side = String(i);
      const name = "P" + (i + 1) + " · " + profileFor(record).name;
      E("span", "", name, label);
      const chosen = openers[i].id === record.id ? openers[i].move : null;
      const input = select(
        label,
        ["Auto", ...moves.map(([title]) => title)],
        chosen || "Auto",
        (value) => {
          openers[i] = { id: record.id, move: value };
          if (!clock && !S.finished)
            S.match = choreograph(
              currentPlan(),
              sets,
            );
        },
      );
      input.setAttribute("aria-label", name + " opening move");
    });
    E("small", "", "Changes the animation only. Stats decide damage.", panel);
  }

  function currentPlan() {
    const evolution = S.evolution ? S.pick.map(r => S.routes.get(r.id)?.target || null) : null;
    return BattleEngine.plan(...S.pick, {typeAdv:S.typeAdv, evolution});
  }

  function evolutionControls() {
    if (S.mode !== "Dokkan" || S.routes.size !== 2) return;
    const eligible = S.pick.map(r => S.routes.has(r.id));
    const panel = E("section","evo-panel",undefined,S.main);
    panel.setAttribute("aria-label","Battle mode");
    const switches = E("div","evo-switch",undefined,panel);
    for (const active of [false,true]) {
      const option = button(active ? "Evolution" : "Classic", () => {
        if (S.evolution === active || clock) return;
        // The default lineup starts fully transformed. Offer an explicit base preset.
        if (active && !eligible.some(Boolean)) {
          S.pick = Array.from(S.routes.values(), route => route.from);
          S.slot = 0;
        }
        S.evolution = active;
        render();
        S.main.querySelector('.evo-switch [aria-pressed="true"]').focus({preventScroll:true});
      }, switches, "evo-option");
      option.setAttribute("aria-pressed",String(active === S.evolution));
    }
    const eligibleNames = S.pick.flatMap((r,i)=>eligible[i]?["P"+(i+1)+" "+r.name]:[]).join(" + ");
    const hint = !eligibleNames ? "Evolution loads base Goku vs Vegeta, replacing this lineup." :
      S.evolution ? eligibleNames+" · Super Saiyan after two hits survived" :
      eligibleNames+" can transform in Evolution.";
    E("span","evo-hint",hint,panel);
  }

  function energyMeter(parent, side) {
    const meter = E("div","ki-meter",undefined,parent);
    meter.setAttribute("role","progressbar");
    meter.setAttribute("aria-label","P"+(side+1)+" transformation energy");
    meter.setAttribute("aria-valuemin","0");
    meter.setAttribute("aria-valuemax","100");
    meter.setAttribute("aria-valuenow","0");
    const label = E("div","ki-value","ENERGY 0",meter);
    const fill = E("i","",undefined,E("div","ki-rail",undefined,meter));
    S.meters[side] = {meter,label,fill};
  }

  function updateEnergy(event,animate) {
    event.energy?.forEach((amount,i) => {
      const gauge = S.meters[i];
      if (!gauge) return;
      const {meter,label,fill} = gauge;
      const previous = Number(meter.getAttribute("aria-valuenow"));
      if (previous === amount) return;
      meter.setAttribute("aria-valuenow",amount);
      label.textContent = "ENERGY " + amount;
      fill.style.transform = "scaleX(" + amount/100 + ")";
      if (animate) animateNode(fill,[
        {transform:"scaleX("+previous/100+")"},
        {transform:fill.style.transform}
      ],{duration:240/S.speed,easing:"ease-out"});
    });
  }

  function revealEvolution() {
    clock.revealed = true;
    const sides = clock.pending.transformed;
    sides.forEach(transformSide);
    S.arena.dataset.ascension = "release";
    S.move.textContent = sides.length > 1 ? "DOUBLE ASCENSION · SUPER SAIYAN" :
      S.match.evolution[sides[0]].name.toUpperCase();
    // A simultaneous change is a mirror match, so both paths share the same stats.
    const from = S.pick[sides[0]], to = S.match.evolution[sides[0]];
    const delta = key => [from,to].map(r=>r[key].toLocaleString("en-US")).join(" → ");
    clock.statLine = E("div","evo-delta","ATK "+delta("atk")+"   DEF "+delta("def"),S.move);
  }

  function completeEvolution() {
    if (!clock.revealed) clock.pending.transformed.forEach(transformSide);
    delete S.arena.dataset.ascension;
    S.move.style.opacity = "";
    S.move.textContent = "";
    // A disabled motion preference during recovery must not skip the next hit.
    clock = { turn:S.index, time:0 };
  }

  function transformSide(i) {
    const form = S.match.evolution[i];
    const rig = S.fighters[i];
    rig.dataset.evolved = "true";
    rig.previousElementSibling?.querySelector(".echo-image")?.classList.add("golden");
    rig.querySelector(".pose")?.classList.add("golden");
    const health = S.hpt[i].closest(".health");
    const title = health.querySelector("b");
    title.title = title.textContent = form.name;
    title.setAttribute("aria-label",form.name);
    title.dataset.short = "SSJ " + S.pick[i].name;
    const emblem = health.querySelector(".emblem");
    emblem.replaceChildren();
    portrait(form,emblem);
    health.querySelector(":scope > span").textContent =
      form.element + " / ATK " + fmt(form.atk) + " / DEF " + fmt(form.def);
    health.classList.add("evolved");
    S.meters[i].label.textContent = "SSJ 100";
    const log = E("div","evo-event","P"+(i+1)+" → "+form.name+" · "+form.element+
      " · ATK "+fmt(form.atk)+" · DEF "+fmt(form.def),S.log);
    if (clock?.charging) scrollLog(log.parentElement);
  }

  function battleScreen() {
    if (!S.pick.some(r => S.routes.has(r.id))) S.evolution = false;
    const sets = S.pick.map(fighterTechniques);
    S.match = choreograph(
      currentPlan(),
      sets,
    );
    S.finished = false;
    S.index = 0;
    S.paused = false;
    S.hp = [[0, ...S.match.maxHp]];
    const top = E("div", "battle-heading", undefined, S.main);
    E(
      "div",
      "",
      stages[S.stage].name.toUpperCase() +
        " / " +
        S.mode.toUpperCase() +
        " MATCH",
      top,
    );
    E(
      "span",
      "",
      S.mode === "Saga Power"
        ? "POWER LEVEL RULES"
        : "HP / ATK" + (S.mode === "Dokkan" ? " / DEF" : "") + " RULES",
      top,
    );
    evolutionControls();
    let arena = E("section", "battlefield", undefined, S.main);
    world(arena, S.stage);
    if (!S.pick.every(hasSprites)) {
      const slots = S.pick.flatMap((r,i)=>hasSprites(r)?[]:["P"+(i+1)]);
      E("span","proxy-note",slots.join(" + ")+" · SHARED ARENA AVATAR",top);
    }
    const baseArt = S.pick.flatMap((r,i) => {
      const p = profileFor(r);
      return p && !golden(r) && canon(p.name)!==canon(r.name) ? ["P"+(i+1)] : [];
    });
    if (baseArt.length) E("span","proxy-note",baseArt.join(" + ")+" · BASE ART",top);
    S.arena = arena;
    beginScene(arena);
    S.round = E("div", "turn-counter", "VS", arena);
    S.round.setAttribute("aria-label", "Attack number");
    E("div", "arena-vignette", undefined, arena);
    E("div", "arena-scrim", undefined, root);
    let hud = E("div", "hud", undefined, arena);
    S.bars = [];
    S.trails = [];
    S.hpt = [];
    S.meters = [];
    S.pick.forEach((r, i) => {
      let h = E("div", "health side" + i, undefined, hud);
      const emblem = E("div", "emblem", "", h);
      portrait(r, emblem);
      const title = E("b", "", r.name, h);
      title.title = r.name;
      if (fighterTechniques(r)) {
        title.dataset.short = "P" + (i + 1) + " · " + profileFor(r).name;
        title.setAttribute("aria-label", r.name);
      }
      let bar = E("div", "health-track", undefined, h);
      S.trails.push(E("div", "health-trail", "", bar));
      S.bars.push(E("div", "health-fill", "", bar));
      S.hpt.push(
        E(
          "small",
          "",
          S.match.maxHp[i].toLocaleString() +
            " / " +
            S.match.maxHp[i].toLocaleString() +
            " HP",
          h,
        ),
      );
      E(
        "span",
        "",
        r.mode === "Saga Power"
          ? fmt(r.power) + " POWER"
          : r.element +
              " / ATK " +
              fmt(r.atk) +
              " / DEF " +
              (r.def === null ? "N/A" : fmt(r.def)),
        h,
      );
      if (S.match.evolution?.[i]) energyMeter(h,i);
    });
    S.banner = E("div", "battle-banner", "READY?", arena);
    S.move = E("div", "move-caption", "", arena);
    S.cut = E("div", "super-cutin hidden", undefined, arena);
    S.result = E("div", "result hidden", undefined, arena);
    S.result.setAttribute("aria-live", "polite");
    let controls = E("div", "battle-controls", undefined, S.main);
    S.start = button(
      "▶ START FIGHT",
      () => startBattle(),
      controls,
      "btn primary",
    );
    S.pause = button(
      "Ⅱ PAUSE",
      () => {
        if (!clock || S.finished) return;
        S.paused = !S.paused;
        S.pause.textContent = S.paused ? "▶ RESUME" : "Ⅱ PAUSE";
        pauseVisuals(S.paused);
        if (S.paused) stop();
        else schedule();
      },
      controls,
      "btn outline",
    );
    S.pause.disabled = true;
    S.skip = button(
      "SKIP TO RESULT",
      () => {
        stop();
        if (!S.index) S.log.replaceChildren();
        scene?.reset();
        if (clock?.pending) completeEvolution();
        activeAnimations.forEach((a) => a.cancel());
        while (S.index < S.match.events.length) step(false);
        scrollLog(S.log);
        finish();
      },
      controls,
      "btn outline",
    );
    select(
      controls,
      ["1× speed", "2× speed", "4× speed"],
      S.speed + "× speed",
      (v) => (S.speed = parseInt(v)),
    );
    if (S.mode !== "Saga Power") {
      let label = E("label", "type-toggle", undefined, controls),
        check = E("input", "", undefined, label);
      check.type = "checkbox";
      check.checked = S.typeAdv;
      check.disabled = false;
      label.append(document.createTextNode("Type advantage"));
      check.onchange = () => {
        S.typeAdv = check.checked;
        stop();
        render();
        S.main.querySelector(".type-toggle input").focus({preventScroll:true});
      };
    }
    const setting = select(
      controls,
      ["Auto", "Cinematic", "Balanced", "Performance"],
      S.quality,
      (value) => {
        S.quality = value;
        trimExtras = false;
        debt = 0;
        if (value === "Auto") autoLevel = lowDevice ? 0 : 1;
        applyQuality();
      },
    );
    setting.setAttribute("aria-label", "Graphics quality");
    setting.title = "Graphics quality";
    S.expand = button("↗ EXPAND ARENA", toggleArena, controls, "btn outline");
    S.expand.setAttribute("aria-pressed", "false");
    button("← CHANGE FIGHTERS", () => go("roster"), controls, "btn outline");
    openingControls(sets);
    let below = E("div", "battle-below", undefined, S.main),
      log = E("section", "log-panel", undefined, below);
    E("h3", "", "LIVE COMBAT LOG", log);
    S.log = E(
      "div",
      "combat-log",
      "Select Start Fight to run the simulation.",
      log,
    );
    let rules = E("section", "rules", undefined, below);
    E("h3", "", "SIMULATION RULES / " + S.mode.toUpperCase(), rules);
    if (S.match.evolution) {
      E("p","evo-rule","EVOLUTION · Custom Dokkan pairings. Each eligible fighter gains 50 energy per hit survived. At 100, the new card supplies attack, defense, type and super move from the next attack. HP and turn order stay fixed.",rules);
      S.match.evolution.forEach((to,i) => {
        if (!to) return;
        const from = S.pick[i];
        E("p","", "P"+(i+1)+" · "+from.title+" (#"+from.id+") → "+to.title+" (#"+to.id+") · "+
          from.element+" → "+to.element+" · ATK "+fmt(from.atk)+" → "+fmt(to.atk)+" · DEF "+fmt(from.def)+" → "+fmt(to.def),rules);
      });
    }
    if (S.mode === "Saga Power") {
      E(
        "p",
        "",
        "Both fighters start at 100 HP. Higher power attacks first. Damage = 8 + 22 × attacker power ÷ combined power. Attacks alternate; equal power produces a draw.",
        rules,
      );
    } else {
      E(
        "p",
        "",
        "Start HP comes from the selected record. Higher Attack goes first. Ties use starting HP, then Defense, then enabled type advantage, then Evolution target Attack and Defense. If still tied, both fighters strike together. Normal damage = max(1, round((0.32 × Attack − 0.10 × opponent Defense) × super multiplier × type multiplier)).",
        rules,
      );
      E(
        "p",
        "",
        S.mode === "Pettan"
          ? "Pettan has no Defense field: no defense reduction applies. Every third attack is a simulated super (1.65×)."
          : "Every third attack uses the card’s super-attack name with a custom 1.65× damage multiplier. Base/EZA variants use the last listed numeric stat slot, without assuming what the slots mean.",
        rules,
      );
      E(
        "p",
        "",
        "Optional type rule: AGL > STR > PHY > INT > TEQ > AGL. Advantage 1.2×, disadvantage 0.8×, otherwise 1×. Identical combat stats and evolution paths clash simultaneously and draw; matches end at knockout or 80 attacks.",
        rules,
      );
    }
    E(
      "small",
      "",
      "Damage is calculated before the zero HP limit. HP lost is capped at the target’s remaining HP. Any excess is overkill. Custom deterministic rules, not the official games’ combat engine. Passive, leader, link and transformation text is reference-only. Base-character artwork may differ from the chosen form. Stage is cosmetic.",
      rules,
    );
  }

  function battleScreenReset() {
    stop();
    render();
    startBattle();
  }

  // Read the log height before the next frame writes fighter transforms.
  function scrollLog(log) {
    requestAnimationFrame(() => {
      if (log.isConnected) log.scrollTop = log.scrollHeight;
    });
  }
  function step(animate) {
    const e = S.match.events[S.index++];
    if (!e) return;
    S.hp.push([e.turn, ...e.hp]);
    e.hp.forEach((v, i) => {
      const ratio = v / S.match.maxHp[i];
      const track = S.bars[i].parentElement;
      const changed = v !== S.hp.at(-2)[i + 1];
      // Skipping still records every attack but only paints the final HUD.
      if (animate ? !changed : S.index !== S.match.events.length) return;
      if (animate) {
        animateNode(
          track.closest(".health").querySelector(".emblem"),
          [
            { transform: "translateX(0)" },
            { transform: "translateX(5px)", opacity: 0.45 },
            { transform: "translateX(0)", opacity: 1 },
          ],
          { duration: 180 / S.speed },
        );
      }
      track.classList.toggle("danger", ratio > 0 && ratio < 0.22);
      S.trails[i].style.transitionDuration = animate
        ? 360 / S.speed + "ms"
        : "0ms";
      S.trails[i].style.transitionDelay = animate
        ? 120 / S.speed + "ms"
        : "0ms";
      S.bars[i].style.transform = S.trails[i].style.transform =
        "scaleX(" + ratio + ")";
      S.hpt[i].textContent =
        v.toLocaleString("en-US", { maximumFractionDigits: 1 }) +
        " / " +
        S.match.maxHp[i].toLocaleString() +
        " HP";
    });
    updateEnergy(e, animate);
    const name = e.attacker === 2 ? "Both fighters" : (e.forms || S.pick)[e.attacker].name;
    S.banner.textContent = "";
    S.move.textContent =
      e.move.toUpperCase() +
      " / " +
      exactStat.format(e.damage) + (e.attacker === 2 ? " DAMAGE EACH" : " DAMAGE") +
      (e.mult !== 1 ? " / TYPE " + e.mult + "×" : "");
    E(
      "p",
      e.superHit ? "super-log" : "",
      `${String(e.turn).padStart(2, "0")}  ${name} · ${e.move} · ${BattleEngine.damageLabel(e, exactStat.format)}${e.mult !== 1 ? " · type " + e.mult + "×" : ""}`,
      S.log,
    );
    if (e.transformed?.length) {
      if (animate && scene && canMove() && S.index < S.match.events.length)
        clock.pending = e;
      else e.transformed.forEach(transformSide);
    }
    if (animate) {
      scrollLog(S.log);
      hitFeedback(e);
    }
  }
  const exactStat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

  function showRemainingHealth(parent, remaining, maximum, reveal) {
    const ratio = remaining / maximum;
    const percent = ratio < 0.0001 ? "<0.01" :
      (100 * ratio).toLocaleString("en-US", { maximumFractionDigits: 2 });
    const meter = E("div", "victory-meter", undefined, parent);
    const label = E("div", "hp-label", undefined, meter);
    const finalValue = exactStat.format(remaining);
    const value = E("strong", "", finalValue, label);
    E("span", "", "HP remaining", label);
    E("b", "", percent + "%", label);
    const track = E("div", "victory-track", undefined, meter);
    const fill = E("div", "victory-fill", undefined, track);
    fill.style.width = ratio * 100 + "%";
    if (!reveal) return;

    // Leave the final number in the live region while the visual counter runs.
    value.setAttribute("aria-label", finalValue);
    value.className = "counting";
    value.dataset.count = "0";
    const start = performance.now() + 130;
    function count(now) {
      if (!value.isConnected) return;
      const t = Math.min(1, Math.max(0, (now - start) / 680));
      if (t === 1 || !canMove()) {
        value.classList.remove("counting");
        return;
      }
      const current = remaining * (1 - (1 - t) ** 3);
      value.dataset.count = exactStat.format(Number.isInteger(remaining) ? Math.floor(current) : Math.floor(current * 10) / 10);
      requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  }

  function showVerdict() {
    const { winner, events, maxHp, reason } = S.match;
    const last = events.at(-1);
    const draw = winner === null;
    const reveal = canMove() && S.speed === 1 && S.arena.classList.contains("played");
    const forms = S.match.finalForms || S.pick;
    const result = S.result;
    result.dataset.winner = draw ? "draw" : String(winner);
    const panel = E("div", "verdict", undefined, result);
    const art = E("div", "champion", undefined, panel);
    art.setAttribute("aria-hidden", "true");
    for (const side of draw ? [0, 1] : [winner]) {
      const image = portrait(forms[side], art, "result-art");
      if (image.tagName === "IMG") image.loading = "eager";
    }
    const title = E("div", "verdict-title", undefined, panel);
    const corner = winner === 0 ? "P1 · RED CORNER" : "P2 · BLUE CORNER";
    E("div", "verdict-side", draw ? reason : corner, title);
    E("div", "verdict-word", draw ? "DRAW" : "VICTORY", title);
    const name = draw ? (reason === "Turn limit" ? "Time expired" : "Double knockout") :
      forms[winner].name;
    const heading = E("h2", "", name, title);
    if (name.length > 28) heading.classList.add("long-name");

    const summary = E("div", "verdict-summary", undefined, panel);
    if (!draw) showRemainingHealth(summary, last.hp[winner], maxHp[winner], reveal);
    const line = E("div", "finisher", undefined, summary);
    E("span", "", draw ? "Last exchange" : "Finisher", line);
    E("b", "", last.move, line);
    const stats = E("div", "verdict-stats", undefined, summary);
    function metric(label, value) {
      const item = E("div", "", undefined, stats);
      E("strong", "", exactStat.format(value), item);
      E("span", "", label, item);
    }
    metric("Attacks", events.length);
    if (draw) {
      metric("P1 HP", last.hp[0]);
      metric("P2 HP", last.hp[1]);
    } else {
      metric("Damage", last.damage);
      metric("HP lost", last.hpLost[1 - winner]);
      metric("Overkill", last.overkill[1 - winner]);
    }
    const actions = E("div", "verdict-actions", undefined, panel);
    button("REMATCH", battleScreenReset, actions, "btn primary");
    button("VIEW MATCH ANALYSIS  →", () => go("intel"), actions, "btn outline");
    result.classList.toggle("reveal", reveal);
    result.classList.remove("hidden");
  }

  function finish() {
    if (S.finished) return;
    S.main
      .querySelectorAll(".opening-moves select,.evo-switch button")
      .forEach((input) => (input.disabled = false));
    const rules = S.main.querySelector(".type-toggle input");
    if (rules) rules.disabled = false;
    S.finished = true;
    clock = null;
    S.round.textContent = String(S.index).padStart(2, "0");
    S.pause.disabled = true;
    S.pause.textContent = "Ⅱ PAUSE";
    S.move.textContent = "";
    S.arena.classList.add("complete");
    S.arena.classList.remove("decided", "impact-stop");
    scene?.destroy();
    scene = null;
    stop();
    S.paused = false;
    S.arena.classList.remove("is-paused", "fight-running");
    activeAnimations.forEach((a) => {
      if (a.playState === "paused") a.play();
    });
    S.banner.textContent = "";
    S.cut.classList.add("hidden");
    showVerdict();
    if (S.arena.parentElement.contains(document.activeElement))
      S.result.querySelector("button").focus({ preventScroll: true });
    S.start.disabled = false;
    S.start.textContent = "↻ REMATCH";
    S.skip.disabled = true;
    if (S.replaying) {
      S.review = S.replaying;
      S.replaying = null;
    } else {
      // Live state is reset when Battle mounts. Keep the exact completed plan,
      // including variant IDs, presentation choices and type rules, independently.
      S.review = {
        mode: S.mode,
        stage: S.stage,
        typeAdv: S.typeAdv,
        pick: [...S.pick],
        openers: [...openers],
        match: S.match,
        hp: S.hp,
        turn: S.index,
      };
      S.history.unshift(S.review);
      S.history.length = Math.min(S.history.length, 20);
    }
  }
  function replay(record) {
    if (S.mode !== record.mode) {
      S.mode = record.mode;
      S.savedOnly = false;
      S.search = "";
      S.limit = 48;
      S.series = "All series";
      S.saga = "All sagas";
      S.rarity = "All rarities";
      S.variant = "All variants";
    }
    S.pick = [...record.pick];
    S.slot = 0;
    S.stage = record.stage;
    S.evolution = !!record.match.evolution;
    S.typeAdv = record.typeAdv;
    openers.splice(0, 2, ...record.openers);
    go("battle");
    S.match = record.match;
    S.replaying = record;
    startBattle();
  }
  function intel(analysis) {
    E("h2", "screen-title", "SCOUTER", S.main);
    const views = S.history.length
      ? [["overview", "Overview"], ["timeline", "Battle Timeline"], ["what-if", "What If"], ["fighters", "Fighter Intelligence"]]
      : [["overview", "Overview"], ["fighters", "Fighter Intelligence"]];
    const matchControls = E("div", "scouter-controls", undefined, S.main);
    const tabs = E("div", "scouter-tabs", undefined, S.main);
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Scouter views");
    const panels = new Map();
    const buttons = views.map(([id, label], index) => {
      const tab = button(label, () => showTab(id), tabs, "scouter-tab");
      tab.id = "scouter-tab-" + id;
      tab.setAttribute("role", "tab");
      const panel = E("section", "scouter-view", undefined, S.main);
      panel.id = "scouter-" + id;
      panel.tabIndex = 0;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      tab.setAttribute("aria-controls", panel.id);
      panels.set(id, panel);
      tab.onkeydown = (event) => {
        const next = {ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: views.length - 1}[event.key];
        if (next === undefined) return;
        event.preventDefault();
        const target = (next + views.length) % views.length;
        showTab(views[target][0]);
        buttons[target].focus({ preventScroll: true });
      };
      return tab;
    });
    function showTab(id) {
      views.forEach(([key], index) => {
        panels.get(key).hidden = key !== id;
        buttons[index].setAttribute("aria-selected", String(key === id));
        buttons[index].tabIndex = key === id ? 0 : -1;
      });
      const controlsBottom = matchControls.hidden
        ? tabs.previousElementSibling.getBoundingClientRect().bottom
        : matchControls.getBoundingClientRect().bottom;
      if (controlsBottom < 0) window.scrollBy(0, controlsBottom - 8);
    }
    showTab("overview");
    const overview = panels.get("overview");
    if (S.history.length) {
      S.releaseChart = analysis.review(
        matchControls,
        overview,
        panels.get("timeline"),
        panels.get("what-if"),
        showTab,
        S.history,
        S.review,
        stages,
        (record) => { S.review = record; },
        replay,
      );
    } else {
      matchControls.hidden = true;
      const hint = E("section", "chart-panel first-fight", undefined, overview);
      E("p", "", "Finish a battle to unlock the HP timeline and replay.", hint);
      button("ENTER BATTLE →", () => go("battle"), hint, "btn primary");
    }
    const fighters = panels.get("fighters");
    let cards = E("div", "intel-metrics", undefined, fighters);
    [
      ["DOKKAN VARIANTS", S.rows.filter((r) => r.mode === "Dokkan").length],
      ["PETTAN CARDS", S.rows.filter((r) => r.mode === "Pettan").length],
      ["SAGA RECORDS", S.rows.filter((r) => r.mode === "Saga Power").length],
      ["CHARACTER PROFILES", S.profiles.length],
    ].forEach(([k, v]) => {
      let c = E("div", "metric", undefined, cards);
      E("small", "", k, c);
      E("strong", "", v.toLocaleString(), c);
    });
    if (S.pick.every(Boolean)) {
      let p = E("section", "chart-panel", undefined, fighters);
      E(
        "h3",
        "",
        S.mode === "Saga Power"
          ? "CURRENT SELECTION / POWER"
          : "CURRENT SELECTION / " + S.mode.toUpperCase(),
        p,
      );
      E(
        "p",
        "muted",
        S.mode === "Saga Power"
          ? "Scale uses log₁₀(1 + power). Labels show the original power levels."
          : "Bars compare the selected records on the same scale within each stat. P1 orange / P2 cyan.",
        p,
      );
      if (S.mode === "Saga Power") {
        const max = Math.max(...S.pick.map((r) => Math.log10(1 + r.power)));
        S.pick.forEach((r, i) => {
          const line = E("div", "power-line", undefined, p);
          E("b", "", "P" + (i + 1) + " · " + r.name + " / " + r.title, line);
          E("strong", "", r.power.toLocaleString(), line);
          const bar = E("div", "", undefined, line);
          bar.style.width = (Math.log10(1 + r.power) / max) * 100 + "%";
        });
      } else {
        let grid = E("div", "stat-charts", undefined, p);
        [
          ["START HP", "hp"],
          ["ATTACK", "atk"],
          ...(S.mode === "Dokkan" ? [["DEFENSE", "def"]] : []),
        ].forEach(([label, key]) => {
          let tile = E("div", "stat-chart", undefined, grid);
          E("h3", "", label, tile);
          let svg = d3
              .select(tile)
              .append("svg")
              .attr("viewBox", "0 0 320 150")
              .attr("class", "power-chart"),
            max = Math.max(
              1,
              d3.max(S.pick, (d) => d[key]),
            ),
            x = d3.scaleLinear().domain([0, max]).nice().range([32, 260]);
          S.pick.forEach((r, i) => {
            svg
              .append("rect")
              .attr("x", 32)
              .attr("y", 20 + i * 42)
              .attr("width", x(r[key]) - 32)
              .attr("height", 25)
              .attr("fill", i === 0 ? "#ff9842" : "#46c9ef");
            svg
              .append("text")
              .attr("x", x(r[key]) + 5)
              .attr("y", 38 + i * 42)
              .attr("fill", "#fff")
              .attr("font-size", 11)
              .text(fmt(r[key]));
            svg
              .append("text")
              .attr("x", 0)
              .attr("y", 38 + i * 42)
              .attr("fill", "#aaa")
              .attr("font-size", 10)
              .text("P" + (i + 1));
          });
          svg
            .append("g")
            .attr("transform", "translate(0,115)")
            .call(d3.axisBottom(x).ticks(4).tickFormat(d3.format("~s")))
            .attr("color", "#96918a");
        });
        let detail = E("div", "matchup-details", undefined, p);
        S.pick.forEach((r, i) => {
          E("p", "", `P${i + 1}: ${r.name} / ${r.title} / ${r.basis}`, detail);
        });
      }
    }
    fighters.append(cards);
    let rank = E("section", "chart-panel", undefined, fighters);
    E(
      "h3",
      "",
      S.mode === "Saga Power"
        ? "HIGHEST POWER RECORDS"
        : "HIGHEST ATTACK / " + S.mode.toUpperCase(),
      rank,
    );
    [...pool()]
      .sort((a, b) => metric(b) - metric(a))
      .slice(0, 8)
      .forEach((r, i) => {
        let row = E("div", "rank-row", undefined, rank);
        E("b", "", String(i + 1).padStart(2, "0"), row);
        E("span", "", r.name + " / " + r.title + " / " + r.basis, row);
        E("strong", "", fmt(metric(r)), row);
      });
    const archive = E("details", "chart-panel", undefined, fighters);
    E("summary", "", "Character archive", archive);
    const lookup = E("input","archive-search","",archive);
    lookup.type = "search";
    lookup.placeholder = "Search profiles by name or race";
    lookup.setAttribute("aria-label",lookup.placeholder);
    const total = E("span","archive-total","",archive);
    total.setAttribute("aria-live","polite");
    let gallery = E("div", "archive-grid", undefined, archive);
    const more = button("Show all",()=>{expanded=!expanded;filterArchive()},archive,"btn outline archive-more");
    let expanded=false;
    function filterArchive(){
      const term=normalize(lookup.value);
      let count=0;
      S.profiles.forEach((p,i)=>{
        const hit=normalize(p.name+" "+canon(p.name)+" "+p.race).includes(term);
        if(hit) count++;
        gallery.children[i].hidden=!hit || (!expanded && count>8);
      });
      total.textContent=(expanded?count:Math.min(8,count))+" of "+count+" profiles";
      more.hidden=count<=8;
      more.textContent=expanded?"Show fewer":"Show all "+count;
      more.setAttribute("aria-expanded",String(expanded));
    }
    lookup.oninput=()=>{expanded=false;filterArchive()};
    S.profiles.forEach((p) => {
      let b = button(
        "",
        () =>
          showProfile({
            name: p.name,
            mode: "Profile",
            title: p.race,
            basis: "Character metadata only",
          }),
        gallery,
        "archive-card",
      );
      portrait(p.name, b, "archive-art");
      E("b", "", p.name, b);
      E("small", "", p.race, b);
    });
    filterArchive();
    const note = E("details", "rules provenance", undefined, fighters);
    E("summary", "", "Data & simulation notes", note);
    E(
      "p",
      "",
      "Sources: your uploaded dokkan_cards.csv, pettan_cards.csv, Dragon_Ball_Data_Set(1).csv and dragon_ball_z_characters.csv. The second saga CSV is byte-identical to the first and is not duplicated. Each battle system uses only its own source stats. Character profiles enrich artwork and background only; their Ki/maxKi strings are preserved and never mixed with card or saga values.",
      note,
    );
    E(
      "p",
      "",
      "Dokkan stats are arrays without supplied slot definitions. Each Base or EZA variant uses the final aligned HP/Attack/Defense slot and displays the slot number. Missing, nonnumeric and infinite combat stats are excluded. Passive, leader, link and transformation text is not interpreted as a numeric effect. No game-stat normalization or cross-source strength comparison is implied.",
      note,
    );
    E(
      "p",
      "",
      "Type cycle and damage coefficients are custom simulation rules. Artwork is downloaded from the image URLs supplied in the character CSV and bundled locally. Base-character art is matched only when an exact name or unambiguous name alias is available; composite cards may show a silhouette. Profile descriptions retain the supplied Spanish text. Dataset values are not verified canon.",
      note,
    );
  }
  // Packed columns preserve the original strings, including stat slots and IDs.
  // The standalone script also works in browsers without streaming decompression.
  async function loadSnapshot() {
    if (window.DRAGONBALL_DATA) return window.DRAGONBALL_DATA;
    if (location.protocol !== "file:" && "DecompressionStream" in window) {
      const request = new AbortController();
      const timer = setTimeout(() => request.abort(), 12000);
      try {
        const response = await fetch("src/roster.bin?v=8", {signal:request.signal});
        if (!response.ok) throw Error("Snapshot unavailable");
        const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
        const {columns, profiles} = await new Response(stream).json();
        const records = Array.from({length:columns[0][1].length}, () => ({}));
        for (const [key, values, dictionary] of columns) {
          if (values.length !== records.length) throw Error("Snapshot mismatch");
          for (let i=0; i<values.length; i++)
            records[i][key] = dictionary ? dictionary[values[i]] : values[i];
        }
        return {records,profiles};
      } catch {
        // Missing, timed out or incomplete download. Retry with the source.
      } finally {
        clearTimeout(timer);
      }
    }
    return new Promise((resolve) => {
      const source = document.createElement("script");
      source.onload = source.onerror = () => resolve(window.DRAGONBALL_DATA);
      source.src = "src/data.js";
      document.head.append(source);
    });
  }
  async function boot() {
    const payload = await loadSnapshot();
    if (
      !payload ||
      !Array.isArray(payload.records) ||
      !Array.isArray(payload.profiles)
    )
      throw Error(
        "Battle data could not load. Upload src/data.js with the other site files.",
      );
    const [rows, profiles] = [payload.records, payload.profiles];
    const asText = (v) => (v == null ? "" : String(v));
    const categories = new Map();
    const textList = (v) => {
      if (categories.has(v)) return categories.get(v);
      if (!v || !v.startsWith("[")) return asText(v);
      try {
        const a = JSON.parse(v);
        const text = Array.isArray(a) ? a.join(", ") : asText(v);
        categories.set(v, text);
        return text;
      } catch {
        return asText(v);
      }
    };
    S.rows = rows
      .map((r) => ({
        id: asText(r.Record_ID),
        mode: asText(r.Mode),
        name: asText(r.Character),
        title: asText(r.Title),
        saga: asText(r.Title),
        series: asText(r.Series),
        rarity: asText(r.Rarity),
        element: asText(r.Element),
        power: Number(r.Power_Level),
        hp: Number(r.HP),
        atk: Number(r.Attack),
        def: r.Has_Defense === "Yes" ? Number(r.Defense) : null,
        superAttack: asText(r.Super_Attack),
        passive: asText(r.Passive_Text),
        categories: textList(r.Categories),
        transforms: asText(r.Transforms_Into),
        basis: asText(r.Stat_Basis),
      }))
      .filter(
        (r) =>
          modes.includes(r.mode) &&
          (r.mode === "Saga Power"
            ? Number.isFinite(r.power) && r.power > 0
            : [r.hp, r.atk].every((v) => Number.isFinite(v) && v > 0) &&
              (r.def === null || Number.isFinite(r.def))),
      )
      .sort((a, b) => Number(a.id) - Number(b.id));
    S.routes = BattleEngine.pilot(S.rows);
    S.profiles = profiles.map((p) => ({
      name: asText(p.Name),
      canonical: canon(asText(p.Name)),
      ki: asText(p.Ki_Raw),
      maxKi: asText(p.Max_Ki_Raw),
      race: asText(p.Race),
      affiliation: asText(p.Affiliation),
      description: asText(p.Description),
      asset: asText(p.Asset),
    }));
    for (const mode of modes) pools.set(mode, []);
    for (const row of S.rows) {
      row.searchText = [row.name, row.title, row.categories, row.superAttack]
        .join(" ")
        .toLowerCase().replace(/android #/g,"android ");
      pools.get(row.mode).push(row);
    }
    delete window.DRAGONBALL_DATA;
    if (!pool().length) throw Error("No valid records returned for Dokkan.");
    S.loaded = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    S.pick = defaults();
    // Hydrate the shell without restarting the banner or moving focus.
    root.querySelector("nav").inert = false;
    root.querySelector(".live").textContent = "● " + S.rows.length.toLocaleString() + " BATTLE RECORDS";
    S.main.querySelector(".mode-bar").inert = false;
    S.main.querySelector(".skeleton").remove();
    S.main.removeAttribute("aria-busy");
    root.querySelector("footer").style.visibility = "";
    root.querySelector("footer span:last-child").textContent = "Loaded " + S.loaded + " · Fan-made power simulation";
    roster();
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (S.expanded) {
        toggleArena();
        return;
      }
      hidePeek();
    }
    if (document.querySelector(".profile-modal")) return;
    if (
      e.code === "Space" &&
      S.page === "battle" &&
      !/INPUT|SELECT|BUTTON/.test(document.activeElement.tagName)
    ) {
      e.preventDefault();
      if (!clock) startBattle();
      else S.pause.click();
    }
  });
  render();
  document.addEventListener("DOMContentLoaded", () => boot().catch(error), {
    once: true,
  });
})();
