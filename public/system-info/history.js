(async () => {
	const data = await (await fetch("data.json")).json();
	const tags = data.tags.map((t, i) => ({ ...t, i }));
	const items = data.items;
	const last = tags.length - 1;
	const $ = (id) => document.getElementById(id);
	const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
	const present = (it, i) => it.ranges.some(([a, b]) => a <= i && i <= b);
	const gone = (it) => it.ranges.every(([, b]) => b < last);
	const ver = (t) => t.name;

	// The reports in the order a reader looks for them
	const order = ["$session", "$token", "$auth", "$access", "$scope", "session functions", "INFO FOR ROOT", "INFO FOR NS", "INFO FOR DB", "INFO FOR TABLE", "INFO FOR USER", "INFO FOR INDEX", "INFO FOR ROOT STRUCTURE", "INFO FOR NS STRUCTURE", "INFO FOR DB STRUCTURE", "INFO FOR TABLE STRUCTURE", "INFO FOR USER STRUCTURE", "EXPLAIN", "EXPLAIN FULL"];
	const groups = [...new Set(items.map((it) => it.group))].sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
	$("tl-group").innerHTML = `<option value="">All reports</option>` + groups.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join("");

	// Release lines, newest first
	const lineOf = (t) => t.name.split(".").slice(0, 2).join(".");
	const lines = [];
	for (const t of tags) {
		const key = lineOf(t);
		let l = lines.find((x) => x.key === key);
		if (!l) lines.push((l = { key, tags: [], first: t }));
		l.tags.push(t.i);
	}
	const num = (k) => k.split(".").map(Number);
	lines.sort((a, b) => { const [x, y] = [num(a.key), num(b.key)]; return y[0] - x[0] || y[1] - x[1]; });
	let band = false, prevYear = null;
	for (const l of lines) {
		l.year = l.first.date.slice(0, 4);
		if (l.year !== prevYear) { band = !band; prevYear = l.year; }
		l.band = band;
	}
	document.documentElement.style.setProperty("--n", lines.length);
	$("tl-axis").innerHTML = lines.map((l, k) => {
		const major = l.key.endsWith(".0") || k === 0;
		const showYear = k === 0 || lines[k - 1].year !== l.year;
		return `<span class="${major ? "" : "minor"}" title="${l.key}.x"><b>${l.key}</b><small>${showYear ? l.year : "&nbsp;"}</small></span>`;
	}).join("");
	const bandCells = lines.map((l) => `<i class="${l.band ? "band" : ""}"></i>`).join("");

	function runs(it) {
		const on = lines.map((l) => l.tags.some((i) => present(it, i)));
		const out = [];
		for (let k = 0; k < on.length; k++) {
			if (!on[k]) continue;
			let e = k;
			while (e + 1 < on.length && on[e + 1]) e++;
			out.push([k, e]);
			k = e;
		}
		return out;
	}

	function render() {
		const q = $("tl-q").value.trim().toLowerCase();
		const g = $("tl-group").value;
		const list = items
			.filter((it) => (!g || it.group === g) && (!q || it.path.toLowerCase().includes(q)) && (!$("tl-gone").checked || gone(it)))
			.sort((a, b) => (order.indexOf(a.group) + 1 || 99) - (order.indexOf(b.group) + 1 || 99) || a.path.localeCompare(b.path));
		$("tl-list").innerHTML = list.map((it) => {
			const bars = runs(it).map(([a, b]) => `<span class="bar" style="grid-column:${a + 1} / ${b + 2}"></span>`).join("");
			const name = g || it.path.startsWith(it.group) ? esc(it.path) : `${esc(it.group)}: ${esc(it.path)}`;
			return `<div class="row${gone(it) ? " removed" : ""}" data-i="${items.indexOf(it)}"><span class="name">${name}</span><span class="track"><span class="cols">${bandCells}</span><span class="bars">${bars}</span></span></div>`;
		}).join("");
		$("tl-count").textContent = `${list.length} shown, ${list.filter(gone).length} of them not in ${ver(tags[last])}.`;
	}
	$("tl-q").oninput = render;
	$("tl-group").onchange = render;
	$("tl-gone").onchange = render;
	render();

	const tip = $("tip");
	function describe(it) {
		const r = it.ranges.map(([a, b]) => (a === b ? ver(tags[a]) : `${ver(tags[a])} to ${ver(tags[b])}`)).join(", ");
		return `<b>${esc(it.path)}</b><br>${esc(it.group)}<br>${esc(it.kind)}<br><br>${esc(r)}`;
	}
	$("tl-rows").addEventListener("mousemove", (e) => {
		const row = e.target.closest(".row");
		if (!row) { tip.style.display = "none"; return; }
		tip.innerHTML = describe(items[+row.dataset.i]);
		tip.style.display = "block";
		const w = tip.offsetWidth, h = tip.offsetHeight;
		tip.style.left = Math.min(e.clientX + 14, innerWidth - w - 8) + "px";
		tip.style.top = (e.clientY + 14 + h > innerHeight ? e.clientY - h - 10 : e.clientY + 14) + "px";
	});
	$("tl-rows").addEventListener("mouseleave", () => (tip.style.display = "none"));
})();
