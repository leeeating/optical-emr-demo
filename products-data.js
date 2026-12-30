// 商品假資料：品牌都是虛構的。品名、售價寫死，庫存用固定亂數種子產生。
(function () {
  const CATS = [
    { key: "frame", label: "鏡框", prefix: "FR", specHint: "例：50□20-145 霧黑" },
    { key: "lens", label: "鏡片", prefix: "LS", specHint: "例：折射率 1.60、一副兩片" },
    { key: "contact", label: "隱形眼鏡", prefix: "CL", specHint: "例：日拋 30 片／盒" },
    { key: "care", label: "保養配件", prefix: "AC", specHint: "例：360 ml" },
  ];
  window.PRODUCT_CATS = CATS;

  // [類別, 品名, 品牌, 規格, 售價]
  const ITEMS = [
    ["frame", "圓框 L-2051", "Lumio", "49□21-145 霧黑", 3280],
    ["frame", "圓框 L-2051", "Lumio", "49□21-145 琥珀", 3280],
    ["frame", "方框 L-3302", "Lumio", "52□18-145 黑", 3580],
    ["frame", "鈦金屬細框 T-118", "Arc&Line", "50□19-140 槍灰", 6800],
    ["frame", "鈦金屬細框 T-118", "Arc&Line", "50□19-140 玫瑰金", 6800],
    ["frame", "無框鈦架 R-07", "Arc&Line", "53□17-140 銀", 8800],
    ["frame", "板材粗框 M-12", "木森 Mori", "51□20-145 玳瑁", 4280],
    ["frame", "眉框 M-21", "木森 Mori", "52□19-145 黑金", 4680],
    ["frame", "兒童彈性框 K-05", "青鳥", "44□16-125 藍", 2380],
    ["frame", "兒童彈性框 K-05", "青鳥", "44□16-125 粉紅", 2380],
    ["frame", "兒童 TR90 框 K-11", "青鳥", "46□16-130 透明綠", 2680],
    ["frame", "運動包覆框 S-90", "Nord Optic", "62□15-128 霧黑", 5200],
    ["frame", "太陽眼鏡 偏光 S-31", "Nord Optic", "56□18-140 黑／灰片", 4980],
    ["frame", "折疊老花框 F-02", "Lumio", "48□20-140 酒紅", 1980],
    ["lens", "1.56 非球面", "清視光學", "一副兩片", 1800],
    ["lens", "1.60 非球面 防藍光", "清視光學", "一副兩片", 3200],
    ["lens", "1.67 超薄 非球面", "清視光學", "一副兩片", 4800],
    ["lens", "1.74 極薄 雙面非球面", "清視光學", "一副兩片", 8800],
    ["lens", "漸進多焦點 標準型", "Visio", "一副兩片、需訂製", 9800],
    ["lens", "漸進多焦點 寬視野", "Visio", "一副兩片、需訂製", 16800],
    ["lens", "兒童近視控制鏡片", "Visio", "一副兩片、需訂製", 12800],
    ["lens", "1.60 感光變色", "清視光學", "一副兩片、灰色", 5600],
    ["lens", "運動偏光鏡片", "Nord Optic", "一副兩片、灰綠", 4200],
    ["lens", "辦公室中距離鏡片", "Visio", "一副兩片、需訂製", 7800],
    ["contact", "水潤日拋", "晶澈", "日拋 30 片／盒", 680],
    ["contact", "矽水膠日拋", "晶澈", "日拋 30 片／盒", 980],
    ["contact", "散光日拋", "晶澈", "日拋 30 片／盒", 1180],
    ["contact", "多焦點日拋", "Aqualis", "日拋 30 片／盒", 1380],
    ["contact", "矽水膠雙週拋", "Aqualis", "雙週拋 6 片／盒", 880],
    ["contact", "月拋", "Aqualis", "月拋 3 片／盒", 780],
    ["contact", "彩色日拋 自然棕", "晶澈", "日拋 10 片／盒", 450],
    ["contact", "角膜塑型片", "Aqualis", "一副、需訂製", 32000],
    ["care", "多功能保養液", "晶澈", "360 ml", 320],
    ["care", "雙氧水保養液", "Aqualis", "300 ml", 450],
    ["care", "人工淚液", "晶澈", "10 ml", 220],
    ["care", "鏡片清潔噴霧", "清視光學", "60 ml", 150],
    ["care", "超細纖維拭鏡布", "Lumio", "15×18 cm", 80],
    ["care", "硬式眼鏡盒", "Lumio", "黑", 250],
    ["care", "防滑耳勾", "青鳥", "一對", 60],
    ["care", "矽膠鼻墊", "Arc&Line", "一對", 50],
  ];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  window.makeFakeProducts = function () {
    const r = mulberry32(8766);
    const int = (a, b) => a + Math.floor(r() * (b - a + 1));
    const seq = {};
    return ITEMS.map(([cat, name, brand, spec, price]) => {
      const c = CATS.find((x) => x.key === cat);
      seq[cat] = (seq[cat] || 0) + 1;
      const safety = cat === "care" ? 10 : cat === "contact" ? 6 : 2;
      const low = r() < 0.18;
      return {
        id: `${c.prefix}-${String(seq[cat]).padStart(4, "0")}`,
        cat,
        name,
        brand,
        spec,
        price,
        cost: Math.round((price * (0.38 + r() * 0.2)) / 10) * 10,
        stock: low ? int(0, safety) : int(safety + 1, safety * 6),
        safety,
        active: r() > 0.1,
      };
    });
  };
})();
