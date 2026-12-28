import { createWasmEngines } from "@surrealdb/wasm";
import init from "@surrealdb/wasm-native";
import { Surreal } from "surrealdb";
import captures from "../results.json";
import cassettes from "../cassettes.surql" with { type: "text" };
import telegrams from "../telegrams.surql" with { type: "text" };
import derive from "./derive.surql" with { type: "text" };
import schema from "./schema.surql" with { type: "text" };

const FIRST = 1830;
const LAST = 2030;

// `forward` is shown on reaching the milestone year, `back` on going back past it.
const TEXT = {
	"thing:telegram": {
		invented: ["The telegram is invented", "The telegram is not invented yet"],
		common: ["Telegrams are becoming the norm", "Telegrams are not yet the norm"],
		height: ["Telegrams are everywhere", "Telegrams are common, but not yet everywhere"],
		declining: ["Telegram use is falling", "Telegrams are everywhere"],
		niche: ["Telegrams are no longer the norm", "Plenty of people still send telegrams"],
		rare: ["Telegrams are nearly gone: mostly of interest to historians", "Some people still send telegrams"],
	},
	"thing:cassette": {
		invented: ["The audio cassette is invented", "The audio cassette is not invented yet"],
		common: ["Cassettes are becoming the norm", "Cassettes are not yet the norm"],
		height: ["Cassettes are everywhere", "Cassettes are common, but not yet everywhere"],
		declining: ["Cassette sales are falling", "Cassettes are everywhere"],
		niche: ["Cassettes are no longer the norm", "Plenty of people still buy cassettes"],
		rare: ["Cassettes are nearly gone: mostly of interest to collectors", "Some people still buy cassettes"],
	},
	"thing:flash": {
		invented: ["Adobe Flash is invented", "Adobe Flash is not invented yet"],
		common: ["Adobe Flash is becoming the norm", "Adobe Flash is still new: few websites use it"],
		height: ["Adobe Flash is everywhere", "Adobe Flash is common, but not yet everywhere"],
		declining: ["Adobe Flash use is falling", "Adobe Flash is everywhere"],
		niche: ["Only some websites still use Adobe Flash", "Plenty of websites still use Adobe Flash"],
		rare: ["Adobe Flash is nearly gone: mostly of interest to historians and collectors", "Some websites are still using Adobe Flash"],
	},
};

const COLOUR = { "thing:telegram": 0, "thing:flash": 1, "thing:cassette": 2 };

const PHASE = {
	none: "Not invented yet",
	invented: "New",
	common: "Becoming the norm",
	height: "At its height",
	declining: "Falling",
	niche: "Used by some",
	rare: "Nearly gone",
};

const el = (id) => document.getElementById(id);
const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

await init({ module_or_path: new URL(document.body.dataset.engine ?? "engine.wasm", location.href) });
const db = new Surreal({ engines: createWasmEngines() });
await db.connect("mem://");
await db.use({ namespace: "demo", database: "demo" });
await db.query(schema);
await db.query("INSERT INTO capture $rows", {
	rows: captures.map((c) => ({ ...c, url: c.url ?? "", embedded: c.markers.some((m) => m !== "swfobject") })),
});
await db.query(telegrams);
await db.query(cassettes);
await db.query(derive);

const [things, yearly, points, evidence] = await db.query(`
	SELECT * FROM thing ORDER BY invented;
	SELECT * FROM yearly ORDER BY year;
	SELECT * FROM point ORDER BY year;
	SELECT year, host, url FROM capture WHERE known AND embedded ORDER BY year, host;
`);

const of = (rows, thing) => rows.filter((r) => String(r.thing) === String(thing.id));
const series = Object.fromEntries(things.map((t) => [String(t.id), of(yearly, t)]));

// ---- charts ----
const W = 520;
const H = 150;
const x = (year) => ((year - FIRST) / (LAST - FIRST)) * W;
const y = (share) => H - (Math.min(share, 100) / 100) * (H - 8);

function chart(thing) {
	const rows = series[String(thing.id)];
	// Room for single samples that lie above the pooled peak
	const scale = thing.peak / Math.max(thing.peak, ...of(points, thing).map((p) => p.raw ?? p.value));
	const y = (share) => H - (Math.min(share * scale, 100) / 100) * (H - 8);
	const solid = [];
	const dashed = [];
	for (let i = 1; i < rows.length; i++) {
		const [a, b] = [rows[i - 1], rows[i]];
		if (a.basis === "not invented") continue;
		const known = (r) => ["counted", "sampled", "reported"].includes(r.basis);
		(known(a) && known(b) ? solid : dashed).push(`M${x(a.year)} ${y(a.share)}L${x(b.year)} ${y(b.share)}`);
	}
	const alive = rows.filter((r) => r.basis !== "not invented");
	const band = `M${alive.map((r) => `${x(r.year)} ${y(r.high)}`).join("L")}L${[...alive].reverse().map((r) => `${x(r.year)} ${y(r.low)}`).join("L")}Z`;
	const dots = of(points, thing).map((p) => `<circle cx="${x(p.year)}" cy="${y(((p.raw ?? p.value) * 100) / thing.peak)}" r="${p.basis === "counted" ? 1.6 : 3.5}"/>`).join("");
	return `<svg viewBox="0 -4 ${W} ${H + 22}" role="img" aria-label="${escape(thing.name)} as a share of its peak, by year">
		<line class="axis" x1="0" x2="${W}" y1="${H}" y2="${H}"/>
		<path class="band" d="${band}"/>
		<path class="line" d="${solid.join("")}"/>
		<path class="line dashed" d="${dashed.join("")}"/>
		<g class="dots">${dots}</g>
		<line class="cursor" data-cursor x1="0" x2="0" y1="0" y2="${H}"/>
		${[1850, 1900, 1950, 2000].map((v) => `<text x="${x(v)}" y="${H + 14}">${v}</text>`).join("")}
	</svg>`;
}

