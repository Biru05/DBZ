// Completed plans are separate from the editable lineup. Only this view needs D3.
export function review(panel, overview, timeline, whatIf, showTab, history, initial, stages, select, replay) {
  const add = (tag, parent, text, cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    parent.append(el);
    return el;
  };
  const header = add("div", panel, "", "report-head");
  const list = add("select", header);
  list.setAttribute("aria-label", "Session match history");
  history.forEach(({ pick, mode, match }, index) => {
    const result =
      match.winner == null ? "Draw" : "P" + (1 + match.winner) + " wins";
    add(
      "option",
      list,
      "#" +
        (history.length - index) +
        " · " +
        mode + (match.evolution ? " Evolution" : "") +
        " / " +
        pick.map((p) => p.name).join(" vs ") +
        " / " +
        result,
    ).value = index;
  });
  list.value = history.indexOf(initial);
  const play = add("button", header, "▶ REPLAY", "btn primary");
  const content = add("section", overview, "", "chart-panel report scouter-verdict");
  const timelinePanel = add("section", timeline, "", "chart-panel report scouter-timeline");
  const scenarios = add("section", whatIf, "", "chart-panel report");
  let resize, current;
  play.onclick = () => replay(current);
  list.onchange = () => show(history[list.value]);
  const observer = new ResizeObserver(() => resize());
  const fmt = (value) =>
    value.toLocaleString("en-US", { maximumFractionDigits: 1 });
  function show(record) {
    current = record;
    select(record);
    content.replaceChildren();
    timelinePanel.replaceChildren();
    const plot = add("div", timelinePanel, "", "scouter-plot");
    scenarios.replaceChildren();
    const { pick, hp, match, mode, stage, typeAdv } = record;
    const { winner, maxHp, events } = match;
    const rule =
      mode === "Saga Power"
        ? ""
        : " · Type advantage " + (typeAdv ? "on" : "off");
    add(
      "p",
      content,
      stages[stage].name + rule + " · " + events.length + " attacks",
    );
    add(
      "h2",
      content,
      winner == null
        ? "Draw · " + match.reason
        : (match.finalForms || pick)[winner].name +
            " wins with " +
            fmt(hp.at(-1)[winner + 1]) +
            " HP",
    );
    content.dataset.winner = winner ?? "draw";
    const final = events.at(-1);
    const closing = add("dl", content, "", "scouter-finish");
    const metrics = [
      [winner == null ? "Last exchange" : "Finisher", final.move],
      [final.attacker === 2 ? "Damage each" : "Damage", fmt(final.damage)],
      ["Attacks", events.length],
    ];
    for (const [label, value] of metrics) {
      const item = add("div", closing);
      add("dt", item, label);
      add("dd", item, value);
    }
    const story = add("div", content, "", "match-story");
    if (winner === null) {
      add("strong", story, match.reason === "Turn limit" ? "Turn limit" : "Double knockout");
      add("span", story, "Final HP · P1 " + fmt(hp.at(-1)[1]) + " / P2 " + fmt(hp.at(-1)[2]));
    }
    // Keep scenario calculations out of the scrubber and resize handlers.
    const changes = events.flatMap(e => (e.transformed || []).map(side => ({turn:e.turn, side})));
    const jumpButtons = [];
    let energyReadout, transformationLog;
    if (match.evolution) {
      const impact = add("section",scenarios,"","evolution-review");
      const heading = add("div",impact,"","evolution-heading");
      add("h3",heading,"Evolution impact");
      const classic = BattleEngine.plan(...pick,{typeAdv});
      const difference = events.length-classic.events.length;
      const delta = winner == null ? 0 : events.at(-1).hp[winner]-classic.events.at(-1).hp[winner];
      const result = p => p.winner == null ? "Draw" : "P"+(p.winner+1);
      const summary = winner !== classic.winner
        ? "Classic ended in "+(classic.winner==null ? "a draw" : "a "+result(classic)+" win")+". Evolution ended in "+(winner==null ? "a draw" : "a "+result(match)+" win")+"."
        : winner == null ? "Both matches ended in a draw."
        : result(match) + " won both matches. " + (delta ? "Evolution left "+result(match)+" with "+fmt(Math.abs(delta))+(delta>0?" more":" less")+" HP." : "Remaining HP was unchanged.");
      add("p",heading,summary);
      add("strong",heading, difference ? Math.abs(difference) +
        (difference>0?" more":" fewer") + (Math.abs(difference)===1?" attack":" attacks") : "Same attack count");
      const table=add("table",impact,"","evo-outcomes");
      table.setAttribute("aria-label","Outcomes with different transformation permissions");
      const head=add("tr",add("thead",table));
      for(const text of ["Can evolve","Winner","Attacks","P1 HP","P2 HP"])
        add("th",head,text).scope="col";
      const body=add("tbody",table);
      function scenario(label,plan) {
        const row=add("tr",body,"",plan===match?"played":"");
        const name = add("th",row,label);
        name.scope="row";
        if (plan===match) add("small",name,"Played");
        for (const text of [result(plan),plan.events.length,...plan.events.at(-1).hp.map(fmt)])
          add("td",row,text);
      }
      scenario("Classic",classic);
      if (match.evolution.every(Boolean)) {
        for (const i of [0,1]) {
          const evolution=match.evolution.map((target,j)=>i===j?target:null);
          scenario("P"+(i+1)+" only", BattleEngine.plan(...pick,{typeAdv,evolution}));
        }
      }
      scenario(match.evolution.every(Boolean) ? "Both" : match.evolution[0]?"P1 only":"P2 only", match);
      add("small",impact,"Classic disables transformations. Every row uses the same starting cards and type rule.");
      transformationLog = add("div", timelinePanel, "", "evo-timeline");
      add("h3", transformationLog, "Transformation log");
      for (const {turn,side} of changes) {
        const from=pick[side], to=match.evolution[side];
        const jump=add("button",transformationLog,"","evo-jump");
        jump.type="button";
        jump.dataset.side=side;
        add("b",jump,"◆  After #"+turn+" · P"+(side+1)+" "+to.name);
        add("small",jump,(from.element===to.element ? to.element : from.element+" → "+to.element)+" · "+to.title);
        for(const [key,label] of [["atk","ATK"],["def","DEF"]]){
          const pct=(to[key]/from[key]-1)*100;
          add("span",jump,label+"  "+fmt(from[key])+" → "+fmt(to[key])+"  ("+(pct>0?"+":"")+fmt(pct)+"%)");
        }
        jump.onclick=()=>jumpToAttack(turn);
        jumpButtons.push({turn,jump});
      }
      if (!changes.length) add("p",transformationLog,"No eligible fighter survived two hits. No form changed.");
      else add("small",transformationLog,"Select a change to inspect the hit that filled the energy gauge. New stats apply from the next attack. HP stays fixed at transformation.");
    }
    add("div", plot, "HP remaining (%)   /   Attack number", "axis-title");
    const key = add("div", plot, "", "hp-key");
    pick.forEach((r, i) => {
      const side = add("div", key);
      add("b", side, "P" + (i + 1) + " · " + r.name);
      add("small", side, r.title + " / " + r.basis);
    });
    const chart = d3
      .select(plot)
      .append("svg")
      .attr("role", "img")
      .attr(
        "aria-label",
        "Remaining HP as a percentage of each fighter’s starting HP by attack. Use the slider to inspect each attack.",
      );
    const input = add("input", plot, "", "scrub");
    input.type = "range";
    input.min = 0;
    input.max = events.length;
    input.value = record.turn;
    input.setAttribute("aria-label", "Inspect attack number");
    const out = add("output", plot, "", "readout");
    if (match.evolution) energyReadout = add("div",plot,"","energy-readout");
    const summary = add("div", plot, "", "highlights");
    const peak = events.reduce((a, b) => (a.damage >= b.damage ? a : b));
    const jumps = new Map([
      [0, "Start"],
      [peak.turn, "Biggest hit · " + fmt(peak.damage)],
      [
        events.length,
        hp.at(-1).slice(1).includes(0) ? "Knockout" : "Turn limit",
      ],
    ]);
    if (peak.turn === events.length)
      jumps.set(peak.turn, "Last & biggest hit · " + fmt(peak.damage));
    if (winner != null) {
      // Last attack where the winner went ahead and never lost the HP% lead.
      const lastBehind = hp.findLastIndex(
        (row) =>
          row[winner + 1] / maxHp[winner] <=
          row[2 - winner] / maxHp[1 - winner],
      );
      const lead = lastBehind + 1;
      const move = events[lead - 1];
      const loss = hp[lead - 1][2 - winner] - hp[lead][2 - winner];
      const margin = hp.at(-1)[winner+1] / maxHp[winner];
      const behind = hp.some(row => row[winner+1]/maxHp[winner] < row[2-winner]/maxHp[1-winner]);
      add("strong", story, behind ? "Comeback" : margin <= .1 ? "Narrow win" : "Decisive lead");
      const remaining = margin < .0001 ? "under 0.01" :
        (100 * margin).toLocaleString("en-US", { maximumFractionDigits: 2 });
      add("span", story, "On attack " + lead + ", P" + (winner + 1) + " used " +
        move.move + " to take " + fmt(loss) + " HP from P" + (2 - winner) + ". " +
        (lead === events.length ? "That ended the fight." : "P" + (winner + 1) +
        " stayed ahead in HP percentage from then on.") + " P" + (winner + 1) +
        " finished with " + remaining + "% HP.");
      const jump = add("button", story, "Inspect #" + lead, "btn outline");
      jump.onclick = () => jumpToAttack(lead);
      if (lead < events.length && !jumps.has(lead))
        jumps.set(lead, "Final HP% lead · " + lead);
    }
    for (const [turn, text] of [...jumps].sort((a, b) => a[0] - b[0])) {
      const btn = add("button", summary, text, "btn outline");
      btn.onclick = () => inspect(turn);
    }
    let guide, dots, width;
    const x = d3.scaleLinear().domain([0, events.length]);
    const y = d3.scaleLinear().domain([0, 100]).range([172, 14]);
    const colors = ["#ffae50", "#58e1ff"];
    const percent = (row, i) => (100 * row[i + 1]) / maxHp[i];
    const saga = mode === "Saga Power";
    const outcome = plan => plan.winner == null ? "Draw" : "P" + (plan.winner + 1) + " wins";
    if (winner == null) {
      const jump = add("button", story, "Inspect last exchange", "btn outline");
      jump.onclick = () => jumpToAttack(events.length);
    }
    const alternate = saga ? null : BattleEngine.plan(...pick, {typeAdv: !typeAdv, evolution:match.evolution});
    if (alternate) {
      const changed = alternate.winner !== winner;
      const explanation = add("div", scenarios, "", "rule-impact");
      add("b", explanation, changed ? "Type advantage changes the result. " : "Same outcome with either type setting. ");
      add("span", explanation, "With type advantage " + (typeAdv ? "off" : "on") +
        ", " + outcome(alternate) + " after " + alternate.events.length + " attacks" +
        (alternate.winner == null ? "." : " with " + fmt(alternate.events.at(-1).hp[alternate.winner]) + " HP."));
    }
    const scenarioLink = add("button", content, "Compare What If scenarios →", "btn outline scenario-link");
    scenarioLink.onclick = () => {
      showTab("what-if");
      whatIf.focus();
    };
    const insights = add("section", timelinePanel, "", "insights");
    add("h3", insights, "Battle momentum");
    const leadLabel = add("div", insights, "", "lead-label");
    const ribbon = add("div", insights, "", "lead-bars");
    ribbon.setAttribute("role","group");
    ribbon.setAttribute("aria-label","HP lead by attack. Use arrow keys, Home or End to inspect.");
    const leads = hp.map(row => percent(row,0)-percent(row,1));
    const describeLead = t => {
      const value = leads[t];
      if (!value) return "Level on HP percentage";
      return (value > 0 ? "P1" : "P2") + " leads by " +
        (Math.abs(value)<.05 ? "under 0.1" : fmt(Math.abs(value))) + " percentage points";
    };
    const bars = events.map(({turn}) => {
      const btn = add("button", ribbon, "", "lead-step");
      btn.title = "Attack " + turn + " · " + describeLead(turn);
      btn.setAttribute("aria-label", btn.title);
      btn.onclick = () => inspect(turn);
      btn.onkeydown = event => {
        const targets = {ArrowLeft:turn-1, ArrowRight:turn+1, Home:1, End:events.length};
        if (!Object.hasOwn(targets,event.key)) return;
        event.preventDefault();
        const next = Math.max(1, Math.min(events.length,targets[event.key]));
        inspect(next);
        bars[next-1].focus();
      };
      const mark = add("span", btn);
      const value = leads[turn];
      mark.style.height = Math.max(2,Math.abs(value)/2) + "%";
      mark.style[value >= 0 ? "bottom" : "top"] = "50%";
      mark.style.background = value === 0 ? "#bac6ce" : colors[value > 0 ? 0 : 1];
      return btn;
    });
    add("p", insights, "P1 above • P2 below. Select a bar to inspect the attack.");
    const breakdown = add("div",insights,"","damage-detail");
    function showDamage(event, turn) {
      breakdown.replaceChildren();
      if (!event) return;
      const side = event.attacker === 2 ? 0 : event.attacker;
      add("b",breakdown,"Attack " + turn + " · " + event.move);
      if (match.evolution) {
        const actors = event.forms.map((card,i)=>"P"+(i+1)+" "+card.name);
        add("div",breakdown,"At contact · "+actors.join(" vs "));
      }
      const parts = [];
      if (!saga) {
        const forms = event.forms || pick;
        const base = forms[side].atk * .32;
        const defense = (forms[1-side].def || 0) * .1;
        parts.push(fmt(base) + " base");
        if (defense) parts.push("− " + fmt(defense) + " defense");
        if (event.superHit) parts.push("× 1.65 super");
        if (event.mult !== 1) parts.push("× " + event.mult + " type");
      }
      parts.push(BattleEngine.damageLabel(event, fmt));
      add("div",breakdown,parts.join(" → "));
    }
    const efficiency = add("div", insights, "", "hit-stats");
    pick.forEach((fighter,i) => {
      const hits = events.filter(e => e.attacker === i || e.attacker === 2);
      const removed = maxHp[1-i] - hp.at(-1)[2-i];
      const card = add("div", efficiency);
      add("b", card, "P" + (i+1) + " · " + fighter.name).style.color = colors[i];
      add("strong", card, hits.length ? fmt(removed/hits.length) + " HP / hit" : "No attacks");
      add("span", card, fmt(removed) + " HP removed in " + hits.length + (hits.length === 1 ? " hit" : " hits"));
      const peak = hits.reduce((best,e) => !best || e.damage > best.damage ? e : best, null);
      if (peak) add("span",card,"Peak damage " + fmt(peak.damage) + " · #" + peak.turn);
    });
    if (transformationLog) timelinePanel.append(transformationLog);
    add("h3", scenarios, "What would change the result?");
    add("p", scenarios, "Each row changes one starting stat. The engine recalculates attack order, damage and the winner." + (match.evolution ? " Transformed card stats stay fixed." : ""));
    const controls = add("div", scenarios, "", "scenario-controls");
    const side = add("select", controls);
    side.setAttribute("aria-label","Fighter to adjust");
    pick.forEach((p,i) => add("option",side,"P"+(i+1)+" · "+p.name).value = i);
    side.value = winner === 0 ? 1 : 0;
    const stat = add("select",controls);
    stat.setAttribute("aria-label","Stat to adjust");
    const stats = saga ? {power:"Power"} : {atk:"Attack",hp:"Starting HP"};
    if (mode === "Dokkan") stats.def = "Defense";
    for (const [key,label] of Object.entries(stats)) add("option",stat,label).value=key;
    const table = add("table",scenarios,"","scenario-table");
    const headings = add("tr",add("thead",table));
    for (const label of ["Change","Stat","Result","Attacks","HP left"]) add("th",headings,label).scope = "col";
    const body = add("tbody",table);
    const sensitivity = add("p",scenarios,"","sensitivity");
    sensitivity.setAttribute("aria-live","polite");
    const trials = new Map();
    function compare() {
      const i = Number(side.value), key = stat.value, original = pick[i][key];
      body.replaceChildren();
      const simulate = delta => {
        const value = delta === 0 ? original : Math.max(key === "def" ? 0 : 1, Math.round(original*(100+delta)/100));
        if (value === original) return {value,plan:{winner,count:events.length,ending:events.at(-1).hp}};
        const cacheKey = i+"-"+key+"-"+value;
        if (trials.has(cacheKey)) return trials.get(cacheKey);
        const pair = [...pick];
        pair[i] = {...pair[i],[key]:value};
        const plan = BattleEngine.plan(...pair,{typeAdv, evolution:match.evolution});
        const result = {value,plan:{winner:plan.winner,count:plan.events.length,ending:plan.events.at(-1).hp}};
        trials.set(cacheKey,result);
        return result;
      };
      for (const delta of [-10,0,5,10,20]) {
        const {value,plan} = simulate(delta);
        const tr = add("tr",body);
        tr.className = !delta ? "original" : plan.winner !== winner ? "flipped" : "";
        const ending = plan.ending;
        const left = plan.winner == null ? ending.map(fmt).join(" / ") : fmt(ending[plan.winner]);
        for (const cell of [delta ? (delta>0?"+":"")+delta+"%" : "Actual",fmt(value),outcome(plan),plan.count,left])
          add("td",tr,cell);
      }
      let threshold;
      for (let step=1;step<=100;step++) {
        const delta = winner === i ? -step : step;
        const trial = simulate(delta);
        if (trial.plan.winner !== winner) {
          threshold = "First result change at " + (delta>0?"+":"") + delta + "% " +
            stats[key].toLowerCase() + " (" + fmt(trial.value) + "). " + outcome(trial.plan) + ".";
          break;
        }
      }
      sensitivity.textContent = (threshold || "Same result through " + (winner===i ? "−100%" : "+100%") + ".") +
        " Tested in 1% steps, rounded to whole stats. Minimum " + (key==="def" ? "0." : "1.");
    }
    side.onchange = stat.onchange = compare;
    compare();
    function jumpToAttack(turn) {
      showTab("timeline");
      resize();
      inspect(turn);
      input.focus();
    }
    function inspect(t) {
      const turn = Math.max(0, Math.min(events.length, Math.round(t)));
      record.turn = turn;
      leadLabel.textContent = (turn ? "Attack " + turn : "Start") + " · " + describeLead(turn);
      bars.forEach((bar,index) => {
        bar.tabIndex = index === Math.max(0,turn-1) ? 0 : -1;
        bar.setAttribute("aria-pressed",String(index+1===turn));
      });
      const selected = bars[turn-1];
      if (selected && ribbon.scrollWidth > ribbon.clientWidth) {
        const left = selected.offsetLeft;
        if (left < ribbon.scrollLeft || left + selected.offsetWidth > ribbon.scrollLeft + ribbon.clientWidth)
          ribbon.scrollLeft = left - ribbon.clientWidth / 2;
      }
      input.value = turn;
      const row = hp[turn],
        e = events[turn - 1];
      showDamage(e,turn);
      guide?.attr("x1", x(turn)).attr("x2", x(turn));
      dots?.attr("cx", x(turn)).attr("cy", (d) => y(percent(row, d.side)));
      const actor = e && (e.attacker === 2 ? "Clash" : "P" + (1 + e.attacker));
      const label = e
        ? "Attack " +
          turn +
          " · " +
          actor +
          " / " +
          e.move +
          " · " +
          BattleEngine.damageLabel(e, fmt)
        : "Starting HP";
      out.textContent =
        label +
        "   /   P1 " +
        fmt(row[1]) +
        " HP   ·   P2 " +
        fmt(row[2]) +
        " HP";
      if (energyReadout) {
        energyReadout.textContent = (turn ? "Energy after #"+turn : "Starting energy")+"  /  "+match.evolution.flatMap((form,i)=>{
          if (!form) return [];
          const energy=e?.energy[i] ?? 0;
          return ["P"+(i+1)+" · "+(energy===100 ? form.name : pick[i].name)+" · "+energy+"/100"];
        }).join("   /   ");
        for (const item of jumpButtons) item.jump.setAttribute("aria-pressed", String(item.turn===turn));
      }
      input.setAttribute("aria-valuetext", out.textContent + (energyReadout ? " · " + energyReadout.textContent : ""));
    }
    input.oninput = () => inspect(+input.value);
    chart.on("click", (event) =>
      inspect(x.invert(d3.pointer(event, chart.node())[0])),
    );
    resize = () => {
      const w = input.clientWidth;
      if (width === w || w < 1) return;
      width = w;
      chart
        .attr("viewBox", "0 0 " + width + " 202")
        .selectAll("*")
        .remove();
      x.range([42, width - 16]);
      chart
        .append("g")
        .attr("transform", "translate(42,0)")
        .call(
          d3
            .axisLeft(y)
            .ticks(4)
            .tickFormat((d) => d + "%")
            .tickSize(58 - width),
        );
      const stride = Math.max(
        1,
        Math.ceil(events.length / Math.max(2, Math.floor((width - 60) / 40))),
      );
      const ticks = d3
        .range(0, events.length - stride / 2, stride)
        .concat(events.length);
      chart
        .append("g")
        .attr("transform", "translate(0,172)")
        .call(d3.axisBottom(x).tickValues(ticks).tickFormat(d3.format("d")));
      const series = pick.map((r, side) => ({ side, key: r.id + "-" + side }));
      for (const { side: i, key } of series) {
        chart
          .append("path")
          .attr("data-record", key)
          .attr("fill", "none")
          .attr("stroke", colors[i])
          .attr("stroke-width", i ? 2.5 : 3)
          .attr("stroke-dasharray", i ? "7 3" : null)
          .attr(
            "d",
            d3
              .line()
              .curve(d3.curveStepAfter)
              .x((d) => x(d[0]))
              .y((d) => y(percent(d, i)))(hp),
          );
      }
      chart.selectAll(".form-mark").data(changes, d=>d.side+"-"+d.turn)
        .join("path").attr("class","form-mark")
        .attr("transform", d=>"translate("+x(d.turn)+","+y(percent(hp[d.turn],d.side))+")")
        .attr("d","M0 -9 L8 0 L0 9 L-8 0 Z").attr("fill","#101a26")
        .attr("stroke","#ffdc79").attr("stroke-width",2.5)
        .append("title").text(d=>"P"+(d.side+1)+" transformed after attack "+d.turn);
      guide = chart
        .append("line")
        .attr("y1", 12)
        .attr("y2", 172)
        .attr("stroke", "#fff9");
      dots = chart
        .selectAll("circle")
        .data(series, (d) => d.key)
        .join("circle")
        .attr("r", (d) => (d.side ? 4 : 6))
        .attr("class", "hp-marker")
        .attr("stroke", "white")
        .attr("fill", (d) => colors[d.side]);
      inspect(record.turn);
    };
    resize();
    if (!width) inspect(record.turn);
  }
  show(initial);
  observer.observe(timelinePanel);
  return () => observer.disconnect();
}
