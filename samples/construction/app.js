// 現場ノート（小さな工務店向けの制作サンプル）
// 会社名・現場・数字はすべて架空の例。写真は SVG の絵で代用する。外部との通信も、端末への保存もしない。
"use strict";

const { $, el, sum, count, yen, toDay, addDays, dateText, readNumber, showMessage, copyText } = Kit;

const TODAY = "2027-01-20";
const PRICE_LIMIT_DAYS = 183; // 仕入れ値を確かめ直すまでの日数（約6か月）
const TAX = 0.1;

/* ---------- 見本のデータ ---------- */

// cover は、その日を過ぎると写真が撮れなくなる工程
const sites = {
  t: {
    label: "T様邸（新築）", name: "T様邸 新築工事", cover: { date: "2027-01-21", work: "コンクリート打設" },
    needs: { slab: "底盤の配筋", wallbar: "立上りの配筋", opening: "開口部の補強", anchor: "アンカーボルト" },
  },
  k: {
    label: "K様邸（断熱）", name: "K様邸 断熱リフォーム工事", cover: { date: "2027-01-25", work: "ボード張り" },
    needs: { floor: "床の断熱材", wall: "壁の断熱材", ceiling: "天井の断熱材" },
  },
};

const photos = [
  { site: "t", by: "村上", time: "10:12", scene: "slab", place: "slab" },
  { site: "t", by: "村上", time: "10:14", scene: "slab", place: "slab", close: true },
  { site: "t", by: "野口", time: "14:30", scene: "wallbar", place: "wallbar" },
  { site: "t", by: "野口", time: "15:41", scene: "anchor", glare: true, reason: "黒板の字が光って読めません" },
  { site: "k", by: "平田", time: "11:05", scene: "floor", place: "floor" },
  { site: "k", by: "平田", time: "13:22", scene: "wall", place: "wall" },
  { site: "k", by: "平田", time: "15:10", scene: "ceiling", glare: true, reason: "壁か天井か、写真だけでは決められません" },
];
photos.forEach((photo) => { photo.place ??= ""; });

const talk = [
  { by: "村上", time: "16:52", text: "配筋おわり。明日朝イチで生コン入るんで、9時に全員集合で" },
  { by: "野口", time: "17:05", text: "今日は5人。鉄筋が届くの待って2時間止まった。結束線、あと1巻きしかない" },
  { by: "平田", time: "17:20", text: "帰りにトラックで側溝のフタ踏んで割ってしもた。お隣の前のとこ" },
];

const items = [
  { name: "足場", unit: "㎡", amount: 180, price: 1100, cost: 850, asked: "2026-12-10" },
  { name: "外壁塗装（下地とも）", unit: "㎡", amount: 150, price: 3200, cost: 2450, asked: "2026-11-05" },
  { name: "雨どい交換", unit: "m", amount: 38, price: 4800, cost: 3900, asked: "2026-04-14" },
  { name: "シーリング打ち替え", unit: "m", amount: 96, price: 1050, cost: 820, asked: "2026-03-02" },
  { name: "現場管理費", unit: "式", amount: 1, price: 90000, cost: 45000, asked: "2026-12-10" },
];

const works = [
  { label: "工事写真の仕分けと台帳", count: 22, before: 45, after: 12 },
  { label: "日報をまとめる", count: 22, before: 25, after: 8 },
  { label: "見積をつくる", count: 10, before: 90, after: 45 },
  { label: "仕入先に単価を確かめる", count: 10, before: 20, after: 8 },
];

/* ---------- 写真の代わりの絵 ---------- */

function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children.flat(Infinity));
  return node;
}

const line = (x1, y1, x2, y2, stroke, width = 2.4) => svg("line", { x1, y1, x2, y2, stroke, "stroke-width": width, "stroke-linecap": "round" });
const rect = (x, y, width, height, fill, extra = {}) => svg("rect", { x, y, width, height, fill, ...extra });
const steps = (from, to, by) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);

