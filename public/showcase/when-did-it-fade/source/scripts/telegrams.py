# Thousands of messages, transcribed from Historical Statistics of the United States,
# Colonial Times to 1970, chapter R, pages 787-789.
import csv, json
root = __file__.rsplit('/', 2)[0]
def run(last, values, step): return {last + i * step: int(v) for i, v in enumerate(values.split())}
# Series R 48, Western Union only, 1867-1910
wu = run(1867, "5879 6405 7935 9158 10646 12444 14457 16329 17154 18730 21159 23919 25070 29216 32500 38842 41181 42076 42097 43290 47395 51464 54108 55879 59148 62387 66592 58632 58307 58760 58152 62174 61398 63168 65657 69375 69791 67904 67477 71487 74805 62371 68053 75135", 1)
# Series R 56, the whole domestic industry, 1917-1970
all_ = run(1917, "129273 134031 139435 155884 139544 149219 158468 162700 185187 203035 203365 211559 234050 211971 183373 143075 143553 155215 176250 193566 200711 185639 189055 191645 210928 223148 231692 225462 236169 212072 213780 191013 175823 178904 180151 151712 162188 152582 153910 151600 143947 131867 130993 124319 117263 112487 104220 97448 94302 92682 89078 85645 77059 69679", 1)
assert len(wu) == 44 and len(all_) == 54 and max(wu) == 1910 and max(all_) == 1970
src = "Historical Statistics of the United States, Colonial Times to 1970"
rows = [{"year": y, "thousands": v, "scope": "Western Union", "source": src + ", series R 48"} for y, v in wu.items()]
rows += [{"year": y, "thousands": v, "scope": "all domestic companies", "source": src + ", series R 56"} for y, v in all_.items()]
rows.append({"year": 2005, "thousands": 20, "scope": "Western Union", "source": "company spokesman, reported in 2006 (about 20,000)"})
with open(root + "/telegrams.csv", "w") as f:
    w = csv.DictWriter(f, rows[0].keys()); w.writeheader(); w.writerows(rows)
open(root + "/telegrams.surql", "w").write("INSERT INTO telegrams " + json.dumps(rows) + ";\n")
print(len(rows), max(rows, key=lambda r: r["thousands"])["year"])
