// Completed plans are separate from the editable lineup. Only this view needs D3.
export function review(main, history, initial, stages, select, replay) {
  const panel = document.createElement("section");
  panel.className = "chart-panel report";
  main.append(panel);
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
        mode +
        " / " +
        pick.map((p) => p.name).join(" vs ") +
        " / " +
        result,
    ).value = index;
  });
  list.value = history.indexOf(initial);
  const play = add("button", header, "▶ REPLAY", "btn primary");
  const content = add("div", panel);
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
        : pick[winner].name +
            " wins with " +
            fmt(hp.at(-1)[winner + 1]) +
            " HP",
    );
    const story = add("div", content, "", "match-story");
    if (winner === null) {
      add("strong", story, match.reason === "Turn limit" ? "Turn limit" : "Double knockout");
      add("span", story, "Final HP · P1 " + fmt(hp.at(-1)[1]) + " / P2 " + fmt(hp.at(-1)[2]));
    }
    add("div", content, "HP remaining (%)   /   Attack number", "axis-title");
    const key = add("div", content, "", "hp-key");
    pick.forEach((r, i) => {
      const side = add("div", key);
      add("b", side, "P" + (i + 1) + " · " + r.name);
      add("small", side, r.title + " / " + r.basis);
    });
    const chart = d3
      .select(content)
      .append("svg")
      .attr("role", "img")
      .attr(
        "aria-label",
        "Remaining HP as a percentage of each fighter’s starting HP by attack. Use the slider to inspect each attack.",
      );
    const input = add("input", content, "", "scrub");
    input.type = "range";
    input.min = 0;
    input.max = events.length;
    input.value = record.turn;
    input.setAttribute("aria-label", "Inspect attack number");
    const out = add("output", content, "", "readout");
    const summary = add("div", content, "", "highlights");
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
      jump.onclick = () => { inspect(lead); input.focus(); };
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
    function inspect(t) {
      const turn = Math.max(0, Math.min(events.length, Math.round(t)));
      record.turn = turn;
      input.value = turn;
      const row = hp[turn],
        e = events[turn - 1];
      guide.attr("x1", x(turn)).attr("x2", x(turn));
      dots.attr("cx", x(turn)).attr("cy", (d) => y(percent(row, d.side)));
      const actor = e && (e.attacker === 2 ? "Clash" : "P" + (1 + e.attacker));
      const label = e
        ? "Attack " +
          turn +
          " · " +
          actor +
          " / " +
          e.move +
          " · " +
          fmt(e.damage) +
          " damage" +
          (e.attacker === 2 ? " each" : "")
        : "Starting HP";
      const loss =
        e && e.attacker !== 2
          ? hp[turn - 1][2 - e.attacker] - row[2 - e.attacker]
          : null;
      const actual =
        loss != null && e.damage - loss > 0.001
          ? " (" + fmt(loss) + " HP lost)"
          : "";
      out.textContent =
        label +
        actual +
        "   /   P1 " +
        fmt(row[1]) +
        " HP   ·   P2 " +
        fmt(row[2]) +
        " HP";
      input.setAttribute("aria-valuetext", out.textContent);
    }
    input.oninput = () => inspect(+input.value);
    chart.on("click", (event) =>
      inspect(x.invert(d3.pointer(event, chart.node())[0])),
    );
    resize = () => {
      const w = Math.floor(content.clientWidth);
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
        .attr("stroke", "white")
        .attr("fill", (d) => colors[d.side]);
      inspect(record.turn);
    };
    resize();
  }
  show(initial);
  observer.observe(content);
  return () => observer.disconnect();
}
