// 工場ノート（小さな塗装工場向けの制作サンプル）
// 会社名・薬品・SDS の中身・数字はすべて架空の例。外部との通信も、端末への保存もしない。
"use strict";

const { $, el, sum, count, toDay, dateText, readNumber, showMessage, copyText } = Kit;

const TODAY = "2027-01-20";
const SDS_LIMIT_YEARS = 5;
const DEFECT_LIMIT = 5; // 不良率の目安（%）
const LAST_WEEK_RATE = 3.1;

/* ---------- 見本のデータ ---------- */

// mark は缶に貼る危険表示のひし形に入れる1文字
const chemicals = [
  {
    name: "上塗り塗料 クリーム", mark: "炎", use: "塗装ブース1・2", sds: "2024-06-10", ra: "2024-07-02",
    hazards: "引火しやすい／目や皮膚への刺激", gear: "耐溶剤手袋・保護めがね・防毒マスク",
  },
  {
    name: "硬化剤H", mark: "健", use: "塗料に混ぜる", sds: "2026-10-05", ra: "2024-07-02",
    hazards: "引火しやすい／吸い込むとアレルギーのおそれ", gear: "耐溶剤手袋・保護めがね・防毒マスク",
    diff: [
      ["第3項 成分", "成分B 20〜30%", "成分B 30〜40%"],
      ["第8項 保護具", "保護手袋", "ブチルゴム製の保護手袋"],
    ],
  },
  {
    name: "洗浄用シンナー", mark: "炎", use: "ガンの洗浄", sds: "2021-03-15", ra: "2023-04-20",
    hazards: "引火しやすい／健康への影響", gear: "耐溶剤手袋・保護めがね・防毒マスク",
    mail: "［仕入先の担当者名］様\n\nいつもお世話になっております。つばくろ塗装工業の［お名前］です。\n\n弊社で使っている「洗浄用シンナー」のSDSが、2021年3月15日発行のものになっています。\nその後に改訂されていましたら、最新版をお送りいただけますでしょうか。\n改訂がない場合も、その旨をお知らせいただけますと助かります。\n\nよろしくお願いいたします。",
  },
  {
    name: "脱脂剤（アルカリ性）", mark: "腐", use: "前処理の槽", sds: "2025-02-01", ra: "2025-02-20",
    hazards: "皮膚や目を傷める", gear: "耐薬品手袋・保護めがね・前掛け",
  },
  {
    name: "さび止め下塗り", mark: "炎", use: "塗装ブース1", sds: "2023-09-01", ra: "2023-09-15",
    hazards: "引火しやすい／水の生き物に有害", gear: "耐溶剤手袋・保護めがね・防毒マスク",
  },
];

const newSds = {
  name: "剥離剤R",
  date: "2026-12-01",
  sections: [
    ["1", "化学品及び会社情報", "製品名：剥離剤R　発行日：2026年12月1日　推奨用途：塗膜の剥離"],
    ["2", "危険有害性の要約", "皮膚腐食性／刺激性 区分1　眼に対する重篤な損傷性 区分1　注意喚起語：危険"],
    ["3", "組成及び成分情報", "ベンジルアルコール 40〜50%　ぎ酸 5〜10%　その他（非開示）"],
    ["4", "応急措置", "皮膚に付いた場合：直ちに多量の水で洗い流し、医師の診察を受ける。"],
    ["7", "取扱い及び保管上の注意", "容器を密閉し、換気のよい冷暗所に保管する。アルカリ性の製品と離して置く。"],
    ["8", "ばく露防止及び保護措置", "保護めがね、保護面、適切な材質の保護手袋、前掛けを着用する。局所排気装置を使用する。"],
  ],
  readings: [
    { label: "危険・有害なところ", value: "皮膚や目を傷める（どちらも区分1）", from: "2" },
    { label: "成分", value: "ベンジルアルコール 40〜50%、ぎ酸 5〜10%", from: "3" },
    { label: "皮膚に付いたとき", value: "すぐに大量の水で洗い、医師に見せる", from: "4" },
    { label: "置き場所", value: "換気のよい冷暗所。脱脂剤（アルカリ性）とは離す", from: "7" },
    { label: "身に着けるもの", value: "保護めがね・保護面・手袋・前掛け", from: "8" },
    { label: "手袋の材質", ask: "SDSには「適切な材質」としか書かれていません。仕入先に聞いて書き入れてください", from: "8" },
  ],
};

const products = [
  { name: "ブラケット", checked: 420, defects: [6, 4, 1] },
  { name: "カバー", checked: 260, defects: [3, 12, 2] },
  { name: "フレーム", checked: 90, defects: [1, 1, 0] },
];
const DEFECTS = ["ブツ", "たれ", "色むら"];

