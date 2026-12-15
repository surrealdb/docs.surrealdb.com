(async () => {
	const data = await (await fetch("data.json")).json();
	const tags = data.tags.map((name, i) => ({ name, i }));
	const items = data.items;
	const last = tags.length - 1;
	const $ = (id) => document.getElementById(id);
	const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
	const present = (it, i) => it.ranges.some(([a, b]) => a <= i && i <= b);
	const gone = (it) => it.ranges.every(([, b]) => b < last);
	const base = (it) => present(it, 0);
	const ver = (t) => t.name;

	const groups = [...new Set(items.map((it) => it.group))].sort((a, b) => a.localeCompare(b));
	$("tl-group").innerHTML = `<option value="">All namespaces</option>` + groups.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join("");
	const firstName = ver(tags[0]);
	$("tl-show").options[1].textContent = `In ${firstName}`;
	$("tl-show").options[2].textContent = `Added since ${firstName}`;

	// Release lines, newest first
	const lineOf = (t) => t.name.split(".").slice(0, 2).join(".");
	const lines = [];
	for (const t of tags) {
		const key = lineOf(t);
		let l = lines.find((x) => x.key === key);
		if (!l) lines.push((l = { key, tags: [] }));
		l.tags.push(t.i);
	}
	const num = (k) => k.split(".").map(Number);
	lines.sort((a, b) => { const [x, y] = [num(a.key), num(b.key)]; return y[0] - x[0] || y[1] - x[1]; });
	let band = false, prevMajor = null;
	for (const l of lines) {
		const major = l.key.split(".")[0];
		if (major !== prevMajor) { band = !band; prevMajor = major; }
		l.band = band;
	}
	document.documentElement.style.setProperty("--n", lines.length);
	$("tl-axis").innerHTML = lines.map((l) => `<span title="${l.key}.x"><b>${l.key}</b><small>&nbsp;</small></span>`).join("");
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
		const show = $("tl-show").value;
		const list = items
			.filter((it) => (!g || it.group === g) && (!q || it.name.toLowerCase().includes(q)))
			.filter((it) => !show || (show === "base" && base(it)) || (show === "added" && !base(it)) || (show === "gone" && gone(it)))
			.sort((a, b) => a.name.localeCompare(b.name));
		$("tl-list").innerHTML = list.map((it) => {
			const bars = runs(it).map(([a, b]) => `<span class="bar" style="grid-column:${a + 1} / ${b + 2}"></span>`).join("");
			const label = it.link ? `<a href="${esc(it.link)}" target="_top">${esc(it.name)}</a>` : esc(it.name);
			return `<div class="row${gone(it) ? " removed" : ""}${it.kind === "constant" ? " constant" : ""}" data-i="${items.indexOf(it)}"><span class="name">${label}</span><span class="track"><span class="cols">${bandCells}</span><span class="bars">${bars}</span></span></div>`;
		}).join("");
		$("tl-count").textContent = `${list.length} shown, ${list.filter(gone).length} of them not in ${ver(tags[last])}. Constants are drawn in orange.`;
	}
	$("tl-q").oninput = render;
	$("tl-group").onchange = render;
	$("tl-show").onchange = render;
	render();

	const tip = $("tip");
	function describe(it) {
		const r = it.ranges.map(([a, b]) => (a === b ? ver(tags[a]) : `${ver(tags[a])} to ${ver(tags[b])}`)).join(", ");
		return `<b>${esc(it.name)}</b><br>${esc(it.kind)}<br><br>${esc(r)}`;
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
