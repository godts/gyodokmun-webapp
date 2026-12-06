/* 교독문 — 새찬송가 교독문 1~137 */
(function () {
  "use strict";

  var DATA_URL = "data/gyodokmun.json";
  var LS = {
    theme: "gyodok.theme.v1",
    fs: "gyodok.fs.v1",
    recent: "gyodok.recent.v1",
    fav: "gyodok.fav.v1"
  };
  var ROLE = { L: "인도자", C: "회중", A: "다같이" };

  var items = [], byNo = {}, catLabels = {}, state = {
    q: "", cat: "all", cur: null, fav: new Set(), recent: [], fx: 0
  };

  var el = {
    q: document.getElementById("q"),
    qClear: document.getElementById("qClear"),
    chips: document.getElementById("chips"),
    listBody: document.getElementById("listBody"),
    listPane: document.getElementById("listPane"),
    readPane: document.getElementById("readPane"),
    readBody: document.getElementById("readBody"),
    readEmpty: document.getElementById("readEmpty"),
    btnFs: document.getElementById("btnFs"),
    btnTheme: document.getElementById("btnTheme"),
    btnInstall: document.getElementById("btnInstall"),
    ib: document.getElementById("ib"),
    ibTitle: document.getElementById("ibTitle"),
    ibDesc: document.getElementById("ibDesc"),
    ibGo: document.getElementById("ibGo"),
    ibX: document.getElementById("ibX"),
    focus: document.getElementById("focus"),
    fxTitle: document.getElementById("fxTitle"),
    fxCount: document.getElementById("fxCount"),
    fxStage: document.getElementById("fxStage"),
    fxRole: document.getElementById("fxRole"),
    fxText: document.getElementById("fxText"),
    fxBar: document.getElementById("fxBar"),
    fxPrev: document.getElementById("fxPrev"),
    fxNext: document.getElementById("fxNext"),
    fxClose: document.getElementById("fxClose"),
    toast: document.getElementById("toast")
  };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s).toLowerCase().replace(/[\s\u00b7,.\-\u2013\u2014()\[\]{}'"\u201c\u201d\u2018\u2019:;!?\/]/g, "");
  }
  function read(k, d) {
    try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }
    catch (e) { return d; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var toastTimer;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.setAttribute("data-on", "1");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.setAttribute("data-on", "0"); }, 1600);
  }

  /* ---------- theme & font ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    el.btnTheme.innerHTML = t === "dark"
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.4A8.4 8.4 0 0 1 9.6 4 8.4 8.4 0 1 0 20 14.4Z" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    write(LS.theme, t);
  }
  function applyFs(n) {
    document.documentElement.setAttribute("data-fs", String(n));
    el.btnFs.querySelector(".txt").style.fontSize = (12 + n * 2) + "px";
    write(LS.fs, n);
    document.querySelectorAll(".seg [data-fs]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-fs") === String(n) ? "true" : "false");
    });
  }

  /* ---------- chips ---------- */
  function renderChips() {
    var counts = {};
    items.forEach(function (it) { counts[it.cat] = (counts[it.cat] || 0) + 1; });
    var html = '<button class="chip" data-cat="all" aria-pressed="' + (state.cat === "all") + '">전체 <small>' + items.length + '</small></button>';
    (window.__cats || []).forEach(function (c) {
      html += '<button class="chip" data-cat="' + c.code + '" aria-pressed="' + (state.cat === c.code) + '">' +
        esc(c.label) + ' <small>' + (counts[c.code] || 0) + '</small></button>';
    });
    el.chips.innerHTML = html;
  }

  /* ---------- list ---------- */
  function matches(it, tokens) {
    for (var i = 0; i < tokens.length; i++) {
      if (it._s.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }
  function score(it, qn) {
    if (!qn) return 99;
    if (String(it.no) === qn) return 0;
    var t = norm(it.title);
    if (t.indexOf(qn) === 0) return 1;
    if (t.indexOf(qn) > -1) return 2;
    if (norm(it.ref).indexOf(qn) > -1) return 3;
    return 4;
  }

  function card(it, extra) {
    var fav = state.fav.has(it.no);
    return '<a class="card" href="#/' + it.no + '" data-no="' + it.no + '"' + (state.cur === it.no ? ' aria-current="true"' : '') + '>' +
      '<span class="n">' + it.no + '</span>' +
      '<span class="m"><span class="t">' + esc(it.title) + '</span>' +
      '<span class="r">' + esc(it.ref) + (extra ? ' · ' + esc(extra) : '') + '</span></span>' +
      '<span class="star" role="button" tabindex="0" data-fav="' + it.no + '" data-on="' + (fav ? 1 : 0) + '" aria-label="' + esc(it.title) + ' 즐겨찾기" aria-pressed="' + fav + '">' + (fav ? "★" : "☆") + '</span>' +
      '</a>';
  }

  function renderList() {
    var q = state.q.trim();
    var qn = norm(q);
    var out = [];

    if (!q) {
      if (state.recent.length) {
        out.push('<div class="sec-t">최근 본 교독문</div><div class="mini-row">');
        state.recent.forEach(function (no) {
          var it = byNo[no];
          if (!it) return;
          out.push('<a class="mini" href="#/' + no + '"><span class="n">' + no + '</span>' + esc(it.title) + '</a>');
        });
        out.push('</div>');
      }
      if (state.fav.size) {
        var favs = Array.from(state.fav).sort(function (a, b) { return a - b; });
        out.push('<div class="sec-t">즐겨찾기 <span class="n">' + favs.length + '</span></div><div class="mini-row">');
        favs.forEach(function (no) {
          var it = byNo[no];
          if (!it) return;
          out.push('<a class="mini" href="#/' + no + '"><span class="n">' + no + '</span><span class="star">★</span>' + esc(it.title) + '</a>');
        });
        out.push('</div>');
      }
    }

    var pool = items.filter(function (it) {
      if (state.cat !== "all" && it.cat !== state.cat) return false;
      if (!qn) return true;
      var tokens = q.toLowerCase().split(/\s+/).map(norm).filter(Boolean);
      return matches(it, tokens.length ? tokens : [qn]);
    });

    if (q) {
      pool.sort(function (a, b) {
        var d = score(a, qn) - score(b, qn);
        return d !== 0 ? d : a.no - b.no;
      });
      if (/^\d{1,3}$/.test(q) && byNo[+q]) {
        var t = byNo[+q];
        out.push('<a class="goto" href="#/' + t.no + '"><span class="k">바로 가기</span><span class="v">' + t.no + '번 · ' +
          esc(t.title) + '</span><span class="go">열기 →</span></a>');
      }
      out.push('<div class="sec-t">' + (state.cat === "all" ? "" : esc(catLabels[state.cat]) + " · ") + '검색 결과 <span class="n">' + pool.length + '편</span></div>');
    } else {
      out.push('<div class="sec-t">' + (state.cat === "all" ? "전체" : esc(catLabels[state.cat])) + ' <span class="n">' + pool.length + '편</span></div>');
    }

    if (!pool.length) {
      out.push('<div class="empty"><b>찾는 교독문이 없습니다</b>번호(1~137), 제목, 성구, 본문 단어로 다시 찾아보세요.</div>');
    } else {
      var chunk = [];
      pool.forEach(function (it) { chunk.push(card(it)); });
      out.push(chunk.join(""));
    }

    el.listBody.innerHTML = out.join("");
    if (el.qClear) el.qClear.hidden = !q;
  }

  /* ---------- reading ---------- */
  function refTags(ref) {
    return ref.split("·").map(function (s) { return s.trim(); }).filter(Boolean)
      .map(function (s) { return '<span class="tag ref">' + esc(s) + '</span>'; }).join("");
  }

  function renderRead(no) {
    var it = byNo[no];
    if (!it) return;
    state.cur = no;
    el.readEmpty.style.display = "none";

    var lines = it.lines.map(function (l) {
      return '<div class="line" data-r="' + l.r + '"><span class="badge">' + ROLE[l.r] + '</span><p>' + esc(l.t) + '</p></div>';
    }).join("");

    var fav = state.fav.has(no);
    var prev = byNo[no - 1], next = byNo[no + 1];
    el.readBody.innerHTML =
      '<div class="r-top"><div class="r-top-in">' +
        '<button class="icon-btn back-btn" id="btnBack" aria-label="목록으로"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 5l-7 7 7 7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
        '<div class="tt">' + no + '번 · ' + esc(it.title) + '</div>' +
        '<button class="icon-btn" id="btnFav" aria-label="즐겨찾기" aria-pressed="' + fav + '" title="즐겨찾기"><span style="font-size:18px;color:' + (fav ? "var(--all)" : "inherit") + '">' + (fav ? "★" : "☆") + '</span></button>' +
        '<button class="icon-btn" id="btnCopy" aria-label="본문 복사" title="본문 복사"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="9" y="9" width="11" height="12" rx="2.4"/><path d="M6.5 15H5.2A1.2 1.2 0 0 1 4 13.8V4.2A1.2 1.2 0 0 1 5.2 3h8.6A1.2 1.2 0 0 1 15 4.2v1.3" stroke-linecap="round"/></svg></button>' +
      '</div></div>' +
      '<div class="r-wrap">' +
        '<div class="r-head"><div class="r-no">' + no + '</div><div>' +
          '<h1>' + esc(it.title) + '</h1>' +
          '<div class="r-meta">' + refTags(it.ref) + '<span class="tag cat">' + esc(catLabels[it.cat]) + '</span></div>' +
        '</div></div>' +
        '<div class="r-tools">' +
          '<div class="seg" role="group" aria-label="글씨 크기">' +
            '<button data-fs="1" aria-pressed="' + (document.documentElement.getAttribute("data-fs") === "1") + '">보통</button>' +
            '<button data-fs="2" aria-pressed="' + (document.documentElement.getAttribute("data-fs") === "2") + '">크게</button>' +
            '<button data-fs="3" aria-pressed="' + (document.documentElement.getAttribute("data-fs") === "3") + '">아주 크게</button>' +
          '</div>' +
          '<button class="btn primary" id="btnFocus"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6L19 12z"/></svg>한 절씩 크게 보기</button>' +
        '</div>' +
        '<div class="legend"><span><i style="background:var(--leader)"></i>인도자</span><span><i style="background:var(--cong)"></i>회중</span><span><i style="background:var(--all)"></i>다같이</span><span style="margin-left:auto">' + it.lines.length + '구절</span></div>' +
        '<div class="lines">' + lines + '</div>' +
        '<div class="r-next">' +
          (prev ? '<a href="#/' + prev.no + '"><span class="k">← 이전</span><span class="v">' + prev.no + '번 ' + esc(prev.title) + '</span></a>' : '<span class="none"></span>') +
          (next ? '<a class="next" href="#/' + next.no + '"><span class="k">다음 →</span><span class="v">' + next.no + '번 ' + esc(next.title) + '</span></a>' : '<span class="none"></span>') +
        '</div>' +
        '<div class="r-foot"><b>교독문 ' + no + '번 · ' + esc(it.title) + '</b><br>성구 ' + esc(it.ref) + '<br>' +
          '본문: 새찬송가 교독문(개역개정) · 성경 본문은 개역개정판(대한성서공회)을 따릅니다.<br>' +
          '인도자·회중 표시는 교독문 본문의 굵은 글씨(회중)와 (다같이) 표기를 그대로 옮겼습니다.</div>' +
      '</div>';

    el.readBody.querySelectorAll(".seg [data-fs]").forEach(function (b) {
      b.addEventListener("click", function () { applyFs(+b.getAttribute("data-fs")); });
    });
    document.getElementById("btnFocus").addEventListener("click", openFocus);
    document.getElementById("btnFav").addEventListener("click", function () { toggleFav(no); });
    document.getElementById("btnCopy").addEventListener("click", function () { copyItem(it); });
    var back = document.getElementById("btnBack");
    if (back) back.addEventListener("click", function () { location.hash = "#/"; });

    document.querySelectorAll(".card").forEach(function (c) {
      c.setAttribute("aria-current", c.getAttribute("data-no") === String(no) ? "true" : "false");
    });
  }

  function pushRecent(no) {
    state.recent = [no].concat(state.recent.filter(function (n) { return n !== no; })).slice(0, 8);
    write(LS.recent, state.recent);
  }

  function openItem(no, opts) {
    opts = opts || {};
    if (!byNo[no]) { closeItem(); return; }
    if (document.documentElement.clientWidth < 980) document.body.classList.add("reading");
    else document.body.classList.add("reading");
    renderRead(no);
    pushRecent(no);
    renderList();
    if (!opts.keepScroll) {
      el.readPane.scrollTop = 0;
      window.scrollTo(0, 0);
    }
  }
  function closeItem() {
    document.body.classList.remove("reading");
    state.cur = null;
    el.readBody.innerHTML = "";
    el.readEmpty.style.display = "";
    renderList();
  }

  function toggleFav(no) {
    if (state.fav.has(no)) state.fav.delete(no); else state.fav.add(no);
    write(LS.fav, Array.from(state.fav));
    var fav = state.fav.has(no);
    var b = document.getElementById("btnFav");
    if (b) {
      b.setAttribute("aria-pressed", fav);
      b.innerHTML = '<span style="font-size:18px;color:' + (fav ? "var(--all)" : "inherit") + '">' + (fav ? "★" : "☆") + '</span>';
    }
    renderList();
    toast(fav ? "즐겨찾기에 담았습니다" : "즐겨찾기에서 뺐습니다");
  }

  function copyItem(it) {
    var head = it.no + ". " + it.title + " (" + it.ref + ")";
    var body = it.lines.map(function (l) { return "[" + ROLE[l.r] + "] " + l.t; }).join("\n");
    var text = head + "\n\n" + body;
    var done = function () { toast("본문을 복사했습니다"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text, done); });
    } else legacyCopy(text, done);
  }
  function legacyCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { toast("복사하지 못했습니다"); }
    document.body.removeChild(ta);
  }

  /* ---------- focus (예배 진행) mode ---------- */
  function openFocus() {
    var it = byNo[state.cur];
    if (!it) return;
    state.fx = 0;
    el.fxTitle.textContent = it.no + "번 · " + it.title;
    el.focus.setAttribute("data-on", "1");
    el.focus.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    renderFocus();
  }
  function closeFocus() {
    el.focus.setAttribute("data-on", "0");
    el.focus.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  function renderFocus() {
    var it = byNo[state.cur];
    if (!it) return;
    var i = Math.max(0, Math.min(state.fx, it.lines.length - 1));
    state.fx = i;
    var l = it.lines[i];
    el.fxStage.setAttribute("data-r", l.r);
    el.fxRole.setAttribute("data-r", l.r);
    el.fxRole.textContent = ROLE[l.r];
    el.fxText.textContent = l.t;
    el.fxCount.textContent = (i + 1) + " / " + it.lines.length;
    el.fxBar.style.width = ((i + 1) / it.lines.length * 100) + "%";
    el.fxPrev.disabled = i === 0;
    el.fxNext.textContent = i === it.lines.length - 1 ? "마침 ✓" : "다음 →";
    el.fxStage.scrollTop = 0;
    el.fxText.style.fontSize = "";
    requestAnimationFrame(fitFocus);
  }
  function fitFocus() {
    var stage = el.fxStage, t = el.fxText;
    if (!stage || el.focus.getAttribute("data-on") !== "1") return;
    var base = parseFloat(getComputedStyle(t).fontSize) || 30;
    var size = base, guard = 0;
    while (stage.scrollHeight > stage.clientHeight + 2 && size > 15 && guard < 40) {
      size -= 1.5;
      t.style.fontSize = size + "px";
      guard++;
    }
  }
  window.addEventListener("resize", function () {
    if (el.focus.getAttribute("data-on") === "1") { el.fxText.style.fontSize = ""; requestAnimationFrame(fitFocus); }
  });
  function stepFocus(d) {
    var it = byNo[state.cur];
    if (!it) return;
    if (state.fx + d < 0) return;
    if (state.fx + d > it.lines.length - 1) { closeFocus(); return; }
    state.fx += d;
    renderFocus();
  }

  /* ---------- routing ---------- */
  function route() {
    var m = location.hash.match(/^#\/?(\d{1,3})\/?$/);
    if (m) {
      var n = +m[1];
      if (byNo[n]) { openItem(n); return; }
    }
    closeItem();
  }

  /* ---------- events ---------- */
  el.q.addEventListener("input", function () {
    state.q = el.q.value;
    renderList();
    if (state.cur) {
      /* 목록만 갱신, 읽던 본문 유지 */
    }
  });
  el.q.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      var v = el.q.value.trim();
      if (/^\d{1,3}$/.test(v) && byNo[+v]) { location.hash = "#/" + v; el.q.blur(); }
      else {
        var first = el.listBody.querySelector(".card");
        if (first) { location.hash = first.getAttribute("href"); el.q.blur(); }
      }
    }
  });
  el.qClear.addEventListener("click", function () {
    el.q.value = ""; state.q = ""; renderList(); el.q.focus();
  });
  el.chips.addEventListener("click", function (e) {
    var b = e.target.closest(".chip");
    if (!b) return;
    state.cat = b.getAttribute("data-cat");
    renderChips();
    renderList();
  });
  el.listBody.addEventListener("click", function (e) {
    var s = e.target.closest("[data-fav]");
    if (s) {
      e.preventDefault(); e.stopPropagation();
      toggleFav(+s.getAttribute("data-fav"));
    }
  });
  el.listBody.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.hasAttribute("data-fav")) {
      e.preventDefault();
      toggleFav(+e.target.getAttribute("data-fav"));
    }
  });

  el.btnTheme.addEventListener("click", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
    var c = document.querySelector('meta[name="theme-color"]:not([media])');
    if (c) c.setAttribute("content", document.documentElement.getAttribute("data-theme") === "dark" ? "#12141a" : "#f6f3ec");
  });
  el.btnFs.addEventListener("click", function () {
    var n = +(document.documentElement.getAttribute("data-fs") || 2);
    applyFs(n >= 3 ? 1 : n + 1);
    toast(["보통 크기", "크게", "아주 크게"][+(document.documentElement.getAttribute("data-fs")) - 1]);
  });

  el.fxPrev.addEventListener("click", function () { stepFocus(-1); });
  el.fxNext.addEventListener("click", function () { stepFocus(1); });
  el.fxClose.addEventListener("click", closeFocus);
  el.fxStage.addEventListener("click", function (e) {
    var r = el.fxStage.getBoundingClientRect();
    if ((e.clientX - r.left) / r.width < 0.32) stepFocus(-1); else stepFocus(1);
  });
  document.addEventListener("keydown", function (e) {
    if (el.focus.getAttribute("data-on") !== "1") return;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") { e.preventDefault(); stepFocus(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); stepFocus(-1); }
    else if (e.key === "Escape") { e.preventDefault(); closeFocus(); }
  });
  window.addEventListener("hashchange", route);

  /* ---------- PWA: 앱 설치 안내 · 오프라인 ---------- */
  var INSTALL_KEY = "gyodok.install.v1";
  var ibState = { deferred: null, mode: "", dismissed: false, installed: false, shown: false };

  function isStandalone() {
    return (window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: minimal-ui)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches)) || navigator.standalone === true;
  }
  function isIOS() {
    var u = navigator.userAgent || "";
    return /iPhone|iPad|iPod/i.test(u) || (/Macintosh/i.test(u) && navigator.maxTouchPoints > 1);
  }
  function isKakao() { return /KAKAOTALK/i.test(navigator.userAgent || ""); }
  function isAndroid() { return /Android/i.test(navigator.userAgent || ""); }

  function installText(mode) {
    if (mode === "prompt") {
      return {
        t: "교독문을 앱으로 설치",
        d: "홈 화면에 두면 앱처럼 열리고, 인터넷이 약해도 바로 볼 수 있습니다.",
        b: "앱으로 설치"
      };
    }
    if (mode === "kakao") {
      if (isAndroid()) return {
        t: "크롬으로 열어 설치하세요",
        d: "카카오톡에서는 설치 창이 뜨지 않습니다. 크롬으로 연 뒤 홈 화면에 추가해 주세요.",
        b: "크롬으로 열기"
      };
      return {
        t: "사파리로 열어 설치하세요",
        d: "카카오톡에서는 설치가 안 됩니다. 오른쪽 위 ⋯ → 'Safari로 열기'를 누른 뒤, 공유 → 홈 화면에 추가를 선택하세요.",
        b: ""
      };
    }
    return {
      t: "홈 화면에 앱으로 추가",
      d: "사파리 아래 공유 버튼을 누르고 '홈 화면에 추가'를 고르면 앱처럼 열립니다.",
      b: ""
    };
  }

  function showInstall(mode) {
    if (!el.ib || !mode || isStandalone()) return;
    ibState.mode = mode;
    var tx = installText(mode);
    el.ibTitle.textContent = tx.t;
    el.ibDesc.textContent = tx.d;
    el.ibGo.textContent = tx.b;
    el.ibGo.hidden = !tx.b;
    el.ib.hidden = false;
    document.body.classList.add("ib-on");
    var box = el.ib.querySelector(".ib-in");
    var h = (box ? box.offsetHeight : 0) + 20;
    document.body.style.setProperty("--ib-h", h + "px");
  }

  function hideInstall(remember) {
    if (!el.ib) return;
    el.ib.hidden = true;
    document.body.classList.remove("ib-on");
    document.body.style.removeProperty("--ib-h");
    if (remember) {
      ibState.dismissed = true;
      write(INSTALL_KEY, { dismissed: true, installed: ibState.installed, at: Date.now() });
    }
  }

  function installMode() {
    if (ibState.deferred) return "prompt";
    if (isKakao()) return "kakao";
    if (isIOS()) return "ios";
    return "";
  }

  function refreshInstall() {
    if (!el.btnInstall) return;
    var mode = installMode();
    ibState.mode = mode;
    var showBtn = !!mode && !ibState.installed && !isStandalone();
    el.btnInstall.hidden = !showBtn;
  }

  function autoShowInstall() {
    var mode = installMode();
    if (!mode || ibState.shown || ibState.dismissed || ibState.installed || isStandalone()) return;
    ibState.shown = true;
    showInstall(mode);
  }

  (function initInstall() {
    if (!el.ib) return;
    var saved = read(INSTALL_KEY, null);
    ibState.dismissed = !!(saved && saved.dismissed);
    ibState.installed = !!(saved && saved.installed);

    el.ibX.addEventListener("click", function () { hideInstall(true); });

    el.ibGo.addEventListener("click", function () {
      if (ibState.mode === "kakao") {
        if (isAndroid()) location.href = "intent://gyodok.jacobtalktoyou.com/#Intent;scheme=https;package=com.android.chrome;end";
        return;
      }
      var d = ibState.deferred;
      if (!d || !d.prompt) return;
      hideInstall(false);
      d.prompt();
      if (d.userChoice && typeof d.userChoice.then === "function") {
        d.userChoice.then(function (c) {
          if (c && c.outcome === "accepted") {
            ibState.installed = true;
            el.btnInstall.hidden = true;
            write(INSTALL_KEY, { dismissed: true, installed: true, at: Date.now() });
          } else {
            hideInstall(true);
          }
        }).catch(function () {});
      }
    });

    el.btnInstall.addEventListener("click", function () {
      var mode = installMode();
      ibState.shown = true;
      if (mode) showInstall(mode);
    });

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      ibState.deferred = e;
      refreshInstall();
      autoShowInstall();
    });

    window.addEventListener("appinstalled", function () {
      ibState.installed = true;
      ibState.deferred = null;
      write(INSTALL_KEY, { dismissed: true, installed: true, at: Date.now() });
      hideInstall(false);
      refreshInstall();
    });

    if (window.matchMedia) {
      var mq = window.matchMedia("(display-mode: standalone)");
      var onChange = function () { if (isStandalone()) { hideInstall(false); refreshInstall(); } };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }

    refreshInstall();
    autoShowInstall();
  })();

  /* 서비스 워커 등록 — 두 번째 방문부터는 인터넷 없이도 열립니다. */
  (function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    var secure = location.protocol === "https:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (!secure) return;
    var go = function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        if (reg && reg.update) reg.update().catch(function () {});
      }).catch(function () {});
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go);
  })();

  /* ---------- boot ---------- */
  applyTheme(read(LS.theme, window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  applyFs(read(LS.fs, 2));
  state.recent = (read(LS.recent, []) || []).filter(function (n) { return typeof n === "number"; });
  (read(LS.fav, []) || []).forEach(function (n) { state.fav.add(n); });

  function boot(data) {
    items = data.items;
    window.__cats = data.cats;
    data.cats.forEach(function (c) { catLabels[c.code] = c.label; });
    items.forEach(function (it) {
      byNo[it.no] = it;
      it._s = norm(it.no + " " + it.title + " " + it.ref + " " + it.lines.map(function (l) { return l.t; }).join(" "));
    });
    renderChips();
    renderList();
    route();
  }

  function loadError() {
    el.listBody.innerHTML = '<div class="empty"><b>교독문 자료를 불러오지 못했습니다</b>연결을 확인한 뒤 다시 시도해 주세요.' +
      '<div style="margin-top:16px"><button class="btn" id="btnRetry">다시 시도</button></div></div>';
    document.getElementById("btnRetry").addEventListener("click", function () { location.reload(); });
  }

  fetch(DATA_URL, { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(boot)
    .catch(loadError);
})();
