// Pilot: share of front pages using Flash or framesets, sampled per year from
// web directories as they were listed in that year.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const CACHE = `${import.meta.dir}/../cache`;
const PER_YEAR = 35;
const TOPICS = ["Recreation/Travel", "Entertainment/Music", "Recreation/Automotive", "Science/Biology", "Business_and_Economy/Shopping_and_Services/Toys_and_Games"];
const DMOZ_TOPICS = ["Recreation/Travel", "Arts/Music", "Recreation/Autos", "Science/Biology", "Shopping/Toys_and_Games"];
const DIRECTORIES: Record<number, { base: string; topics: string[] }> = {
    1998: { base: "http://www.yahoo.com/", topics: TOPICS },
    2000: { base: "http://dir.yahoo.com/", topics: TOPICS },
    2002: { base: "http://dir.yahoo.com/", topics: TOPICS },
    2006: { base: "http://dir.yahoo.com/", topics: TOPICS },
    2008: { base: "http://dir.yahoo.com/", topics: TOPICS },
    2012: { base: "http://dir.yahoo.com/", topics: TOPICS },
    2014: { base: "http://www.dmoz.org/", topics: DMOZ_TOPICS },
    2018: { base: "https://curlie.org/en/", topics: DMOZ_TOPICS },
    2020: { base: "https://curlie.org/en/", topics: DMOZ_TOPICS },
    2004: { base: "http://dir.yahoo.com/", topics: TOPICS },
    2010: { base: "http://dir.yahoo.com/", topics: TOPICS },
    2016: { base: "http://www.dmoz.org/", topics: DMOZ_TOPICS },
    2022: { base: "https://curlie.org/en/", topics: DMOZ_TOPICS },
};
const NOT_SAMPLES = /(^|\.)(yahoo|yimg|dmoz|dmoztools|curlie|archive|google|bing|duckduckgo|ask|aol|ecosia|gigablast|yandex|baidu|mozilla|facebook|twitter|youtube|wikipedia|resource-zone|searx|startpage|qwant)\.[a-z.]+$/i;

type Page = { status: number; url: string; body: string };

let last = 0;
async function get(url: string): Promise<Page | null> {
    const file = `${CACHE}/${createHash("sha1").update(url).digest("hex")}.json`;
    if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
    for (let attempt = 0; attempt < 3; attempt++) {
        await Bun.sleep(Math.max(0, last + 1500 - Date.now()));
        last = Date.now();
        try {
            const res = await fetch(url, { headers: { "user-agent": "fade-pilot/0.1" }, signal: AbortSignal.timeout(45_000) });
            if (res.status === 429 || res.status >= 500) {
                await Bun.sleep(20_000);
                continue;
            }
            const page = { status: res.status, url: res.url, body: (await res.text()).slice(0, 600_000) };
            writeFileSync(file, JSON.stringify(page));
            return page;
        } catch {
            await Bun.sleep(10_000);
        }
    }
    return null;
}