const BAR = "#5a463a";
const WOOD = "#c79a5f";
const SCENES = {
  slab: () => [rect(0, 0, 160, 110, "#b5a995"),
    steps(18, 106, 15).map((y) => line(0, y, 160, y, BAR)), steps(-30, 190, 22).map((x) => line(80 + (x - 80) * 0.6, 0, x, 110, BAR))],
  wallbar: () => [rect(0, 0, 160, 110, "#d8d3c8"), rect(0, 78, 160, 32, "#a69c8b"), rect(0, 30, 160, 52, WOOD, { opacity: 0.55 }),
    steps(10, 154, 14).map((x) => line(x, 12, x, 84, BAR)), steps(24, 78, 18).map((y) => line(0, y, 160, y, BAR))],
  anchor: () => [rect(0, 0, 160, 110, "#d8d3c8"), rect(0, 52, 160, 58, WOOD), rect(0, 60, 160, 50, "#a89f90"),
    [30, 74, 118, 150].map((x) => [line(x, 14, x, 86, "#6f7b80", 4), rect(x - 6, 28, 12, 7, "#4d585c"), line(x, 86, x + 8, 90, "#6f7b80", 4)])],
  floor: () => [rect(0, 0, 160, 110, "#e8d28a"),
    steps(-60, 220, 40).map((x) => line(80 + (x - 80) * 0.45, 0, x, 110, WOOD, 8)), line(0, 8, 160, 8, WOOD, 7)],
  wall: () => [rect(0, 0, 160, 110, "#ecc9b4"), steps(12, 148, 12).map((y) => line(0, y, 160, y, "#dfb39a", 1.4)),
    steps(8, 156, 37).map((x) => line(x, 0, x, 110, WOOD, 9)), rect(0, 0, 160, 9, WOOD)],
  ceiling: () => [rect(0, 0, 160, 110, "#c9a893"), steps(12, 148, 12).map((x) => line(x, 0, x, 110, "#b8937c", 1.4)),
    steps(12, 104, 30).map((y) => line(0, y, 160, y - 14, "#a27b49", 9)), rect(0, 0, 160, 110, "#1f2623", { opacity: 0.22 })],
};

function picture(photo) {
  const site = sites[photo.site];
  const board = [site.name.split(" ")[0], site.needs[photo.scene], "2027.1.20"];
  return svg("svg", { viewBox: photo.close ? "30 20 100 68.75" : "0 0 160 110", "aria-hidden": "true" },
    SCENES[photo.scene](),
    svg("g", { transform: photo.close ? "translate(34 46) scale(.62)" : "translate(6 62)" },
      rect(0, 0, 72, 42, "#1f4a3d", { stroke: "#b98a52", "stroke-width": 3 }),
      board.map((text, i) => {
        const node = svg("text", { x: 6, y: 13 + i * 11, fill: "#f4f4ea", "font-size": 8, "font-weight": 700 });
        node.textContent = text;
        return node;
      }),
      photo.glare ? svg("ellipse", { cx: 38, cy: 19, rx: 33, ry: 15, fill: "#ffffff", opacity: 0.88 }) : []));
}

/* ---------- 工事写真 ---------- */

let siteKey = "t";
const SKIP = "skip";
const photosOf = (key) => photos.filter((p) => p.site === key);
const missingOf = (key) => Object.keys(sites[key].needs).filter((need) => !photosOf(key).some((p) => p.place === need));
const daysLeft = (key) => toDay(sites[key].cover.date) - toDay(TODAY);
const whenText = (key) => (daysLeft(key) === 1 ? `明日（${dateText(sites[key].cover.date)}）` : dateText(sites[key].cover.date));

function setupPhotos() {
  $("site-seg").replaceChildren(Kit.segment({
    label: "現場", options: Object.entries(sites).map(([key, s]) => [key, s.label]), value: siteKey,
    onChange: (key) => { siteKey = key; renderPhotoCards(); renderPhotoStatus(); },
  }));
  // 場所が未定の写真が残っていると、足りない写真を間違えて頼んでしまうので先に決めてもらう
  const undecided = () => {
    const open = photosOf(siteKey).filter((p) => !p.place);
    if (!open.length) return false;
    showMessage($("photo-msg"), `先に、場所が未定の写真${open.length}枚の場所を選んでください`, true);
    $(`place-${photos.indexOf(open[0])}`).focus();
    return true;
  };
  $("ask-copy").addEventListener("click", () => {
    if (!undecided()) copyText($("ask-text").textContent, $("photo-msg"));
  });
  $("album").addEventListener("click", () => {
    if (undecided()) return;
    const site = sites[siteKey];
    const used = Object.entries(site.needs).flatMap(([need, name]) => photosOf(siteKey).filter((p) => p.place === need).map((p) => [p, name]));
    Kit.printNode(`工事写真台帳　${site.name}`, el("div", { class: "album" }, used.map(([p, name], i) =>
      el("figure", {}, picture(p), el("figcaption", { text: `${i + 1}．${name}　${dateText(TODAY, true)} ${p.time}　撮影：${p.by}` })))));
  });
  renderPhotoCards();
  renderPhotoStatus();
}

