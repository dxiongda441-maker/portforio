// 畑ノート（農業法人向けの制作サンプル）
// 農園名・薬剤・数字はすべて架空の例。外部との通信も、端末への保存もしない。
"use strict";

const { $, el, sum, count, yen, addDays, dateText, readNumber, showMessage, copyText } = Kit;

const TODAY = "2027-01-20";
const WAGE = 1300; // 1時間の人件費（例）

/* ---------- 見本のデータ ---------- */

// harvest は次の収穫の予定日
const fields = {
  h1: { sign: "1号", name: "ハウス1号", crop: "ミニトマト", harvest: "2027-01-21" },
  h2: { sign: "2号", name: "ハウス2号", crop: "いちご", harvest: "2027-01-20" },
  a: { sign: "A", name: "畑A", crop: "ほうれん草", harvest: "2027-01-25" },
  b: { sign: "B", name: "畑B", crop: "小松菜", harvest: "2027-01-20" },
};

// uses の max はその薬剤の回数、ingredientMax は同じ有効成分を含む農薬を合わせた回数
const products = {
  A: {
    name: "薬剤A（殺虫剤）", ingredient: "成分P",
    uses: {
      ミニトマト: { thin: [1000, 2000], days: 1, max: 3, ingredientMax: 3 },
      いちご: { thin: [2000, 2000], days: 1, max: 2, ingredientMax: 2 },
    },
  },
  B: {
    name: "薬剤B（殺菌剤）", ingredient: "成分Q",
    uses: {
      ミニトマト: { thin: [1000, 1000], days: 1, max: 4, ingredientMax: 4 },
      いちご: { thin: [1000, 1500], days: 1, max: 3, ingredientMax: 3 },
      ほうれん草: { thin: [1500, 2000], days: 7, max: 2, ingredientMax: 2 },
      小松菜: { thin: [2000, 2000], days: 7, max: 2, ingredientMax: 2 },
    },
  },
  C: {
    name: "薬剤C（殺虫剤）", ingredient: "成分P",
    uses: {
      ミニトマト: { thin: [2000, 2000], days: 1, max: 2, ingredientMax: 3 },
      ほうれん草: { thin: [2000, 2000], days: 3, max: 2, ingredientMax: 2 },
      小松菜: { thin: [1000, 2000], days: 7, max: 2, ingredientMax: 2 },
    },
  },
};

const records = [
  { date: "2027-01-15", field: "b", product: "C", thin: 2000, by: "村井" },
  { date: "2027-01-13", field: "h1", product: "A", thin: 1500, by: "田村" },
  { date: "2027-01-06", field: "h1", product: "C", thin: 2000, by: "田村" },
  { date: "2026-12-28", field: "h2", product: "B", thin: 1000, by: "小川" },
  { date: "2026-12-20", field: "h1", product: "A", thin: 1500, by: "田村" },
];

const TODAY_LANGS = [["ja", "日本語", "ja"], ["easy", "やさしい日本語", "ja"], ["id", "インドネシア語", "id"]];
const tasks = [
  {
    field: "h1", start: "7:30", people: ["田村", "デウィ", "リズキ"],
    work: { ja: "わき芽取りと誘引", easy: "《小|ちい》さい《芽|め》を とる。くきを ひもに とめる。", id: "Buang tunas samping dan ikat batang ke tali" },
    bring: { ja: "はさみ・手袋", easy: "はさみ、《手袋|てぶくろ》", id: "Gunting, sarung tangan" },
  },
  {
    field: "h2", start: "7:00", people: ["小川", "アユ", "三木"], harvest: true,
    work: { ja: "いちごの収穫とパック詰め", easy: "いちごを とる。パックに いれる。", id: "Panen stroberi dan masukkan ke kemasan" },
    bring: { ja: "収穫かご・手袋", easy: "かご、《手袋|てぶくろ》", id: "Keranjang panen, sarung tangan" },
  },
  {
    field: "a", start: "8:30", people: ["古川", "ブディ"],
    work: { ja: "ほうれん草の草取り", easy: "ほうれん草の はたけの《草|くさ》を とる。", id: "Cabut rumput di ladang bayam" },
    bring: { ja: "草かき・手袋", easy: "《草|くさ》かき、《手袋|てぶくろ》", id: "Alat penyiang, sarung tangan" },
  },
  {
    field: "b", start: "7:00", people: ["村井", "プトリ", "今野"], harvest: true,
    work: { ja: "小松菜の収穫", easy: "《小松菜|こまつな》を とる。", id: "Panen komatsuna" },
    bring: { ja: "鎌・コンテナ・手袋", easy: "かま、コンテナ、《手袋|てぶくろ》", id: "Sabit, keranjang, sarung tangan" },
    instead: {
      harvest: false,
      work: { ja: "防虫ネットの点検と補修", easy: "《虫|むし》を ふせぐ ネットを みる。あなを なおす。", id: "Periksa jaring serangga dan perbaiki yang berlubang" },
      bring: { ja: "補修テープ・はさみ", easy: "テープ、はさみ", id: "Selotip perbaikan, gunting" },
    },
  },
];

