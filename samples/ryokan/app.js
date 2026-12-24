// 帳場ノート（旅館向けの制作サンプル）
// 表示する文章と数字はすべて架空の例。外部との通信も、端末への保存もしない。
"use strict";

const ROOMS_TOTAL = 8;
const CHECKIN_LIMIT = "18:00";

/* ---------- 見本のデータ ---------- */

const bookings = [
  {
    room: "藤", name: "田中様", adults: 2, kids: 0, arrive: "15:30", via: "自社サイト",
    dinner: true, breakfast: true, shuttle: false,
    kitchen: ["結婚記念日。食後に小さなお菓子を添える"], roomNotes: ["お祝いのカードを机に置く"], must: [],
  },
  {
    room: "桐", name: "ミラー様（アメリカ）", adults: 2, kids: 0, arrive: "17:00", via: "予約サイトB",
    dinner: true, breakfast: true, shuttle: true,
    kitchen: [], roomNotes: ["英語の館内案内を置く"], must: ["えび・かにアレルギー（1名）"],
  },
  {
    room: "萩", name: "佐藤様", adults: 2, kids: 2, arrive: "16:00", via: "予約サイトA",
    dinner: true, breakfast: true, shuttle: false,
    kitchen: ["子ども用の夕食 2名"], roomNotes: ["子ども用の浴衣 2着（小学生）"], must: [],
  },
  {
    room: "楓", name: "陳様（台湾）", adults: 2, kids: 0, arrive: "18:30", via: "予約サイトB",
    dinner: false, breakfast: true, shuttle: false,
    kitchen: ["夕食なし・朝食のみ"], roomNotes: ["中国語の館内案内を置く"], must: [],
  },
  {
    room: "椿", name: "山本様", adults: 2, kids: 0, arrive: "15:00", via: "電話",
    dinner: true, breakfast: true, shuttle: false,
    kitchen: ["ひざが悪いため椅子の席"], roomNotes: ["座椅子を高いものに替える"], must: [],
  },
  {
    room: "竹", name: "李様（韓国）", adults: 2, kids: 0, arrive: "17:00", via: "予約サイトB",
    dinner: true, breakfast: true, shuttle: true,
    kitchen: [], roomNotes: ["韓国語の館内案内を置く"], must: ["生ものは不可（2名）"],
  },
];

const HOUSE_RULES = {
  checkin: "チェックインは15:00〜18:00。それより遅い到着は、宿に確認してから返事をする",
  shuttle: "駅からの無料送迎は15:00〜18:00。前日までに予約",
  allergy: "アレルギーは3日前までに連絡があれば、献立を替える",
  tattoo: "タトゥーのある方は、大浴場は不可。貸切風呂（45分・無料・当日予約）は利用できる",
};