function renderPhotoCards() {
  const { needs } = sites[siteKey];
  $("photos").replaceChildren(...photosOf(siteKey).map((photo) => {
    const id = `place-${photos.indexOf(photo)}`;
    const note = el("p", { class: "must", text: photo.reason ?? "" });
    const card = el("li", {},
      picture(photo),
      el("div", { class: "cap" },
        el("p", { text: `${photo.time}　${photo.by}` }),
        note,
        Kit.selectField({
          id, label: "場所", value: photo.place,
          options: [["", "選んでください"], ...Object.entries(needs), [SKIP, "台帳に使わない"]],
        })));
    const paint = () => {
      card.classList.toggle("unsure", !photo.place);
      note.hidden = !photo.reason || Boolean(photo.place);
    };
    card.querySelector("select").addEventListener("change", (event) => {
      photo.place = event.target.value;
      paint();
      renderPhotoStatus();
    });
    paint();
    return card;
  }));
}

function renderPhotoStatus() {
  const site = sites[siteKey];
  const list = photosOf(siteKey);
  const missing = missingOf(siteKey);
  const open = list.filter((p) => !p.place).length;
  const names = missing.map((need) => site.needs[need]);

  $("photo-alerts").replaceChildren(...(missing.length ? [Kit.alertBox({
    title: `${whenText(siteKey)}の${site.cover.work}で見えなくなります`,
    text: `まだ無い写真：${names.join("、")}${open ? `（場所が決まっていない写真が${open}枚あります）` : ""}`,
  })] : []));
  Kit.counts($("photo-counts"), [["今日届いた", list.length, "枚"], ["場所が未定", open, "枚"], ["足りない場所", missing.length, "か所"]]);
  $("need-title").textContent = `${site.cover.work}の前に要る写真`;
  $("need").replaceChildren(...Object.entries(site.needs).map(([need, name]) => {
    const n = list.filter((p) => p.place === need).length;
    return el("li", { class: n ? "is-ok" : "is-ng" },
      el("span", { class: "sign-mark", role: "img", "aria-label": n ? "ある" : "ない", text: n ? "○" : "×" }),
      el("div", {}, el("b", { text: name }), el("p", { text: n ? `${n}枚` : "まだありません" })));
  }));
  $("ask-text").textContent = missing.length
    ? [`【${site.name}】`, `${whenText(siteKey)}の${site.cover.work}の前に、次の写真をお願いします。`, ...names.map((name) => `・${name}`), "黒板に、工事名・場所・日付を入れてください。"].join("\n")
    : `【${site.name}】\n${site.cover.work}の前に要る写真は、全部そろいました。`;
  showMessage($("photo-msg"), "");
}

/* ---------- 日報 ---------- */

function setupReport() {
  $("talk").replaceChildren(...talk.map((m) => el("li", {}, el("p", { class: "by", text: `${m.by}　${m.time}` }), el("p", { text: m.text }))));
  const draft = Kit.draftBox({
    label: "日報の下書き", button: "日報をコピー",
    value: [
      "【1月20日 T様邸 新築工事】",
      "■ 今日の作業：基礎の配筋（完了）　※村上 16:52",
      "■ 人数：5名　※野口 17:05",
      "■ 止まった時間：鉄筋の到着待ちで2時間　※野口 17:05",
      "■ 明日の予定：9時に全員集合、コンクリート打設　※村上 16:52",
      "■ 要る材料：結束線（残り1巻き）　※野口 17:05",
      "■ 連絡が必要：お隣の前の側溝のふたを、トラックで割った　※平田 17:20",
      "　・お隣への連絡：［誰が、いつ伝えたか］",
      "　・道路や側溝の管理者への連絡：［済み／まだ］",
    ].join("\n"),
  });
  $("daily").replaceChildren(
    el("div", { class: "alert", style: "margin-bottom:14px" }, el("b", { text: "先に知らせたいこと" }),
      el("p", { text: "「側溝のフタを割った」は、作業の報告に埋もれやすい話なので分けて出しました。連絡をしたかどうかは、書き入れてください。" })),
    draft.textarea,
    el("div", { class: "checks" }, el("b", { text: "送る前に確かめること" }), el("ul", { id: "daily-checks" })),
    draft.actions);
}

// 写真の画面で直した結果を、明日の打設の注意に反映する
function renderReportChecks() {
  const missing = missingOf("t").map((need) => sites.t.needs[need]);
  $("daily-checks").replaceChildren(
    el("li", { text: "側溝の件は、メッセージに連絡の話がありませんでした" }),
    el("li", {}, missing.length ? `明日の打設の前に要る写真が、まだ足りません（${missing.join("、")}）。` : "明日の打設の前に要る写真は、そろっています。",
      missing.length && el("a", { href: "#photos", text: "写真を見る" })));
}