const manual = {
  owner: "つゆくさ農園　作業手順書",
  langs: [["ja", "日本語", "ja"], ["easy", "やさしい日本語", "ja"], ["id", "インドネシア語", "id"]],
  source: {
    title: "録音した話（栽培歴40年の方）",
    text: "ほうれん草は朝のうちに採る。昼になると、しおれるからな。ええ大きさになったやつだけ、根元を持って、根をちょっと残して鎌で切る。根が無いと葉がばらばらになる。黄色い葉と虫食いは外して、水をよう切ってから袋に入れる。ぬれたままだと傷む。量はいつもの目方で、入れたらすぐ冷蔵庫。",
  },
  questions: [
    { id: "size", label: "採ってよい草丈", unit: "cm以上", hint: "話では「ええ大きさになったやつ」" },
    { id: "gram", label: "1袋に入れる重さ", unit: "g", hint: "話では「いつもの目方」。出荷先の決まりも見てください" },
    { id: "temp", label: "冷蔵庫の温度", unit: "度", hint: "話には出てきません" },
  ],
  title: { ja: "ほうれん草の収穫と袋詰め", easy: "ほうれん草を とって、《袋|ふくろ》に いれる", id: "Panen dan pengemasan bayam" },
  steps: [
    {
      text: { ja: "切れにくい手袋を着ける。", easy: "《手|て》が きれない《手袋|てぶくろ》を つける。", id: "Pakai sarung tangan anti-potong." },
      why: { ja: "鎌で手を切らないため。", easy: "かまで《手|て》を きらないため。", id: "Agar tangan tidak terluka oleh sabit." },
      from: "話には無し。農園の安全の決まりから足した手順",
    },
    {
      text: { ja: "朝のうちに収穫する。", easy: "《朝|あさ》の すずしい《時間|じかん》に とる。", id: "Panen pada pagi hari." },
      why: { ja: "昼になると、しおれる。", easy: "《昼|ひる》は、《葉|は》が よわく なります。", id: "Pada siang hari, bayam menjadi layu." },
      from: "話の「朝のうちに採る」から",
    },
    {
      text: { ja: "草丈が{size}cm以上の株だけを採る。", easy: "《高|たか》さが {size} cm より おおきい ものだけ とる。", id: "Panen hanya tanaman yang tingginya {size} cm atau lebih." },
      from: "話の「ええ大きさになったやつ」から",
    },
    {
      text: { ja: "根元を持ち、根を少し残して鎌で切る。", easy: "ねもとを もつ。《根|ね》を すこし のこして、かまで きる。", id: "Pegang pangkalnya, lalu potong dengan sabit. Sisakan sedikit akarnya." },
      why: { ja: "根が無いと、葉がばらばらになる。", easy: "《根|ね》が ないと、《葉|は》が ばらばらに なります。", id: "Tanpa akar, daunnya akan terlepas." },
      from: "話の「根をちょっと残して」から",
    },
    {
      text: { ja: "黄色い葉と、虫に食われた葉を外す。", easy: "《黄色|きいろ》い《葉|は》と、《虫|むし》が たべた《葉|は》を とる。", id: "Buang daun yang kuning dan daun yang dimakan serangga." },
      from: "話の「黄色い葉と虫食いは外して」から",
    },
    {
      text: { ja: "水をよく切り、1袋に{gram}gずつ入れる。", easy: "《水|みず》を よく きる。《1袋|ひとふくろ》に {gram} g いれる。", id: "Tiriskan airnya, lalu masukkan {gram} g ke setiap kantong." },
      why: { ja: "ぬれたままだと傷む。", easy: "ぬれていると、わるく なります。", id: "Jika basah, bayam cepat busuk." },
      from: "話の「水をよう切ってから」から",
    },
    {
      text: { ja: "すぐに{temp}度の冷蔵庫に入れる。", easy: "すぐに《冷蔵庫|れいぞうこ》に いれる。《冷蔵庫|れいぞうこ》は {temp} 度。", id: "Segera masukkan ke ruang pendingin bersuhu {temp} derajat." },
      from: "話の「入れたらすぐ冷蔵庫」から",
    },
  ],
};