const reviews = [
  {
    id: "r1", title: "母の還暦祝いで", meta: "★★★★★ 日本語", lang: "ja",
    body: "母の還暦祝いで泊まりました。露天風呂から見た雪景色がきれいで、朝食の焼き魚もとてもおいしかったです。スタッフの方に写真を撮っていただき、よい記念になりました。",
    drafts: {
      polite: "このたびは、お母様の還暦という大切なお祝いに当館をお選びいただき、誠にありがとうございました。\n\n露天風呂からの雪景色と、朝食の焼き魚をお楽しみいただけたとのこと、何よりうれしく存じます。お写真のお手伝いをした者にも、お言葉を申し伝えます。\n\n春には、庭の木々が芽吹いた景色もご覧いただけます。またご家族おそろいでお越しくださる日を、心よりお待ちしております。",
      short: "お母様の還暦のお祝いに当館をお選びいただき、ありがとうございました。雪景色の露天風呂と朝食をお楽しみいただけて、うれしく存じます。またご家族でお越しくださる日をお待ちしております。",
    },
    checks: ["最後の段落の「春の庭」は、季節に合う話に替えてください", "割引や特典の約束は書いていません"],
  },
  {
    id: "r2", title: "部屋が寒かった", meta: "★★☆☆☆ 日本語", lang: "ja",
    body: "料理はおいしかったのですが、部屋が寒くて残念でした。フロントに伝えてから毛布が届くまで30分ほどかかり、その間ずっと震えていました。",
    drafts: {
      polite: "このたびはご宿泊いただき、ありがとうございました。せっかくのご滞在でお寒い思いをおかけし、さらに毛布をお届けするまで長くお待たせしましたこと、心よりお詫び申し上げます。\n\nご指摘を受け、［暖房の点検結果と、行った対応を記入］いたしました。また、冬の間は［毛布の置き場所など、決めたことを記入］ことといたしました。\n\nお料理についてのお言葉は、調理場の励みになります。いただいたご意見を、必ず次の冬に生かしてまいります。",
      short: "お寒い思いをおかけし、毛布のお届けも遅れましたこと、心よりお詫び申し上げます。ご指摘を受け、［行った対応を記入］いたしました。お料理へのお言葉も、ありがとうございます。",
    },
    checks: ["［　］は宿の方しか知らないことです。事実を書き入れてください", "まだ対応していないことを「しました」と書かないでください"],
  },
  {
    id: "r3", title: "お風呂は最高、案内が日本語だけ", meta: "★★★★☆ 英語", lang: "en",
    body: "The onsen was wonderful and the staff were very kind. The only problem was that the bath signs were only in Japanese, so we were not sure which bath to use at night.",
    ja: "温泉はすばらしく、スタッフもとても親切でした。困ったのは、お風呂の案内が日本語だけだったことです。夜にどちらのお風呂を使えばよいのか、分かりませんでした。",
    drafts: {
      polite: "Thank you very much for staying with us and for your kind words about our onsen and staff.\n\nWe are sorry that the bath signs were difficult to understand. Your comment is very helpful. We will [write what you decided to do about the signs].\n\nWe would be delighted to welcome you back in another season.",
      short: "Thank you for your kind review. We are sorry the bath signs were hard to understand. We will [write what you decided to do about the signs]. We hope to welcome you again.",
    },
    draftJa: "ご宿泊と、温泉やスタッフへのお言葉にお礼を伝えています。案内が分かりにくかったことをお詫びし、今後の対応を［　］に書く形です。",
    checks: ["かっこの中に、案内をどう直すかを英語で書き入れてください", "まだ決めていないことは書かないでください"],
  },
];