el("cards").innerHTML = things
	.map((t, i) => `<article class="card c${COLOUR[String(t.id)]}" data-thing="${t.id}">
		<header><h2>${escape(t.name)}</h2><span class="phase"></span></header>
		<p class="level"></p>
		<p class="detail"></p>
		${chart(t)}
		<div class="evidence"></div>
	</article>`)
	.join("");

// ---- state for one year ----
const phaseAt = (thing, year) => thing.milestones.filter((m) => year >= m.year).at(-1)?.kind ?? "none";

function detail(thing, row, year) {
	const t = String(thing.id);
	if (row.basis === "not invented") return `First in use in ${thing.invented}`;
	const known = of(points, thing).find((p) => p.year === year);
	if (t === "thing:flash") {
		if (known) {
			const alone = `Found on ${known.found} of ${known.checked} front pages sampled in ${year}`;
			return known.checked === known.pooled_checked ? alone : `${alone}, and ${known.pooled_found} of ${known.pooled_checked} with the samples either side`;
		}
		return `About ${row.value.toFixed(1)}% of front pages (${row.basis}, not sampled)`;
	}
	if (t === "thing:cassette") {
		const sold = row.value >= 1 ? `${Math.round(row.value)} million` : row.value >= 0.001 ? `${Math.round(row.value * 1000).toLocaleString("en-GB")} thousand` : "under 1,000";
		return known ? `${sold} sold in the US (read from the RIAA chart)` : `${sold.startsWith("under") ? "Under 1,000" : `About ${sold}`} sold in the US (${row.basis}, no figure for ${year})`;
	}
	const count = row.value >= 1000 ? `${Math.round(row.value / 1000)} million` : `${Math.round(row.value * 1000).toLocaleString("en-GB")}`;
	return known ? `${count} messages (${known.basis}, ${known.scope ?? "US"})` : `About ${count} messages (${row.basis}, no figure for ${year})`;
}

function proof(thing, year) {
	const known = of(points, thing);
	const near = known.reduce((best, p) => (Math.abs(p.year - year) < Math.abs(best.year - year) ? p : best));
	if (String(thing.id) === "thing:telegram") {
		return year < thing.invented ? "" : `<p>Nearest figure: ${near.year}. ${escape(near.source)}</p>`;
	}
	if (year < thing.invented) return "";
	if (String(thing.id) === "thing:cassette") return `<p>Nearest figure: ${near.year}. ${escape(near.source)}</p>`;
	const pages = evidence.filter((e) => e.year === near.year);
	if (!pages.length) return `<p>Nearest sample: ${near.year}. No sampled page used Flash.</p>`;
	const links = pages.map((p) => `<a href="${escape(p.url.replace("id_/", "/"))}" target="_blank" rel="noreferrer">${escape(p.host)}</a>`).join(", ");
	return `<p>Archived pages using Flash in ${near.year}: ${links}</p>`;
}

function render(year) {
	el("year").textContent = year;
	el("slider").value = year;
	for (const thing of things) {
		const card = document.querySelector(`[data-thing="${thing.id}"]`);
		const row = series[String(thing.id)][year - FIRST];
		const share = row.share;
		card.querySelector(".phase").textContent = PHASE[phaseAt(thing, year)];
		card.querySelector(".level").textContent = row.basis === "not invented" ? "0%" : share < 0.1 ? "under 0.1%" : `${share < 10 ? share.toFixed(1) : Math.round(share)}%`;
		card.querySelector(".detail").textContent = detail(thing, row, year);
		card.querySelector(".evidence").innerHTML = proof(thing, year);
		const cursor = card.querySelector("[data-cursor]");
		cursor.setAttribute("x1", x(year));
		cursor.setAttribute("x2", x(year));
		card.classList.toggle("absent", row.basis === "not invented");
	}
}

// ---- notifications ----
function notify(index, year, message, direction) {
	const toast = document.createElement("div");
	toast.className = `toast c${index}`;
	toast.innerHTML = `<b>${direction > 0 ? "▶" : "◀"} ${year}</b><span>${escape(message)}</span>`;
	el("toasts").prepend(toast);
	while (el("toasts").children.length > 4) el("toasts").lastChild.remove();
	setTimeout(() => toast.remove(), 7000);
}

let current = 2026;
function goTo(year) {
	const direction = Math.sign(year - current);
	if (!direction) return;
	const crossed = things.flatMap((thing) =>
		thing.milestones
			.filter((m) => (direction > 0 ? m.year > current && m.year <= year : m.year <= current && m.year > year))
			.map((m) => ({ index: COLOUR[String(thing.id)], year: m.year, text: TEXT[String(thing.id)][m.kind][direction > 0 ? 0 : 1] })),
	);
	crossed.sort((a, b) => (a.year - b.year) * direction);
	for (const c of crossed) notify(c.index, direction > 0 ? c.year : c.year - 1, c.text, direction);
	current = year;
	render(year);
}

let timer;
function play(direction) {
	const same = timer && el(direction > 0 ? "forward" : "back").classList.contains("on");
	clearInterval(timer);
	timer = undefined;
	el("back").classList.remove("on");
	el("forward").classList.remove("on");
	if (same) return;
	el(direction > 0 ? "forward" : "back").classList.add("on");
	timer = setInterval(() => {
		const next = current + direction;
		if (next < FIRST || next > LAST) return play(direction);
		goTo(next);
	}, 220);
}

el("slider").addEventListener("input", (e) => goTo(Number(e.target.value)));
el("back").addEventListener("click", () => play(-1));
el("forward").addEventListener("click", () => play(1));
render(current);
document.body.classList.add("ready");