const shipments = [
  { name: "いちご", boxes: 95, price: 2200, hours: 88 },
  { name: "ミニトマト", boxes: 140, price: 1450, hours: 96 },
  { name: "ほうれん草", boxes: 120, price: 900, hours: 74 },
  { name: "小松菜", boxes: 110, price: 780, hours: 38 },
];

const works = [
  { label: "作業の割り当て表づくりと翻訳", count: 22, before: 30, after: 8 },
  { label: "農薬の記録と、回数・収穫日の確認", count: 12, before: 20, after: 5 },
  { label: "出荷と作業時間の集計", count: 22, before: 25, after: 6 },
  { label: "手順書づくりと翻訳", count: 1, before: 300, after: 90 },
];

/* ---------- 農薬の決まり ---------- */

// 使った日から、ラベルの「収穫◯日前まで」の日数がたつと収穫できる
const useOf = (record) => products[record.product].uses[fields[record.field].crop];
const harvestFrom = (record) => addDays(record.date, useOf(record).days);

// その場所で、いま記録されている農薬から見て収穫できる最初の日と、その元になった記録
function harvestLimit(fieldKey) {
  return records
    .filter((r) => r.field === fieldKey)
    .map((record) => ({ record, from: harvestFrom(record) }))
    .sort((a, b) => b.from.localeCompare(a.from))[0];
}

/* ---------- 今日の作業 ---------- */

let todayLang = "ja";
const LABELS = {
  ja: { start: "開始", people: "担当", bring: "持ち物" },
  easy: { start: "から", people: "ひと", bring: "もっていく もの" },
  id: { start: "mulai", people: "Petugas", bring: "Bawa" },
};
const FIELD_ID = { h1: "Rumah kaca 1", h2: "Rumah kaca 2", a: "Ladang A", b: "Ladang B" };
const langCode = (key) => TODAY_LANGS.find(([k]) => k === key)[2];

function conflicts() {
  return tasks.filter((t) => t.harvest).map((task) => ({ task, limit: harvestLimit(task.field) }))
    .filter(({ limit }) => limit && limit.from > TODAY);
}

function renderToday() {
  const ng = conflicts();
  $("alerts").replaceChildren(...ng.map(({ task, limit }) => {
    const field = fields[task.field];
    return Kit.alertBox({
      title: "今日は収穫できません",
      text: `${field.name}の${field.crop}は、${dateText(limit.record.date)}に${products[limit.record.product].name}を使っています。収穫できるのは${dateText(limit.from)}からです。`,
      action: task.instead && {
        href: "#today", text: `「${task.instead.work.ja}」に変える`,
        onclick: (event) => {
          event.preventDefault();
          Object.assign(task, task.instead, { instead: undefined });
          renderToday();
        },
      },
    });
  }));

  const label = LABELS[todayLang];
  const lang = langCode(todayLang);
  const stopped = new Set(ng.map(({ task }) => task));
  $("tasks").replaceChildren(...tasks.slice().sort((a, b) => a.start.localeCompare(b.start)).map((task) => el("li", {},
    el("span", { class: "mark tatefuda", text: fields[task.field].sign }),
    el("p", { class: "who" }, todayLang === "id" ? FIELD_ID[task.field] : fields[task.field].name,
      el("span", { lang, text: todayLang === "id" ? `${label.start} ${task.start}` : `${task.start}${label.start}` })),
    el("ul", { lang },
      stopped.has(task) && el("li", { class: "must", lang: "ja", text: "農薬の記録とぶつかっています" }),
      el("li", {}, el("b", {}, Kit.richText(task.work[todayLang], {}))),
      el("li", { text: `${label.people}：${task.people.join("・")}` }),
      el("li", {}, `${label.bring}：`, Kit.richText(task.bring[todayLang], {}))))));
}

function setupToday() {
  $("today-seg").replaceChildren(Kit.segment({
    label: "表の言葉", options: TODAY_LANGS, value: todayLang,
    onChange: (key) => { todayLang = key; renderToday(); },
  }));
  $("print").addEventListener("click", () => Kit.printNode("1月20日（水）の作業", $("tasks")));
  renderToday();
}

/* ---------- 農薬を使う前の確認 ---------- */