const inquiries = [
  {
    id: "q1", title: "駅からの送迎と、貝のアレルギー", meta: "英語／2月6日ご宿泊", lang: "en", ready: true,
    body: "Hello, we will arrive at the station at 4:40 pm on February 6. Is there a shuttle to the inn? Also, my wife is allergic to shellfish. Is that a problem for dinner?",
    ja: "2月6日の16:40に駅へ着きます。宿までの送迎はありますか。また、妻に貝・甲殻類のアレルギーがあります。夕食は大丈夫でしょうか。",
    rules: ["shuttle", "allergy"],
    drafts: {
      polite: "Thank you for your message.\n\nYes, we offer a free shuttle from the station between 3:00 pm and 6:00 pm. We can pick you up at 4:40 pm on February 6. Please reply to this message to confirm your booking for the shuttle.\n\nThank you also for telling us about your wife's allergy. We can change the dinner menu. Could you tell us whether she avoids shrimp, crab, clams, or all of them, and whether soup stock made from them is also a problem?\n\nWe look forward to welcoming you.",
      short: "Thank you for your message. We offer a free shuttle, and we can pick you up at the station at 4:40 pm on February 6. Please reply to confirm. We can also change the dinner menu. Which does your wife avoid: shrimp, crab, clams, or all of them, including soup stock?",
    },
    draftJa: "無料の送迎があり、2月6日の16:40に迎えに行けることを伝え、確定の返信をお願いしています。夕食は献立を替えられると答えたうえで、えび・かに・貝のどれが食べられないか、だしも不可かを聞き返しています。",
    checks: ["2月6日の16:40に、車と運転する人が空いていますか"],
  },
  {
    id: "q2", title: "今夜、18:30ごろの到着になる", meta: "中国語（繁体字）／今夜ご宿泊", lang: "zh-Hant", ready: false,
    body: "您好，我們今天入住，預計晚上六點半左右才會到，請問可以嗎？",
    ja: "本日宿泊します。到着が18:30ごろになりそうですが、大丈夫でしょうか。",
    rules: ["checkin"],
    drafts: {
      polite: "您好，感謝您的來信。\n\n本館的入住時間為下午三點至六點。關於您預計六點半左右抵達一事，［可以／無法］為您辦理入住。\n\n若抵達時間有變動，請隨時與我們聯絡。路上請小心，期待您的光臨。",
      short: "您好，感謝您的來信。關於您預計六點半左右抵達一事，［可以／無法］為您辦理入住。若時間有變動，請與我們聯絡。",
    },
    draftJa: "チェックインは15:00〜18:00とお伝えしたうえで、18:30の到着を［お受けできる／できない］のどちらかを選ぶ形です。時間が変わるときの連絡もお願いしています。",
    checks: ["18:30の到着を受けるかどうか、宿の判断が必要です", "［可以／無法］のうち、受けるなら「可以」、受けないなら「無法」を残してください"],
  },
  {
    id: "q3", title: "タトゥーがあっても温泉に入れるか", meta: "韓国語／2月13日ご宿泊", lang: "ko", ready: true,
    body: "안녕하세요. 2월 13일에 숙박 예정입니다. 팔에 문신이 있는데 온천을 이용할 수 있을까요?",
    ja: "2月13日に宿泊予定です。腕にタトゥーがありますが、温泉を利用できますか。",
    rules: ["tattoo"],
    drafts: {
      polite: "안녕하세요. 문의해 주셔서 감사합니다.\n\n죄송하지만 문신이 있으신 분은 대욕장을 이용하실 수 없습니다. 대신 전세탕은 이용하실 수 있습니다. 이용 시간은 45분이고 요금은 무료이며, 당일 프런트에서 예약하실 수 있습니다.\n\n2월 13일에 뵙겠습니다. 감사합니다.",
      short: "문의해 주셔서 감사합니다. 문신이 있으신 분은 대욕장 이용은 어렵지만, 전세탕(45분, 무료, 당일 예약)은 이용하실 수 있습니다. 2월 13일에 뵙겠습니다.",
    },
    draftJa: "大浴場は利用できないことをお詫びし、代わりに貸切風呂（45分・無料・当日フロントで予約）を案内しています。",
    checks: ["2月13日に、貸切風呂の休止や点検の予定はありませんか"],
  },
];

const reportFields = [
  { key: "rooms", label: "泊まった部屋の数", unit: "室", value: 5 },
  { key: "guests", label: "泊まった人数", unit: "名", value: 11 },
  { key: "direct", label: "宿泊売上：自社サイト・電話", unit: "円", value: 88000 },
  { key: "siteA", label: "宿泊売上：予約サイトA", unit: "円", value: 66000 },
  { key: "siteB", label: "宿泊売上：予約サイトB", unit: "円", value: 71500 },
  { key: "shop", label: "飲み物・売店", unit: "円", value: 18400 },
  { key: "feeA", label: "予約サイトAの手数料（例）", unit: "%", value: 12 },
  { key: "feeB", label: "予約サイトBの手数料（例）", unit: "%", value: 15 },
];

const works = [
  { label: "口コミへの返信", count: 20, before: 15, after: 5 },
  { label: "外国語の問い合わせ", count: 30, before: 12, after: 4 },
  { label: "申し送りの表づくり", count: 30, before: 25, after: 8 },
  { label: "日報と売上の集計", count: 30, before: 20, after: 5 },
];

/* ---------- 共通 ---------- */

const $ = (id) => document.getElementById(id);

// 文字はすべて textContent で入れる（innerHTML は使わない）
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "text") node.textContent = value;
    else if (key === "onclick") node.addEventListener("click", value);
    else if (value !== undefined && value !== false) node.setAttribute(key, value);
  }
  node.append(...children.filter(Boolean));
  return node;
}

const yen = (n) => `${Math.round(n).toLocaleString("ja-JP")}円`;
const people = (b) => b.adults + b.kids;
const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