/* ---------- 見積 ---------- */

const isStale = (item) => toDay(TODAY) - toDay(item.asked) > PRICE_LIMIT_DAYS;

function setupQuote() {
  $("quote-items").append(...items.map((item, i) => el("div", { class: "work" },
    el("h3", { text: item.name }),
    isStale(item) && el("p", { class: "stale", id: `qt-${i}-stale`, text: `仕入れ値は${dateText(item.asked, true)}のもの` }),
    el("div", { class: "trio" },
      Kit.numberField({ id: `qt-${i}-amount`, label: "数量", unit: item.unit, value: item.amount }),
      Kit.numberField({ id: `qt-${i}-price`, label: "売る単価", unit: "円", value: item.price, step: "10" }),
      Kit.numberField({ id: `qt-${i}-cost`, label: "仕入れ単価", unit: "円", value: item.cost, step: "10" })),
    isStale(item) && el("label", { class: "tick" }, el("input", { type: "checkbox", id: `qt-${i}-asked` }), "今の仕入れ値を確かめた"))));
  $("target-field").replaceChildren(...Kit.numberField({ id: "target", label: "目標の粗利率", unit: "%", value: 25 }).childNodes);
  $("panel-quote").addEventListener("input", renderQuote);
  $("quote-print").addEventListener("click", () => {
    const waiting = items.map((_, i) => $(`qt-${i}-asked`)).filter((input) => input && !input.checked);
    if (waiting.length) {
      showMessage($("quote-msg"), `仕入れ値が古いままの項目が${waiting.length}つあります`, true);
      waiting[0].focus();
      return;
    }
    Kit.printNode("御見積書", $("quote-sheet"));
  });
  renderQuote();
}

function renderQuote() {
  const rows = items.map((item, i) => {
    const [amount, price, cost] = ["amount", "price", "cost"].map((key) => readNumber($(`qt-${i}-${key}`)));
    $(`qt-${i}-stale`)?.toggleAttribute("hidden", $(`qt-${i}-asked`).checked);
    return { ...item, amount, price, total: Math.round(amount * price), paid: Math.round(amount * cost) };
  });
  const subtotal = sum(rows, (r) => r.total);
  const paid = sum(rows, (r) => r.paid);
  const tax = Math.floor(subtotal * TAX);
  const margin = subtotal ? ((subtotal - paid) / subtotal) * 100 : 0;
  const target = readNumber($("target"));
  // 目標の粗利率にするには、税抜でいくら足りないか
  const short = target < 100 ? Math.ceil(paid / (1 - target / 100) - subtotal) : 0;
  const low = subtotal > 0 && margin < target;

  Kit.results($("margin"), [
    ["仕入れと外注の合計", yen(paid)],
    ["粗利", `${subtotal < paid ? "−" : ""}${yen(Math.abs(subtotal - paid))}`, subtotal < paid],
    ["粗利率", subtotal ? `${margin.toFixed(1)}%` : "—", low],
    ...(low && short > 0 ? [["目標まで足りない額（税抜）", yen(short), true]] : []),
  ]);

  const used = rows.filter((r) => r.total);
  $("quote-sheet").replaceChildren(
    el("p", { class: "quote-name" }, "H様　外壁の塗り替え・雨どい交換工事", el("br"),
      `やまばと工務店　${dateText(TODAY, true)}　有効期限 ${dateText(addDays(TODAY, 30), true)}`),
    el("table", { class: "quote-sheet" },
      el("thead", {}, el("tr", {}, ["項目", "数量", "単価", "金額"].map((text) => el("th", { scope: "col", text })))),
      el("tbody", {}, used.map((r) => el("tr", {},
        el("td", { text: r.name }), el("td", { text: `${r.amount.toLocaleString("ja-JP")}${r.unit}` }), el("td", { text: count(r.price) }), el("td", { text: count(r.total) })))),
      el("tfoot", {}, [["小計", subtotal], ["消費税（10%）", tax], ["合計", subtotal + tax]].map(([label, n]) =>
        el("tr", {}, el("th", { scope: "row", colspan: "3", text: label }), el("td", { text: yen(n) }))))));
  $("quote-print").disabled = !subtotal;
  showMessage($("quote-msg"), "");
}

/* ---------- 開始 ---------- */

setupPhotos();
setupReport();
setupQuote();
Kit.setupEffect($("effect"), { works, wage: 1600 });
Kit.setupTabs([["photos", "写真"], ["report", "日報"], ["quote", "見積"], ["effect", "減る時間"]], { report: renderReportChecks });