const manual = {
  owner: "つばくろ塗装工業　作業手順書",
  langs: [["ja", "日本語", "ja"], ["easy", "やさしい日本語", "ja"], ["vi", "ベトナム語", "vi"]],
  source: {
    title: "録音した話（塗装歴32年の方）",
    text: "まず主剤の缶をよう振ってな、底の重たいやつが浮いてくるまで。そこを手ぇ抜くと色がおかしなる。硬化剤は、はかりで量って入れる。目分量はあかん、固まらんようになる。混ぜたらちょっと置いて、それから使う。夏は早う固まるから、いっぺんにようけ作らんこと。",
  },
  questions: [
    { id: "base", label: "硬化剤1に対する、主剤の割合", unit: "対 1", hint: "話には割合が出てきません。塗料の説明書とも見比べてください" },
    { id: "rest", label: "混ぜてから置く時間", unit: "分", hint: "話では「ちょっと置いて」" },
    { id: "life", label: "使い切るまでの時間（夏）", unit: "時間", hint: "話では「早う固まる」" },
  ],
  title: {
    ja: "塗料と硬化剤を混ぜる",
    easy: "《塗料|とりょう》と《硬化剤|こうかざい》を まぜる",
    vi: "Pha sơn với chất đóng rắn",
  },
  steps: [
    {
      text: {
        ja: "換気扇を回す。手袋・保護めがね・防毒マスクを着ける。",
        easy: "《換気扇|かんきせん》を まわす。《手袋|てぶくろ》、めがね、《防毒|ぼうどく》マスクを つける。",
        vi: "Bật quạt thông gió. Đeo găng tay, kính bảo hộ và mặt nạ phòng độc.",
      },
      why: {
        ja: "溶剤の蒸気を吸わないため。液が手や目に付かないようにするため。",
        easy: "《体|からだ》に わるい《空気|くうき》を すわないため。《手|て》と《目|め》を まもるため。",
        vi: "Để không hít phải hơi dung môi và để bảo vệ tay, mắt.",
      },
      from: "話には無し。硬化剤HのSDS 第8項から足した手順",
    },
    {
      text: {
        ja: "主剤の缶を、底にたまったものが浮いてくるまで振る。",
        easy: "《主剤|しゅざい》の《缶|かん》を ふる。《下|した》に ある おもい ものが、《上|うえ》に くるまで ふる。",
        vi: "Lắc lon sơn chính cho đến khi phần lắng dưới đáy nổi lên.",
      },
      why: {
        ja: "足りないと、色がおかしくなる。",
        easy: "たりないと、《色|いろ》が かわります。",
        vi: "Nếu lắc chưa đủ, màu sơn sẽ bị sai.",
      },
      from: "話の「底の重たいやつが浮いてくるまで」から",
    },
    {
      text: {
        ja: "はかりで量り、主剤{base}に対して硬化剤1の割合で入れる。",
        easy: "はかりで はかる。《主剤|しゅざい》 {base} 、《硬化剤|こうかざい》 1 で いれる。",
        vi: "Dùng cân để đong. Pha theo tỷ lệ sơn chính {base} : chất đóng rắn 1.",
      },
      why: {
        ja: "目分量はしない。固まらなくなる。",
        easy: "かならず はかりを つかう。はからないと、かたまりません。",
        vi: "Không ước lượng bằng mắt. Nếu sai tỷ lệ, sơn sẽ không cứng lại.",
      },
      from: "話の「目分量はあかん」から",
    },
    {
      text: {
        ja: "よく混ぜて、{rest}分置いてから使う。",
        easy: "よく まぜる。 {rest} 分 まつ。それから つかう。",
        vi: "Khuấy đều, để yên {rest} phút rồi mới dùng.",
      },
      from: "話の「ちょっと置いて」から",
    },
    {
      text: {
        ja: "一度に作るのは、{life}時間で使い切る分だけにする。",
        easy: "いちどに たくさん つくらない。 {life} 《時間|じかん》で つかう《分|ぶん》だけ つくる。",
        vi: "Mỗi lần chỉ pha lượng sơn dùng hết trong {life} giờ.",
      },
      why: {
        ja: "夏は早く固まる。",
        easy: "《夏|なつ》は はやく かたまります。",
        vi: "Mùa hè sơn đông cứng nhanh hơn.",
      },
      from: "話の「いっぺんにようけ作らんこと」から",
    },
  ],
};

const works = [
  { label: "SDSの内容を台帳へ書き写す", count: 8, before: 25, after: 8 },
  { label: "検査の日報と集計", count: 22, before: 40, after: 10 },
  { label: "手順書づくり・直し", count: 2, before: 240, after: 70 },
  { label: "SDSの更新を仕入先に確かめる", count: 6, before: 20, after: 5 },
];

/* ---------- 薬品の台帳 ---------- */

let ledgerView = "all";