const archived = (year: number, url: string) => get(`https://web.archive.org/web/${year}0601000000id_/${url}`);
const hrefs = (html: string) => [...html.matchAll(/<a\s[^>]*?href\s*=\s*["']?([^"' >]+)/gi)].map((m) => m[1]!);

/** The target of a directory link, with redirect wrappers removed. */
function external(href: string): string | null {
    let target = href;
    if (target.includes("*")) target = target.slice(target.lastIndexOf("*") + 1);
    try {
        if (/^https?%3a/i.test(target)) target = decodeURIComponent(target);
        if (!/^https?:\/\//i.test(target)) return null;
        const host = new URL(target).hostname.toLowerCase();
        return NOT_SAMPLES.test(host) || !host.includes(".") ? null : host.replace(/^www\./, "");
    } catch {
        return null;
    }
}

/** Sites listed under a topic, going down into subcategories. */
async function listed(year: number, base: string, topic: string): Promise<string[]> {
    const root = `${base}${topic}/`;
    const hosts = new Set<string>();
    const queue = [root];
    const seen = new Set<string>();
    let pages = 0;
    while (queue.length && pages < 7 && hosts.size < 25) {
        const url = queue.shift()!;
        if (seen.has(url)) continue;
        seen.add(url);
        const page = await archived(year, url);
        pages++;
        if (!page || page.status !== 200) continue;
        for (const href of hrefs(page.body)) {
            const host = external(href);
            if (host) {
                hosts.add(host);
                continue;
            }
            const path = href.replace(/^(https?:\/\/[^/]+)?(\/web\/\d+[a-z_]*\/https?:\/\/[^/]+)?/i, "").replace(/^\/en\//, "/");
            const at = path.indexOf(`/${topic}/`);
            if (at === 0 && path.length > topic.length + 2 && !path.includes("?")) queue.push(`${base}${path.slice(1)}`);
        }
    }
    console.log(`${year} ${topic}: ${hosts.size} sites from ${pages} pages`);
    return [...hosts];
}

/** A repeatable pseudo-random order. */
const shuffled = (items: string[], year: number) => {
    const key = (s: string) => createHash("sha1").update(`${year}:${s}`).digest("hex");
    return [...items].sort((a, b) => key(a).localeCompare(key(b)));
};

const FLASH: [string, RegExp][] = [
    ["swf", /\.swf\b/i],
    ["classid", /D27CDB6E-AE6D/i],
    ["mime", /application\/x-shockwave-flash/i],
    ["swfobject", /swfobject/i],
    ["adobe-loader", /AC_FL_RunContent/],
];
const strip = (html: string) => {
    let current = html;
    let previous: string;
    do {
        previous = current;
        current = current.replace(/<!--[\s\S]*?-->/g, "");
    } while (current !== previous);
    return current;
};
const flashMarkers = (html: string) => FLASH.filter(([, re]) => re.test(html)).map(([name]) => name);

async function check(year: number, host: string) {
    const page = await archived(year, `http://${host}/`);
    const capture = page?.url.match(/\/web\/(\d{4})(\d{2})/);
    const months = capture ? Math.abs((Number(capture[1]) - year) * 12 + Number(capture[2]) - 6) : Infinity;
    const base = { year, host, url: page?.url ?? null };
    if (!page || page.status !== 200 || months > 12 || page.body.length < 200) {
        return { ...base, known: false, flash: false, frameset: false, markers: [] as string[] };
    }
    const html = strip(page.body);
    const frameset = /<frameset[\s>]/i.test(html);
    const markers = new Set(flashMarkers(html));
    if (frameset) {
        const frames = [...html.matchAll(/<frame\s[^>]*?src\s*=\s*["']?([^"' >]+)/gi)].slice(0, 3);
        for (const [, src] of frames) {
            try {
                if (/\.swf\b/i.test(src!)) continue;
                const inner = await archived(year, new URL(src!, `http://${host}/`).href);
                if (inner?.status === 200) for (const m of flashMarkers(strip(inner.body))) markers.add(m);
            } catch {}
        }
    }
    return { ...base, known: true, flash: markers.size > 0, frameset, markers: [...markers] };
}

const results: Awaited<ReturnType<typeof check>>[] = [];
for (const [key, { base, topics }] of Object.entries(DIRECTORIES)) {
    const year = Number(key);
    const perTopic: string[][] = [];
    for (const topic of topics) perTopic.push(shuffled(await listed(year, base, topic), year));
    // Take the topics in turn, so that no single topic dominates a year.
    const order: string[] = [];
    for (let i = 0; i < 25; i++) for (const hosts of perTopic) if (hosts[i] && !order.includes(hosts[i]!)) order.push(hosts[i]!);
    const sample = order.slice(0, PER_YEAR);
    for (const host of sample) results.push(await check(year, host));
    const rows = results.filter((r) => r.year === year);
    const known = rows.filter((r) => r.known);
    console.log(`== ${year}: sampled ${rows.length}, known ${known.length}, flash ${known.filter((r) => r.flash).length}, frameset ${known.filter((r) => r.frameset).length}`);
    writeFileSync(`${import.meta.dir}/../results.json`, JSON.stringify(results, null, 1));
}