function setupSpray() {
  $("spray-fields").replaceChildren(
    Kit.selectField({ id: "sp-field", label: "場所", value: "h1", options: Object.entries(fields).map(([key, f]) => [key, `${f.name}（${f.crop}）`]) }),
    Kit.selectField({ id: "sp-product", label: "農薬", value: "A", options: Object.entries(products).map(([key, p]) => [key, p.name]) }),
    Kit.numberField({ id: "sp-thin", label: "薄める倍率", unit: "倍", value: 1500, step: "100" }),
    el("div", { class: "field" }, el("label", { for: "sp-date", text: "使う日" }), el("input", { type: "date", id: "sp-date", value: TODAY })));
  $("spray-fields").addEventListener("input", renderSpray);
  $("spray-save").addEventListener("click", () => {
    const { plan, ok } = checkSpray();
    if (!ok) return;
    records.push({ ...plan, by: "あなた" });
    records.sort((a, b) => b.date.localeCompare(a.date));
    renderSpray();
    renderToday();
    showMessage($("spray-msg"), "記録しました。下の一覧に加わっています");
  });
  $("records-print").addEventListener("click", () => Kit.printNode("つゆくさ農園　農薬の使用記録", $("records")));
  renderSpray();
}

function checkSpray() {
  const plan = { field: $("sp-field").value, product: $("sp-product").value, thin: readNumber($("sp-thin")), date: $("sp-date").value };
  const field = fields[plan.field];
  const product = products[plan.product];
  const use = product.uses[field.crop];
  const points = [];
  const add = (ok, title, text) => points.push({ ok, title, text });

  if (!use) {
    add(false, "この作物には使えません", `${product.name}のラベルに、${field.crop}は載っていません。`);
    return { plan, points, ok: false };
  }
  add(true, "作物", `ラベルに${field.crop}が載っています。`);

  const [low, high] = use.thin;
  const range = low === high ? `${count(low)}倍` : `${count(low)}〜${count(high)}倍`;
  const thinOk = plan.thin >= low && plan.thin <= high;
  add(thinOk, "濃さ", !plan.thin ? `倍率を入れてください。ラベルは${range}です。`
    : thinOk ? `${count(plan.thin)}倍。ラベルの${range}に入っています。`
      : `${count(plan.thin)}倍は${plan.thin < low ? "濃すぎます" : "薄すぎます"}。ラベルは${range}です。`);

  // 名前が違っても、同じ有効成分なら回数を合わせて数える
  const past = records.filter((r) => r.field === plan.field);
  const own = past.filter((r) => r.product === plan.product).length;
  const same = past.filter((r) => products[r.product].ingredient === product.ingredient);
  const names = Object.keys(products)
    .map((key) => [key, same.filter((r) => r.product === key).length])
    .filter(([, n]) => n)
    .map(([key, n]) => `薬剤${key} ${n}回`).join("、");
  add(own < use.max, `${product.name}の回数`, own < use.max
    ? `今回で${own + 1}回目。${use.max}回まで使えます。`
    : `もう${own}回使いました。${use.max}回までの決まりです。`);
  add(same.length < use.ingredientMax, `${product.ingredient}を含む農薬の合計`, same.length < use.ingredientMax
    ? `今回で${same.length + 1}回目。合わせて${use.ingredientMax}回まで使えます。`
    : `もう${same.length}回です（${names}）。名前が違っても同じ成分なので、合わせて${use.ingredientMax}回までです。`);

  if (!plan.date) {
    add(false, "収穫の日", "使う日を入れてください。");
  } else if (plan.date < TODAY) {
    add(false, "使う日", "過ぎた日付です。これから使う日を入れてください。");
  } else {
    const from = addDays(plan.date, use.days);
    const fits = field.harvest < plan.date || field.harvest >= from;
    add(fits, "収穫の日", fits
      ? `収穫できるのは${dateText(from)}からです（収穫${use.days}日前まで）。`
      : `収穫できるのは${dateText(from)}からです。${dateText(field.harvest)}の収穫予定とぶつかります。`);
  }
  return { plan, points, ok: points.every((p) => p.ok) };
}

