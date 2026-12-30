// 假資料：用固定亂數種子產生，每次的名單都一樣。日期以「今天」為基準往回推。
(function () {
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const SURNAMES = ["陳", "林", "黃", "張", "李", "王", "吳", "劉", "蔡", "楊", "許", "鄭", "謝", "郭", "洪", "曾", "邱", "廖", "賴", "周"];
  const GIVEN_M = ["志明", "建宏", "俊傑", "家豪", "冠宇", "承翰", "宗翰", "柏翰", "彥廷", "文雄", "國華", "明輝", "子軒", "宥睿"];
  const GIVEN_F = ["淑芬", "美玲", "雅婷", "怡君", "佳穎", "欣怡", "詩涵", "宜蓁", "佩珊", "秀英", "麗華", "筱涵", "品妍", "語彤"];
  const AREAS = [
    ["台北市", "大安區", ["復興南路一段", "敦化南路二段", "忠孝東路四段", "和平東路二段"]],
    ["台北市", "信義區", ["松仁路", "基隆路一段", "永吉路"]],
    ["台北市", "中山區", ["南京東路二段", "林森北路", "民生東路一段"]],
    ["新北市", "板橋區", ["文化路一段", "中山路二段"]],
    ["新北市", "永和區", ["永和路二段", "中正路"]],
  ];
  const NOTES = ["偏好細框", "對矽水膠鏡片過敏", "家長陪同", "長時間用電腦", "夜間開車會眩光", "喜歡輕量鏡框", "需要大字體報告", "", "", "", ""];

  const TAGS = ["兒童近視控制", "老花", "隱形眼鏡", "高度近視", "散光", "乾眼"];
  window.EMR_TAGS = TAGS;

  const DAY = 86400000;
  const fmt = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  window.makeFakePatients = function (n, today) {
    const r = mulberry32(20261230);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const int = (a, b) => a + Math.floor(r() * (b - a + 1));
    const list = [];

    for (let i = 0; i < n; i++) {
      const sex = r() < 0.52 ? "女" : "男";
      const name = pick(SURNAMES) + pick(sex === "女" ? GIVEN_F : GIVEN_M);
      const bucket = r();
      const age = bucket < 0.15 ? int(6, 15) : bucket < 0.6 ? int(18, 44) : int(45, 78);
      const birth = new Date(today.getTime() - (age * 365.25 + int(0, 360)) * DAY);

      const firstAgo = Math.min(int(5, 365 * 6), (age - 4) * 365);
      const lastAgo = Math.floor(firstAgo * r() * r()); // 偏向最近
      const firstVisit = new Date(today.getTime() - firstAgo * DAY);
      const lastVisit = new Date(today.getTime() - lastAgo * DAY);

      const tags = [];
      if (age <= 15 && r() < 0.8) tags.push("兒童近視控制");
      if (age >= 45 && r() < 0.7) tags.push("老花");
      if (age >= 16 && age <= 50 && r() < 0.3) tags.push("隱形眼鏡");
      if (r() < 0.15) tags.push("高度近視");
      if (r() < 0.2) tags.push("散光");
      if (age >= 30 && r() < 0.12) tags.push("乾眼");

      const [city, dist, roads] = pick(AREAS);
      const floor = r() < 0.6 ? `${int(2, 14)}樓` : "";

      list.push({
        name,
        sex,
        birth: fmt(birth),
        phone: `09${int(10, 89)}-${String(int(0, 999)).padStart(3, "0")}-${String(int(0, 999)).padStart(3, "0")}`,
        email: "",
        address: `${city}${dist}${pick(roads)}${int(1, 320)}號${floor}`,
        firstVisit: fmt(firstVisit),
        lastVisit: fmt(lastVisit),
        tags: TAGS.filter((t) => tags.includes(t)),
        note: pick(NOTES),
        _emailRoll: r(),
      });
    }

    // 病歷號依初診日排序編號
    list.sort((a, b) => a.firstVisit.localeCompare(b.firstVisit));
    list.forEach((p, idx) => {
      p.id = "P" + String(1001 + idx);
      p.email = p._emailRoll < 0.55 ? `patient${1001 + idx}@example.com` : "";
      delete p._emailRoll;
    });
    return list;
  };
})();