// 決まりに照らして、次にやることを1つ返す。無ければ undefined
function todoOf(chem) {
  if (!chem.ra) return { text: "リスクアセスメントがまだです。終わるまで現場に出さないでください" };
  if (chem.sds > chem.ra) return { text: `SDSが${dateText(chem.sds, true)}に新しくなりました。リスクアセスメントの見直しが必要です`, open: "SDSの変わったところを見る" };
  const years = (toDay(TODAY) - toDay(chem.sds)) / 365.25;
  if (years > SDS_LIMIT_YEARS) return { text: `SDSの発行から${Math.floor(years)}年たっています。仕入先に最新版かどうかを確かめてください`, open: "確認メールの下書きを見る" };
  return undefined;
}

function diffTable(rows) {
  return el("div", {},
    el("table", { class: "diff" },
      el("thead", {}, el("tr", {}, ["項目", "前のSDS", "新しいSDS"].map((text) => el("th", { scope: "col", text })))),
      el("tbody", {}, rows.map(([item, before, after]) => el("tr", {},
        el("th", { scope: "row", text: item }), el("td", { text: before }), el("td", { text: after }))))),
    el("p", { class: "note", text: "AIは違いを並べるところまでです。手袋の買い替えや作業の見直しが要るかは、化学物質管理者が決めます。" }));
}

function renderLedger() {
  const todo = chemicals.filter(todoOf);
  Kit.counts($("counts"), [["登録", chemicals.length, "件"], ["手当てが必要", todo.length, "件"], ["問題なし", chemicals.length - todo.length, "件"]]);
  $("ledger").replaceChildren(...(ledgerView === "todo" ? todo : chemicals).map((chem) => {
    const next = todoOf(chem);
    const mail = chem.mail && Kit.draftBox({ value: chem.mail, label: "確認メールの下書き", button: "メールの文章をコピー" });
    return el("li", {},
      el("span", { class: "mark hishi", "aria-hidden": "true" }, el("span", { text: chem.mark })),
      el("p", { class: "who" }, chem.name, el("span", { text: chem.use })),
      el("ul", {},
        next && el("li", { class: "must", text: next.text }),
        el("li", { text: chem.hazards }),
        el("li", { text: `身に着けるもの：${chem.gear}` }),
        el("li", { text: `SDS ${dateText(chem.sds, true)}／リスクアセスメント ${chem.ra ? dateText(chem.ra, true) : "まだ"}` })),
      next?.open && el("details", {},
        el("summary", { text: next.open }),
        mail ? el("div", {}, mail.textarea, mail.actions) : diffTable(chem.diff)));
  }));
}

function setupLedger() {
  $("ledger-seg").replaceChildren(Kit.segment({
    label: "台帳の絞り込み",
    options: [["all", "すべて"], ["todo", "手当てが必要なものだけ"]],
    value: ledgerView,
    onChange: (key) => { ledgerView = key; renderLedger(); },
  }));
  // 閉じている間は高さを測れないので、開いたときに欄を伸ばす
  $("ledger").addEventListener("toggle", (event) => event.target.querySelectorAll("textarea").forEach(Kit.fitHeight), true);
  renderLedger();
}

/* ---------- SDS の読み取り ---------- */

function setupSds() {
  $("paper").replaceChildren(
    el("h3", { text: "安全データシート（抜粋）" }),
    ...newSds.sections.map(([no, title, body]) => el("section", { "data-section": no },
      el("h4", { text: `${no}. ${title}` }), el("p", { text: body }))));

  const point = (no) => {
    $("paper").querySelectorAll("section").forEach((s) => s.classList.toggle("hit", s.dataset.section === no));
  };
  $("reading").replaceChildren(...newSds.readings.map((r, i) => el("li", {},
    el("p", { class: "what", text: r.label }),
    r.value ? el("p", { class: "value", text: r.value }) : el("label", { class: "note", for: `read-${i}`, text: r.ask }),
    !r.value && el("input", { type: "text", id: `read-${i}`, onfocus: () => point(r.from) }),
    el("button", {
      class: "where", type: "button", text: `原本の第${r.from}項を見る`,
      // 広い画面では左の原本に色を付け、スマホではその場に原文を出す（行き来しなくて済む）
      onclick: (event) => {
        point(r.from);
        const quote = event.target.nextElementSibling;
        quote.hidden = !quote.hidden;
      },
    }),
    el("p", { class: "quote", hidden: true, text: newSds.sections.find(([no]) => no === r.from)[2] }),
    r.value && el("label", { class: "tick" }, el("input", { type: "checkbox", id: `read-${i}` }), "原本と同じだった"))));

  $("register").addEventListener("click", () => {
    const inputs = newSds.readings.map((_, i) => $(`read-${i}`));
    const missing = inputs.find((input) => (input.type === "checkbox" ? !input.checked : !input.value.trim()));
    if (missing) {
      const rest = inputs.filter((input) => (input.type === "checkbox" ? !input.checked : !input.value.trim())).length;
      showMessage($("register-msg"), `あと${rest}つ、確かめるところがあります`, true);
      missing.focus();
      return;
    }
    const gloves = inputs.find((input) => input.type === "text").value.trim();
    chemicals.unshift({
      name: newSds.name, mark: "腐", use: "塗膜をはがす", sds: newSds.date, ra: "",
      hazards: "皮膚や目を傷める", gear: `保護めがね・保護面・手袋（${gloves}）・前掛け`,
    });
    renderLedger();
    inputs.forEach((input) => { input.disabled = true; });
    $("register").disabled = true;
    $("register").hidden = true;
    $("register-msg").replaceChildren("台帳に載せました。", el("a", { href: "#ledger", text: "台帳を見る" }));
    $("register-msg").classList.remove("ng");
  });
}

