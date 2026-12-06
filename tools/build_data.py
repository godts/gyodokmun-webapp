import json, re

items = json.load(open("raw_parsed.json"))

CATS = [
    ("worship", "주일·예배", range(1, 88)),
    ("advent", "대림·성탄", range(115, 124)),
    ("lent", "사순·고난·부활", range(124, 135)),
    ("spirit", "성령·감사·추수", [105, 106, 110, 113, 135, 136, 137]),
    ("rite", "성례·헌신·특별", list(range(88, 95)) + list(range(99, 105)) + [107, 108, 109]),
]
catmap = {}
for code, label, rng in CATS:
    for n in rng:
        catmap[n] = code
extra = {"worship": [95, 96, 97, 98, 111, 112, 114]}
for code, ns in extra.items():
    for n in ns:
        catmap[n] = code

missing = [n for n in range(1, 138) if n not in catmap]
assert not missing, missing

ROLE = {"인도자": "L", "회중": "C", "다같이": "A"}
out = []
for it in items:
    n = it["no"]
    out.append({
        "no": n,
        "title": it["title"],
        "ref": it["ref"],
        "cat": catmap[n],
        "lines": [{"r": ROLE[l["role"]], "t": l["text"]} for l in it["lines"]],
    })

data = {
    "title": "교독문",
    "edition": "새찬송가 교독문 (개역개정) 1~137",
    "cats": [{"code": c, "label": l} for c, l, _ in CATS],
    "items": out,
}
json.dump(data, open("../data/gyodokmun.json", "w"), ensure_ascii=False, separators=(",", ":"))

# summary
from collections import Counter
c = Counter(i["cat"] for i in out)
print("items", len(out), dict(c))
print("lines", sum(len(i["lines"]) for i in out))
print("bytes", len(open("../data/gyodokmun.json", "rb").read()))
