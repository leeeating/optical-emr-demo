(function () {
  const KEY = "emr-patients-v1";
  const THEME_KEY = "emr-theme";
  const TAGS = window.EMR_TAGS;
  const $ = (s) => document.querySelector(s);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // ---- 日期工具 ----
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const fmt = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const daysAgo = (s) => Math.round((today - parse(s)) / 86400000);
  function ageOf(birth) {
    const b = parse(birth);
    let a = today.getFullYear() - b.getFullYear();
    if (today.getMonth() < b.getMonth() || (today.getMonth() === b.getMonth() && today.getDate() < b.getDate())) a--;
    return a;
  }
  function relative(s) {
    const n = daysAgo(s);
    if (n <= 0) return "今天";
    if (n < 30) return `${n} 天前`;
    if (n < 365) return `${Math.floor(n / 30)} 個月前`;
    return `${Math.floor(n / 365)} 年前`;
  }
  const OVERDUE_DAYS = 365;

  // ---- 資料 ----
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* 無痕模式可能不能存 */ } }
  function fresh() { const list = window.makeFakePatients(60, today); save(list); return list; }
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(v) && v.length) return v;
    } catch (e) { /* 壞掉就重產 */ }
    return fresh();
  }
  let patients = load();

  const state = { q: "", tag: "", sort: "last-desc", openId: null, editId: null };

  // ---- 名單 ----
  const SORTS = {
    "last-desc": (a, b) => b.lastVisit.localeCompare(a.lastVisit) || a.id.localeCompare(b.id),
    "last-asc": (a, b) => a.lastVisit.localeCompare(b.lastVisit) || a.id.localeCompare(b.id),
    "id-asc": (a, b) => a.id.localeCompare(b.id),
    "name-asc": (a, b) => a.name.localeCompare(b.name, "zh-Hant"),
  };
  function filtered() {
    const raw = state.q.trim();
    const q = raw.toLowerCase().replace(/[-\s]/g, "");
    return patients
      .filter((p) => {
        if (state.tag && !p.tags.includes(state.tag)) return false;
        if (!raw) return true;
        return p.name.includes(raw) || p.id.toLowerCase().includes(q) || (q && p.phone.replace(/-/g, "").includes(q));
      })
      .sort(SORTS[state.sort]);
  }

  function renderStats() {
    const ym = fmt(today).slice(0, 7);
    const total = patients.length;
    const thisMonth = patients.filter((p) => p.lastVisit.startsWith(ym)).length;
    const newbies = patients.filter((p) => daysAgo(p.firstVisit) <= 30).length;
    const overdue = patients.filter((p) => daysAgo(p.lastVisit) > OVERDUE_DAYS).length;
    const card = (label, value, hint, cls = "") =>
      `<div class="stat ${cls}"><span>${label}</span><b>${value}</b><small>${hint}</small></div>`;
    $("#stats").innerHTML =
      card("總病患", total, "位") +
      card("本月就診", thisMonth, `${today.getMonth() + 1} 月`) +
      card("新病患", newbies, "近 30 天初診") +
      card("超過一年未回診", overdue, "可安排回診提醒", overdue ? "warn" : "");
  }

  function tagChips(tags) {
    return tags.map((t) => `<span class="chip" data-tag="${esc(t)}">${esc(t)}</span>`).join("");
  }

  function renderRows() {
    const list = filtered();
    $("#count").textContent = `${list.length} / ${patients.length} 位`;
    $("#empty").hidden = list.length > 0;
    $("#rows").innerHTML = list
      .map((p) => {
        const overdue = daysAgo(p.lastVisit) > OVERDUE_DAYS;
        return `<tr tabindex="0" data-id="${esc(p.id)}" class="${state.openId === p.id ? "selected" : ""}">
          <td class="mono hide-xs">${esc(p.id)}</td>
          <td class="name">${esc(p.name)}</td>
          <td>${esc(p.sex)} · ${ageOf(p.birth)} 歲</td>
          <td class="hide-sm mono">${esc(p.phone)}</td>
          <td><span class="date">${esc(p.lastVisit)}</span><small class="rel ${overdue ? "late" : ""}">${relative(p.lastVisit)}</small></td>
          <td class="hide-sm">${tagChips(p.tags)}</td>
        </tr>`;
      })
      .join("");
  }

  function render() { renderStats(); renderRows(); if (state.openId) fillDrawer(state.openId); }

  // ---- 詳細資料抽屜 ----
  const drawer = $("#drawer"), scrim = $("#scrim");
  function field(label, value, cls = "") {
    const v = value ? esc(value) : '<span class="none">未填</span>';
    return `<div class="f ${cls}"><dt>${label}</dt><dd>${v}</dd></div>`;
  }
  function fillDrawer(id) {
    const p = patients.find((x) => x.id === id);
    if (!p) return closeDrawer();
    $("#dId").textContent = p.id;
    $("#dName").textContent = p.name;
    $("#dMeta").textContent = `${p.sex} · ${ageOf(p.birth)} 歲`;
    const overdue = daysAgo(p.lastVisit) > OVERDUE_DAYS;
    $("#dBody").innerHTML =
      (overdue ? `<div class="notice">已經 ${relative(p.lastVisit).replace("前", "")}沒回診，可以聯絡安排檢查。</div>` : "") +
      `<h3>基本資料</h3><dl class="fields">` +
      field("生日", `${p.birth}（${ageOf(p.birth)} 歲）`) +
      field("性別", p.sex) +
      field("手機", p.phone, "mono") +
      field("Email", p.email) +
      field("地址", p.address, "span2") +
      `</dl><h3>就診</h3><dl class="fields">` +
      field("初診日", p.firstVisit) +
      field("最近就診", `${p.lastVisit}（${relative(p.lastVisit)}）`) +
      `</dl><h3>標籤</h3><div class="d-tags">${p.tags.length ? tagChips(p.tags) : '<span class="none">沒有標籤</span>'}</div>` +
      `<h3>備註</h3><p class="d-note">${p.note ? esc(p.note) : '<span class="none">沒有備註</span>'}</p>`;
  }
  function openDrawer(id) {
    state.openId = id;
    fillDrawer(id);
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    scrim.hidden = false;
    renderRows();
    $("#dClose").focus();
  }
  function closeDrawer() {
    const id = state.openId;
    state.openId = null;
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    scrim.hidden = true;
    renderRows();
    if (id) document.querySelector(`tr[data-id="${id}"]`)?.focus();
  }

  // ---- 新增／編輯表單 ----
  const dlg = $("#formDlg"), form = $("#form");
  $("#tagPicks").innerHTML = TAGS.map(
    (t) => `<label class="pick"><input type="checkbox" name="tags" value="${esc(t)}"><span>${esc(t)}</span></label>`
  ).join("");

  function openForm(id) {
    state.editId = id || null;
    const p = id ? patients.find((x) => x.id === id) : null;
    $("#formTitle").textContent = p ? `編輯 ${p.name}（${p.id}）` : "新增病患";
    form.reset();
    $("#formErr").textContent = "";
    form.elements.birth.max = fmt(today);
    if (p) {
      ["name", "sex", "birth", "phone", "email", "address", "note"].forEach((k) => (form.elements[k].value = p[k] || ""));
      form.querySelectorAll('input[name="tags"]').forEach((c) => (c.checked = p.tags.includes(c.value)));
    }
    dlg.showModal();
    form.elements.name.focus();
  }

  function normalizePhone(s) {
    const d = s.replace(/\D/g, "");
    return /^09\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 7)}-${d.slice(7)}` : null;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = (k) => form.elements[k].value.trim();
    const errs = [];
    if (!v("name")) errs.push("請填姓名");
    if (!v("birth")) errs.push("請填生日");
    else if (v("birth") > fmt(today)) errs.push("生日不能晚於今天");
    const phone = normalizePhone(v("phone"));
    if (!phone) errs.push("手機格式要像 0912-345-678");
    if (v("email") && !form.elements.email.checkValidity()) errs.push("Email 格式不對");
    if (errs.length) { $("#formErr").textContent = errs.join("；"); return; }

    const data = {
      name: v("name"), sex: v("sex"), birth: v("birth"), phone,
      email: v("email"), address: v("address"), note: v("note"),
      tags: [...form.querySelectorAll('input[name="tags"]:checked')].map((c) => c.value),
    };
    let id;
    if (state.editId) {
      id = state.editId;
      Object.assign(patients.find((x) => x.id === id), data);
      toast(`已更新 ${data.name}`);
    } else {
      const max = patients.reduce((m, p) => Math.max(m, parseInt(p.id.slice(1), 10) || 0), 1000);
      id = "P" + (max + 1);
      const t = fmt(today);
      patients.push({ id, ...data, firstVisit: t, lastVisit: t });
      toast(`已新增 ${data.name}（${id}）`);
    }
    save(patients);
    dlg.close();
    render();
    openDrawer(id);
  });
  $("#formCancel").addEventListener("click", () => dlg.close());

  // ---- 提示訊息 ----
  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 2400);
  }

  // ---- 主題 ----
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    document.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.themeSet === t)));
    try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* ignore */ }
  }
  document.querySelectorAll("[data-theme-set]").forEach((b) => b.addEventListener("click", () => applyTheme(b.dataset.themeSet)));
  applyTheme(document.documentElement.dataset.theme || "system");

  // ---- 事件 ----
  $("#tagFilter").innerHTML += TAGS.map((t) => `<option>${esc(t)}</option>`).join("");
  $("#q").addEventListener("input", (e) => { state.q = e.target.value; renderRows(); });
  $("#tagFilter").addEventListener("change", (e) => { state.tag = e.target.value; renderRows(); });
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderRows(); });
  $("#rows").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) openDrawer(tr.dataset.id); });
  $("#rows").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const tr = e.target.closest("tr[data-id]");
    if (tr) { e.preventDefault(); openDrawer(tr.dataset.id); }
  });
  $("#dClose").addEventListener("click", closeDrawer);
  scrim.addEventListener("click", closeDrawer);
  $("#dEdit").addEventListener("click", () => openForm(state.openId));
  $("#addBtn").addEventListener("click", () => openForm(null));
  // 其他頁面（例如商品設定）在這裡登記自己的「重設假資料」動作
  const resetHooks = [];
  window.EMR = { esc, toast, fmt, today, onReset: (fn) => resetHooks.push(fn) };

  $("#resetData").addEventListener("click", () => {
    patients = fresh();
    if (state.openId) closeDrawer();
    render();
    resetHooks.forEach((fn) => fn());
    toast("已還原病患與商品假資料");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.openId && !dlg.open) closeDrawer();
    const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
    if (e.key === "/" && !typing && !document.querySelector("dialog[open]")) {
      e.preventDefault();
      document.querySelector(".view:not([hidden]) input[type=search]")?.focus();
    }
  });

  // ---- 頁面切換（網址 #/patients、#/products）----
  const VIEWS = { patients: "病患名單", products: "商品設定" };
  function route() {
    const name = (location.hash.match(/^#\/(\w+)/) || [])[1];
    const view = VIEWS[name] ? name : "patients";
    if (state.openId) closeDrawer();
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== `view-${view}`));
    document.querySelectorAll(".nav-item[data-view]").forEach((a) => {
      const on = a.dataset.view === view;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = `${VIEWS[view]} · 明視眼鏡電子病歷 Demo`;
  }
  window.addEventListener("hashchange", route);

  render();
  route();
})();