function readNumber(input) {
  const n = Number(input.value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function showMessage(node, text, ng = false) {
  node.textContent = text;
  node.classList.toggle("ng", ng);
}

// 文章の長さに合わせて欄を伸ばす。field-sizing に対応したブラウザでは CSS だけで済む
function fitHeight(textarea) {
  if (CSS.supports("field-sizing", "content") || !textarea.scrollHeight) return;
  textarea.style.height = "auto";
  textarea.style.height = `${textarea.scrollHeight + 2}px`;
}

async function copyText(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
    showMessage(msg, "コピーしました");
  } catch {
    showMessage(msg, "コピーできませんでした。文章を長押しして選んでください", true);
  }
}

/* ---------- 画面の切り替え（URL の # で持つので「戻る」が効く） ---------- */

const TABS = ["today", "reviews", "inquiries", "report", "effect"];

function showTab() {
  const wanted = location.hash.slice(1);
  const current = TABS.includes(wanted) ? wanted : "today";
  for (const tab of TABS) {
    $(`panel-${tab}`).hidden = tab !== current;
    const link = document.querySelector(`.tabs a[href="#${tab}"]`);
    if (tab === current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.querySelectorAll("textarea").forEach(fitHeight);
  window.scrollTo(0, 0);
}

/* ---------- 今日 ---------- */

const VIEWS = {
  all: {
    label: "全体",
    rows: () => bookings,
    lines: (b) => [`${b.via}／${mealText(b)}`, b.shuttle && "駅へ迎え", ...b.kitchen.filter((t) => !t.startsWith("夕食なし")), ...b.roomNotes],
  },
  kitchen: {
    label: "厨房",
    rows: () => bookings.filter((b) => b.dinner || b.breakfast),
    lines: (b) => (b.dinner ? [mealText(b), ...b.kitchen] : b.kitchen),
  },
  room: {
    label: "客室",
    rows: () => bookings,
    lines: (b) => [`布団 ${people(b)}組`, ...b.roomNotes],
    hideMust: true,
  },
  shuttle: {
    label: "送迎",
    rows: () => bookings.filter((b) => b.shuttle),
    lines: (b) => [`${b.arrive}に駅へ迎え（${people(b)}名）`],
    hideMust: true,
  },
};
let currentView = "all";

function mealText(b) {
  if (b.dinner && b.breakfast) return "夕食・朝食";
  return b.dinner ? "夕食のみ" : "朝食のみ";
}

function renderToday() {
  const late = bookings.filter((b) => b.arrive > CHECKIN_LIMIT);
  $("alerts").replaceChildren(...late.map((b) => el("div", { class: "alert" },
    el("b", { text: "確認が必要です" }),
    el("p", { text: `${b.room}の間・${b.name}は${b.arrive}に到着予定です。受付は${CHECKIN_LIMIT}までの決まりです。` }),
    el("a", { class: "btn", href: "#inquiries", text: "返信の下書きを見る", onclick: () => inquiryDesk.select("q2") }),
  )));

  const counts = [
    ["お客様", sum(bookings, people), "名"],
    ["夕食", sum(bookings.filter((b) => b.dinner), people), "名"],
    ["朝食", sum(bookings.filter((b) => b.breakfast), people), "名"],
    ["送迎", sum(bookings.filter((b) => b.shuttle), people), "名"],
  ];
  $("counts").replaceChildren(...counts.map(([label, n, unit]) =>
    el("div", {}, el("dt", { text: label }), el("dd", {}, String(n), el("small", { text: unit })))));

  $("view-seg").replaceChildren(...Object.entries(VIEWS).map(([key, view]) => el("button", {
    type: "button", text: view.label, "aria-pressed": String(key === currentView), "data-view": key,
    onclick: () => {
      currentView = key;
      renderToday();
      document.querySelector(`[data-view="${key}"]`).focus();
    },
  })));

  const view = VIEWS[currentView];
  $("guest-list").replaceChildren(...view.rows()
    .slice()
    .sort((a, b) => a.arrive.localeCompare(b.arrive))
    .map((b) => el("li", {},
      el("span", { class: "fuda", text: b.room }),
      el("p", { class: "who" }, b.name, el("span", {
        text: `${people(b)}名${b.kids ? `（子ども${b.kids}名）` : ""}・${b.arrive}着`,
      })),
      el("ul", {},
        ...(view.hideMust ? [] : b.must).map((text) => el("li", { class: "must", text })),
        ...view.lines(b).filter(Boolean).map((text) => el("li", { text }))),
    )));
}

/* ---------- 口コミ・問い合わせ（同じ作りの返信机） ---------- */

// 宿の方が埋めるところ。全角・半角どちらの角かっこも見る
const BLANK = /［[^］]*］|\[[^\]]*\]/;

function createDesk({ items, picker, detail, bodyTitle }) {
  let selected = items[0].id;
  let tone = "polite";
  const edited = new Map(); // 直した文章は、別の件や長さに切り替えても残す

  const isReady = (item) => (item.ready === undefined ? !BLANK.test(item.drafts.polite) : item.ready);

  function render() {
    picker.replaceChildren(...items.map((item) => el("button", {
      type: "button", "aria-pressed": String(item.id === selected), "data-item": item.id,
      onclick: () => {
        select(item.id);
        picker.querySelector(`[data-item="${item.id}"]`).focus();
      },
    },
      el("b", { text: item.title }),
      el("span", { text: item.meta }),
      el("span", { class: `state ${isReady(item) ? "ready" : "wait"}`, text: isReady(item) ? "読んで送る" : "書き入れが必要" }),
    )));

    const item = items.find((entry) => entry.id === selected);
    const key = `${item.id}:${tone}`;
    const msg = el("p", { class: "msg", role: "status" });
    const textarea = el("textarea", { lang: item.lang, "aria-label": "返信の下書き" });
    textarea.value = edited.get(key) ?? item.drafts[tone];
    textarea.addEventListener("input", () => {
      edited.set(key, textarea.value);
      showMessage(msg, "");
      fitHeight(textarea);
    });

    const toneSeg = el("div", { class: "seg", role: "group", "aria-label": "返信の長さ" },
      ...[["polite", "ていねい"], ["short", "短め"]].map(([value, label]) => el("button", {
        type: "button", text: label, "aria-pressed": String(tone === value), "data-tone": value,
        onclick: () => {
          tone = value;
          render();
          detail.querySelector(`[data-tone="${value}"]`).focus();
        },
      })));

    // 使わない欄（訳や宿の決まりが無い件）は undefined になるので除く
    detail.replaceChildren(...[
      el("div", { class: "box" },
        el("h3", { text: bodyTitle }),
        el("blockquote", { lang: item.lang, text: item.body }),
        item.ja && el("p", { class: "ja" }, el("b", { text: "日本語訳" }), item.ja)),
      item.rules && el("div", { class: "box" },
        el("h3", { text: "返信に使った宿の決まり" }),
        el("ul", { class: "rules" }, ...item.rules.map((rule) => el("li", { text: HOUSE_RULES[rule] })))),
      el("div", { class: "box" },
        el("div", { class: "draft-head" }, el("h3", { text: "返信の下書き" }), toneSeg),
        textarea,
        item.draftJa && el("p", { class: "ja" }, el("b", { text: "下書きの意味" }), item.draftJa),
        el("div", { class: "checks" },
          el("b", { text: "送る前に確かめること" }),
          el("ul", {}, ...item.checks.map((text) => el("li", { text })))),
        el("div", { class: "actions" },
          el("button", {
            class: "btn btn-main", type: "button", text: "返信文をコピー",
            onclick: () => {
              const blank = textarea.value.match(BLANK);
              if (blank) {
                showMessage(msg, "かっこの中がまだ残っています。書き入れるとコピーできます", true);
                textarea.focus();
                textarea.setSelectionRange(blank.index, blank.index + blank[0].length);
                return;
              }
              copyText(textarea.value, msg);
            },
          }),
          msg)),
    ].filter(Boolean));
    fitHeight(textarea);
  }

  function select(id) {
    selected = id;
    render();
  }

  render();
  return { select };
}

/* ---------- 日報 ---------- */

function setupReport() {
  $("report-fields").append(...reportFields.map((f) => el("div", { class: "field" },
    el("label", { for: `rp-${f.key}`, text: f.label }),
    el("div", { class: "with-unit" },
      el("input", { type: "number", id: `rp-${f.key}`, inputmode: "numeric", min: "0", value: String(f.value) }),
      el("span", { text: f.unit })))));
  $("report-fields").addEventListener("input", renderReport);
  $("report-copy").addEventListener("click", () => copyText($("report-text").textContent, $("report-msg")));
  renderReport();
}

function renderReport() {
  const v = Object.fromEntries(reportFields.map((f) => [f.key, readNumber($(`rp-${f.key}`))]));
  const lodging = v.direct + v.siteA + v.siteB;
  const total = lodging + v.shop;
  const fee = (v.siteA * v.feeA + v.siteB * v.feeB) / 100;
  const tooMany = v.rooms > ROOMS_TOTAL;
  const occupancy = tooMany ? "—" : `${Math.round((v.rooms / ROOMS_TOTAL) * 100)}%`;
  const perGuest = v.guests ? yen(lodging / v.guests) : "—";
  const directShare = lodging ? `${Math.round((v.direct / lodging) * 100)}%` : "—";

  $("report-results").replaceChildren(...[
    ["売上の合計", yen(total)],
    [`客室の稼働率（全${ROOMS_TOTAL}室）`, occupancy],
    ["お一人あたりの宿泊売上", perGuest],
    ["自社サイト・電話の割合", directShare],
    ["予約サイトへ払う手数料", yen(fee)],
  ].map(([label, value]) => el("div", {}, el("dt", { text: label }), el("dd", { text: value }))));

  $("report-error").textContent = tooMany ? `部屋の数が、全${ROOMS_TOTAL}室を超えています` : "";
  $("report-text").textContent = [
    "【1月19日の日報】",
    `売上 ${yen(total)}（宿泊 ${yen(lodging)}・飲み物と売店 ${yen(v.shop)}）`,
    `${v.rooms}室・${v.guests}名／稼働率 ${occupancy}／お一人 ${perGuest}`,
    `予約サイトの手数料 ${yen(fee)}（自社サイト・電話の割合 ${directShare}）`,
  ].join("\n");
  showMessage($("report-msg"), "");
}

/* ---------- 減る時間 ---------- */

function setupEffect() {
  $("works").append(...works.map((work, i) => el("div", { class: "work" },
    el("h3", { text: work.label }),
    el("div", { class: "trio" },
      ...[["count", "月の回数", "回"], ["before", "今の時間", "分"], ["after", "導入後", "分"]].map(([key, label, unit]) =>
        el("div", {},
          el("label", { for: `wk-${i}-${key}`, text: label }),
          el("div", { class: "with-unit" },
            el("input", { type: "number", id: `wk-${i}-${key}`, inputmode: "numeric", min: "0", value: String(work[key]) }),
            el("span", { text: unit }))))))));
  $("panel-effect").addEventListener("input", renderEffect);
  renderEffect();
}

function renderEffect() {
  const minutes = sum(works.map((_, i) => i), (i) => {
    const [count, before, after] = ["count", "before", "after"].map((key) => readNumber($(`wk-${i}-${key}`)));
    return count * Math.max(0, before - after);
  });
  const hours = minutes / 60;
  $("effect-hours").textContent = `約${hours.toFixed(1)}時間`;
  $("effect-yen").textContent = `時給${yen(readNumber($("wage")))}で計算すると、約${yen(Math.round((hours * readNumber($("wage"))) / 100) * 100)}分です。`;
}

/* ---------- 開始 ---------- */

createDesk({ items: reviews, picker: $("review-picker"), detail: $("review-detail"), bodyTitle: "いただいた口コミ" });
const inquiryDesk = createDesk({ items: inquiries, picker: $("inquiry-picker"), detail: $("inquiry-detail"), bodyTitle: "届いた問い合わせ" });
renderToday();
setupReport();
setupEffect();
$("print").addEventListener("click", () => window.print());
window.addEventListener("hashchange", showTab);
showTab();
