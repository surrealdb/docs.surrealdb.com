import re
s = open('riaa.svg').read()
def paths(fill):
    for m in re.finditer(r'<path([^>]*)>', s):
        a = m.group(1)
        if f'fill="rgb({fill})"' not in a: continue
        d = re.search(r' d="([^"]*)"', a).group(1)
        t = re.search(r'transform="matrix\(([^)]*)\)"', a)
        a_, b, c, dd, e, f = [float(v) for v in t.group(1).split(',')] if t else (1, 0, 0, 1, 0, 0)
        n = [float(v) for v in re.findall(r'-?\d+\.?\d*', d)]
        xs = [a_*x + c*y + e for x, y in zip(n[::2], n[1::2])]; ys = [b*x + dd*y + f for x, y in zip(n[::2], n[1::2])]
        yield round(min(xs), 1), round(min(ys), 2), round(max(xs), 1), round(max(ys), 2)
for name, fill in [("A", "57.254028%, 75.292969%, 87.449646%"), ("B", "72.547913%, 86.665344%, 94.508362%")]:
    r = sorted(paths(fill)); print(name, len(r), r[:4], r[-3:])
heights = {}
for x0, y0, x1, y1 in paths("57.254028%, 75.292969%, 87.449646%"):
    if x1 < 560: heights[x0] = heights.get(x0, 0) + (y1 - y0)
xs = sorted({r[0] for fill in ["57.254028%, 75.292969%, 87.449646%", "72.547913%, 86.665344%, 94.508362%"] for r in paths(fill) if r[2] < 560})
pitch = 10.14
print("x count", len(xs), "cassette years", len(heights), "first", min(heights), "last", max(heights))
vals = {1973 + round((x - 102.1) / pitch): h / 0.16909 for x, h in heights.items()}
print(" ".join(f"{y}:{v:.0f}" for y, v in sorted(vals.items())))
