import re, json, os, html

def strip(s):
    s = re.sub(r"<!--.*?-->", "", s)
    s = re.sub(r"<[^>]+>", "", s)
    return html.unescape(s).strip()

items = []
problems = []
for n in range(1, 138):
    h = open(f"raw/{n:03d}.html", encoding="utf-8").read()
    m = re.search(r"<title>(.*?)</title>", h, re.S)
    ttitle = strip(m.group(1)) if m else ""
    m = re.search(r'<h2 class="text-\[26px\][^"]*">(.*?)</h2>', h, re.S)
    h2 = strip(m.group(1)) if m else ""
    m = re.search(r'<p class="text-sm text-ink-faint mt-2">(.*?)</p>', h, re.S)
    ref = strip(m.group(1)) if m else ""
    ref = ref.replace("📖", "").strip()
    # body section
    i = h.find(">내용</h2>")
    j = h.find("개요</h2>", i) if i > 0 else -1
    body_html = h[i:j] if i > 0 else ""
    ps = re.findall(r'<p class="([^"]*)">(.*?)</p>', body_html, re.S)
    lines = []
    for cls, txt in ps:
        t = re.sub(r"\s+", " ", strip(txt)).strip()
        if not t:
            continue
        bold = "font-bold" in cls
        role = "다같이" if t.startswith("(다같이)") else ("회중" if bold else "인도자")
        t = re.sub(r"^\(다같이\)\s*", "", t)
        lines.append({"role": role, "text": t})
    # title: "1번 시편 1편 다운로드" -> "시편 1편"
    title = re.sub(r"^\d+번\s*", "", h2)
    title = re.sub(r"\s*다운로드$", "", title).strip()
    if not lines or not title or not ref:
        problems.append((n, title, ref, len(lines)))
    items.append({"no": n, "title": title, "ref": ref, "lines": lines})

json.dump(items, open("raw_parsed.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("items", len(items))
print("problems", problems)
for it in items[:3] + items[135:]:
    print(it["no"], it["title"], "|", it["ref"], "|", len(it["lines"]), it["lines"][:2])
roles = {}
for it in items:
    for l in it["lines"]:
        roles[l["role"]] = roles.get(l["role"], 0) + 1
print(roles)
# items without 다같이
print("no 다같이:", [it["no"] for it in items if not any(l["role"] == "다같이" for l in it["lines"])])
print("total lines", sum(len(it["lines"]) for it in items))