function renderSpray() {
  const { points, ok } = checkSpray();
  const ng = points.filter((p) => !p.ok);
  $("verdict").replaceChildren(el("div", { class: `verdict ${ok ? "ok" : "ng"}` },
    el("b", { text: ok ? "決まりの中で使えます" : "このままでは使えません" }),
    el("p", { text: ok ? "使う前に、もう一度ラベルの現物を見てください。" : `引っかかったところ：${ng.map((p) => p.title).join("、")}` })));
  $("points").replaceChildren(...points.map((p) => el("li", { class: p.ok ? "is-ok" : "is-ng" },
    el("span", { class: "sign-mark", "aria-label": p.ok ? "よい" : "だめ", role: "img", text: p.ok ? "○" : "×" }),
    el("div", {}, el("b", { text: p.title }), el("p", { text: p.text })))));
  $("spray-save").disabled = !ok;
  showMessage($("spray-msg"), "");

  $("records").replaceChildren(...records.map((r) => el("li", {},
    el("span", { class: "mark tatefuda", text: fields[r.field].sign }),
    el("p", { class: "who" }, dateText(r.date, true), el("span", { text: `${fields[r.field].name}・${fields[r.field].crop}` })),
    el("ul", {},
      el("li", { text: `${products[r.product].name}／${products[r.product].ingredient}／${count(r.thin)}倍` }),
      el("li", { text: `収穫できる日：${dateText(harvestFrom(r))}から` }),
      el("li", { text: `記録した人：${r.by}` })))));
}

/* ---------- 出荷と手間 ---------- */

function setupShip() {
  $("ship-fields").append(...shipments.map((s, i) => el("div", { class: "work" },
    el("h3", { text: s.name }),
    el("div", { class: "trio" },
      Kit.numberField({ id: `sh-${i}-boxes`, label: "出荷", unit: "箱", value: s.boxes }),
      Kit.numberField({ id: `sh-${i}-price`, label: "1箱の値段", unit: "円", value: s.price, step: "10" }),
      Kit.numberField({ id: `sh-${i}-hours`, label: "作業時間", unit: "h", value: s.hours })))));
  $("ship-fields").addEventListener("input", renderShip);
  $("ship-copy").addEventListener("click", () => copyText($("ship-text").textContent, $("ship-msg")));
  renderShip();
}

function renderShip() {
  const rows = shipments.map((s, i) => {
    const [boxes, price, hours] = ["boxes", "price", "hours"].map((key) => readNumber($(`sh-${i}-${key}`)));
    const sales = boxes * price;
    return { name: s.name, sales, hours, perHour: hours ? sales / hours : 0, left: sales - hours * WAGE };
  });
  const ranked = rows.filter((r) => r.hours && r.sales).sort((a, b) => b.perHour - a.perHour);
  const top = ranked[0];
  const last = ranked[ranked.length - 1];
  const empty = rows.filter((r) => !ranked.includes(r));

  $("bars").replaceChildren(
    ...ranked.map((r) => el("li", { class: ranked.length > 1 && r === last ? "low" : undefined },
      el("div", { class: "line" }, el("b", { text: r.name }), el("span", { text: yen(r.perHour) })),
      el("div", { class: "track", "aria-hidden": "true" }, el("div", { class: "fill", style: `width:${Math.max(2, (r.perHour / top.perHour) * 100)}%` })),
      el("p", { text: `売上 ${yen(r.sales)}／人件費を引いた残り ${r.left < 0 ? "−" : ""}${yen(Math.abs(r.left))}` }))),
    ...empty.map((r) => el("li", {}, el("div", { class: "line" }, el("b", { text: r.name }), el("span", { text: "—" })), el("p", { text: "箱数・値段・作業時間がそろうと計算します" }))));

  $("ship-copy").disabled = !ranked.length;
  $("ship-text").textContent = ranked.length ? [
    "【先週の出荷】",
    `売上の合計 ${yen(sum(ranked, (r) => r.sales))}、作業時間の合計 ${count(sum(ranked, (r) => r.hours))}時間。`,
    `1時間あたりの売上は、${top.name}が${yen(top.perHour)}で一番高い結果でした。`,
    ranked.length > 1 && `一番低いのは${last.name}の${yen(last.perHour)}です。人件費（1時間${yen(WAGE)}で計算）を引いた残りは${last.left < 0 ? "−" : ""}${yen(Math.abs(last.left))}でした。`,
  ].filter(Boolean).join("\n") : "出荷の数と作業時間を入れると、ここに文章ができます。";
  showMessage($("ship-msg"), "");
}

/* ---------- 開始 ---------- */

setupToday();
setupSpray();
Kit.setupManual($("manual"), manual);
setupShip();
Kit.setupEffect($("effect"), { works, wage: WAGE });
Kit.setupTabs([["today", "今日"], ["spray", "農薬"], ["manual", "手順書"], ["ship", "出荷"], ["effect", "減る時間"]]);
