import os, time, urllib.request, sys

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
base = "https://bibletoppt.com/responsive-reading/new/txt/"
os.makedirs("raw", exist_ok=True)
start = int(sys.argv[1]); end = int(sys.argv[2])
for n in range(start, end + 1):
    p = f"raw/{n:03d}.html"
    if os.path.exists(p) and os.path.getsize(p) > 20000:
        continue
    req = urllib.request.Request(base + f"{n:03d}", headers={"User-Agent": UA})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                data = r.read()
            open(p, "wb").write(data)
            print(n, "ok", len(data), flush=True)
            break
        except Exception as e:
            print(n, "retry", attempt, e, flush=True)
            time.sleep(2)
    time.sleep(0.6)