/* ---------- 検査の日報 ---------- */

function setupReport() {
  $("report-fields").append(...products.map((p, i) => el("div", { class: "work" },
    el("h3", { text: p.name }),
    el("div", { class: "quad" },
      Kit.numberField({ id: `rp-${i}-checked`, label: "検査した数", unit: "個", value: p.checked }),
      DEFECTS.map((name, d) => Kit.numberField({ id: `rp-${i}-${d}`, label: name, unit: "個", value: p.defects[d] }))))));
  $("report-fields").addEventListener("input", renderReport);
  $("cause").addEventListener("input", renderReport);
  $("report-copy").addEventListener("click", () => {
    if ($("report-text").textContent.includes("［")) {
      showMessage($("report-msg"), "原因と手当てを書き入れるとコピーできます", true);
      $("cause").focus();
      return;
    }
    copyText($("report-text").textContent, $("report-msg"));
  });
  renderReport();
}

const rate = (bad, checked) => (checked ? (bad / checked) * 100 : 0);
const percent = (n) => `${n.toFixed(1)}%`;

function renderReport() {
  const rows = products.map((p, i) => {
    const defects = DEFECTS.map((_, d) => readNumber($(`rp-${i}-${d}`)));
    const checked = readNumber($(`rp-${i}-checked`));
    const bad = sum(defects, (n) => n);
    const top = Math.max(...defects);
    return {
      name: p.name, checked, bad, defects, rate: rate(bad, checked), impossible: bad > checked,
      most: top ? DEFECTS.filter((_, d) => defects[d] === top).join("・") : "なし",
    };
  });
  const checked = sum(rows, (r) => r.checked);
  const bad = sum(rows, (r) => r.bad);
  const wrong = rows.filter((r) => r.impossible);
  const over = rows.filter((r) => !r.impossible && r.rate > DEFECT_LIMIT);
  const total = rate(bad, checked);
  const gap = total - LAST_WEEK_RATE;

  Kit.results($("report-results"), [
    ["全体の不良率", checked ? percent(total) : "—"],
    ["先週の平均との差", checked ? `${gap >= 0 ? "+" : "−"}${Math.abs(gap).toFixed(1)}ポイント` : "—"],
    ...rows.map((r) => [`${r.name}（多いのは：${r.most}）`, r.impossible ? "数が合いません" : r.checked ? percent(r.rate) : "—", r.impossible || r.rate > DEFECT_LIMIT]),
  ]);

  if (!checked && !wrong.length) {
    $("report-text").textContent = "検査した数を入れると、ここに報告文ができます。";
    $("report-copy").disabled = true;
    return;
  }
  $("report-text").textContent = wrong.length
    ? `${wrong.map((r) => r.name).join("・")}の不良の数が、検査した数を超えています。数字を見直してください。`
    : [
      "【1月19日の検査】",
      `検査 ${count(checked)}個、不良 ${count(bad)}個（${percent(total)}）。`,
      ...over.map((r) => `${r.name}が${percent(r.rate)}で、目安の${DEFECT_LIMIT}%を超えました。多いのは「${r.most}」です。`),
      over.length ? `原因と手当て：${$("cause").value.trim() || "［現場で書き入れ］"}` : `目安の${DEFECT_LIMIT}%を超えた製品はありません。`,
    ].join("\n");
  $("report-copy").disabled = wrong.length > 0;
  showMessage($("report-msg"), "");
}

/* ---------- 開始 ---------- */

setupLedger();
setupSds();
Kit.setupManual($("manual"), manual);
setupReport();
Kit.setupEffect($("effect"), { works, wage: 1500 });
Kit.setupTabs([["ledger", "薬品台帳"], ["sds", "SDS読取"], ["manual", "手順書"], ["report", "日報"], ["effect", "減る時間"]]);
