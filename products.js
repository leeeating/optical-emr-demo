// 商品設定頁
(function () {
  const KEY = "emr-products-v1";
  const CATS = window.PRODUCT_CATS;
  const { esc, toast, onReset } = window.EMR;
  const $ = (s) => document.querySelector(s);
  const catOf = (key) => CATS.find((c) => c.key === key) || CATS[0];
  const money = (n) => "NT$ " + Number(n || 0).toLocaleString("zh-TW");
  const isLow = (p) => p.active && p.stock <= p.safety;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(products)); } catch (e) { /* 無痕模式可能不能存 */ } }
  function fresh() { products = window.makeFakeProducts(); save(); }
  let products;
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(v) && v.length) products = v;
  } catch (e) { /* 壞掉就重產 */ }
  if (!products) fresh();

  const state = { cat: "", q: "", status: "", editId: null };

  // ---- 統計 ----
  function renderStats() {
    const active = products.filter((p) => p.active).length;
    const low = products.filter(isLow).length;
    const value = products.reduce((s, p) => s + (p.cost || 0) * p.stock, 0);
    const card = (label, v, hint, cls = "") =>
      `<div class="stat ${cls}"><span>${label}</span><b>${v}</b><small>${hint}</small></div>`;
    $("#pStats").innerHTML =
      card("全部商品", products.length, "個品項") +
      card("上架中", active, `停售 ${products.length - active} 個`) +
      card("庫存不足", low, "低於安全庫存、需要補貨", low ? "warn" : "") +
      card("庫存成本", money(value).replace("NT$ ", ""), "元，依成本計");
  }

  // ---- 類別頁籤 ----
  function renderCats() {
    const tabs = [{ key: "", label: "全部" }, ...CATS];
    $("#pCats").innerHTML = tabs
      .map((c) => {
        const n = c.key ? products.filter((p) => p.cat === c.key).length : products.length;
        const on = state.cat === c.key;
        return `<button type="button" role="tab" aria-selected="${on}" data-cat="${c.key}">${esc(c.label)}<span>${n}</span></button>`;
      })
      .join("");
  }

  // ---- 列表 ----
  function filtered() {
    const q = state.q.trim().toLowerCase();
    return products.filter((p) => {
      if (state.cat && p.cat !== state.cat) return false;
      if (state.status === "on" && !p.active) return false;
      if (state.status === "off" && p.active) return false;
      if (state.status === "low" && !isLow(p)) return false;
      if (!q) return true;
      return [p.id, p.name, p.brand, p.spec].some((s) => String(s || "").toLowerCase().includes(q));
    });
  }

  function renderRows() {
    const list = filtered();
    $("#pCount").textContent = `${list.length} / ${products.length} 項`;
    $("#pEmpty").hidden = list.length > 0;
    $("#pRows").innerHTML = list
      .map((p) => {
        const low = isLow(p);
        return `<tr tabindex="0" data-id="${esc(p.id)}" class="${p.active ? "" : "inactive"}">
          <td class="mono hide-xs">${esc(p.id)}</td>
          <td class="wrap"><span class="name">${esc(p.name)}</span><small class="rel">${esc(p.spec)}</small></td>
          <td class="hide-sm"><span class="chip" data-cat="${esc(p.cat)}">${esc(catOf(p.cat).label)}</span></td>
          <td class="hide-sm">${esc(p.brand)}</td>
          <td class="num">${money(p.price)}</td>
          <td class="num ${low ? "low" : ""}">${p.stock}${low ? '<small class="rel late">需補貨</small>' : ""}</td>
          <td><button type="button" class="switch" role="switch" aria-checked="${p.active}" aria-label="${esc(p.name)} 上架"></button></td>
        </tr>`;
      })
      .join("");
  }

  function render() { renderStats(); renderCats(); renderRows(); }

  // ---- 新增／編輯 ----
  const dlg = $("#pDlg"), form = $("#pForm"), F = form.elements;
  $("#pCatSel").innerHTML = CATS.map((c) => `<option value="${c.key}">${esc(c.label)}</option>`).join("");

  function updateHints() {
    F.spec.placeholder = catOf(F.cat.value).specHint;
    const price = Number(F.price.value), cost = Number(F.cost.value);
    $("#pMargin").textContent =
      price > 0 && F.cost.value !== "" ? `毛利 ${money(price - cost)}，毛利率 ${Math.round(((price - cost) / price) * 100)}%` : "";
  }

  function openForm(id) {
    state.editId = id || null;
    const p = id ? products.find((x) => x.id === id) : null;
    form.reset();
    $("#pFormErr").textContent = "";
    $("#pFormTitle").textContent = p ? `編輯 ${p.id}` : "新增商品";
    if (p) {
      ["name", "cat", "brand", "spec", "price", "cost", "stock", "safety"].forEach((k) => (F[k].value = p[k] ?? ""));
      F.active.checked = p.active;
    } else {
      F.cat.value = state.cat || "frame";
      F.safety.value = 2;
      F.active.checked = true;
    }
    updateHints();
    dlg.showModal();
    F.name.focus();
  }

  form.addEventListener("input", updateHints);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const num = (k) => (F[k].value === "" ? null : Number(F[k].value));
    const errs = [];
    if (!F.name.value.trim()) errs.push("請填品名");
    const price = num("price"), cost = num("cost"), stock = num("stock"), safety = num("safety");
    if (price === null || price < 0) errs.push("請填售價");
    if (stock === null || stock < 0 || !Number.isInteger(stock)) errs.push("庫存要是 0 以上的整數");
    if (cost !== null && cost < 0) errs.push("成本不能是負數");
    if (cost !== null && price !== null && cost > price) errs.push("成本高於售價，請確認");
    if (errs.length) { $("#pFormErr").textContent = errs.join("；"); return; }

    const data = {
      name: F.name.value.trim(), cat: F.cat.value, brand: F.brand.value.trim(), spec: F.spec.value.trim(),
      price, cost: cost ?? 0, stock, safety: safety ?? 0, active: F.active.checked,
    };
    if (state.editId) {
      const p = products.find((x) => x.id === state.editId);
      if (p.cat !== data.cat) { data.id = nextId(data.cat); } // 換類別就換編號字首
      Object.assign(p, data);
      toast(`已更新 ${p.id} ${p.name}`);
    } else {
      const p = { id: nextId(data.cat), ...data };
      products.push(p);
      toast(`已新增 ${p.id} ${p.name}`);
    }
    save();
    dlg.close();
    render();
  });
  $("#pCancel").addEventListener("click", () => dlg.close());

  function nextId(cat) {
    const prefix = catOf(cat).prefix;
    const max = products
      .filter((p) => p.id.startsWith(prefix + "-"))
      .reduce((m, p) => Math.max(m, parseInt(p.id.split("-")[1], 10) || 0), 0);
    return `${prefix}-${String(max + 1).padStart(4, "0")}`;
  }

  // ---- 事件 ----
  $("#pAddBtn").addEventListener("click", () => openForm(null));
  $("#pCats").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-cat]");
    if (!b) return;
    state.cat = b.dataset.cat;
    renderCats();
    renderRows();
  });
  $("#pq").addEventListener("input", (e) => { state.q = e.target.value; renderRows(); });
  $("#pStatus").addEventListener("change", (e) => { state.status = e.target.value; renderRows(); });
  $("#pRows").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (!tr) return;
    const sw = e.target.closest(".switch");
    if (sw) {
      const p = products.find((x) => x.id === tr.dataset.id);
      p.active = !p.active;
      save();
      renderStats();
      renderRows();
      toast(`${p.name} 已${p.active ? "上架" : "停售"}`);
      document.querySelector(`#pRows tr[data-id="${p.id}"] .switch`)?.focus();
      return;
    }
    openForm(tr.dataset.id);
  });
  $("#pRows").addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("tr[data-id]")) {
      e.preventDefault();
      openForm(e.target.dataset.id);
    }
  });
  onReset(() => { fresh(); render(); });

  render();
})();
