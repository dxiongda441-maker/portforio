// 触って試す見本（ryokan / factory / farm / construction）の共通部品。
// 外部との通信も、端末への保存もしない。文字はすべて textContent で入れる（innerHTML は使わない）。
"use strict";

const Kit = (() => {
  const $ = (id) => document.getElementById(id);

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key === "text") node.textContent = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else if (value !== undefined && value !== false) node.setAttribute(key, value === true ? "" : value);
    }
    node.append(...children.flat().filter((child) => child !== undefined && child !== null && child !== false));
    return node;
  }

  const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);
  const count = (n) => Math.round(n).toLocaleString("ja-JP");
  const yen = (n) => `${count(n)}円`;

  // "2027-01-20" 形式の日付を扱う。時刻と時差の影響を受けないように UTC で計算する
  const DAY = 86400000;
  const toDay = (text) => Date.parse(`${text}T00:00:00Z`) / DAY;
  const addDays = (text, days) => new Date((toDay(text) + days) * DAY).toISOString().slice(0, 10);
  function dateText(text, withYear = false) {
    const [y, m, d] = text.split("-").map(Number);
    return `${withYear ? `${y}年` : ""}${m}月${d}日`;
  }

  function readNumber(input) {
    const n = Number(input.value);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function showMessage(node, text, ng = false) {
    node.textContent = text;
    node.classList.toggle("ng", ng);
  }

  async function copyText(text, msg) {
    try {
      await navigator.clipboard.writeText(text);
      showMessage(msg, "コピーしました");
    } catch {
      showMessage(msg, "コピーできませんでした。文章を長押しして選んでください", true);
    }
  }

  // 文章の長さに合わせて欄を伸ばす。field-sizing に対応したブラウザでは CSS だけで済む
  function fitHeight(textarea) {
    if (CSS.supports("field-sizing", "content") || !textarea.scrollHeight) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight + 2}px`;
  }

  /* ---------- 画面の切り替え（URL の # で持つので「戻る」が効く） ---------- */

  function setupTabs(tabs, onShow = {}) {
    const nav = document.querySelector(".tabs");
    nav.replaceChildren(...tabs.map(([id, label]) => el("a", { href: `#${id}`, text: label })));
    const show = () => {
      const wanted = location.hash.slice(1);
      const current = tabs.some(([id]) => id === wanted) ? wanted : tabs[0][0];
      for (const [id] of tabs) {
        $(`panel-${id}`).hidden = id !== current;
        const link = nav.querySelector(`[href="#${id}"]`);
        if (id === current) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
      onShow[current]?.();
      document.querySelectorAll("textarea").forEach(fitHeight);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", show);
    show();
  }

  /* ---------- 部品 ---------- */

  // 2〜4択の切り替え
  function segment({ label, options, value, onChange }) {
    const node = el("div", { class: "seg", role: "group", "aria-label": label },
      options.map(([key, text]) => el("button", {
        type: "button", text, "data-value": key, "aria-pressed": String(key === value),
        onclick: () => {
          node.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === key)));
          onChange(key);
        },
      })));
    return node;
  }

  function numberField({ id, label, unit, value, step }) {
    return el("div", { class: "field" },
      el("label", { for: id, text: label }),
      el("div", { class: "with-unit" },
        el("input", { type: "number", id, inputmode: "decimal", min: "0", step: step ?? "1", value: String(value ?? "") }),
        el("span", { text: unit })));
  }

  function selectField({ id, label, options, value }) {
    const select = el("select", { id }, options.map(([key, text]) => el("option", { value: key, text, selected: key === value })));
    return el("div", { class: "field" }, el("label", { for: id, text: label }), select);
  }

  function results(dl, rows) {
    dl.replaceChildren(...rows.map(([label, value, ng]) =>
      el("div", {}, el("dt", { text: label }), el("dd", { class: ng ? "ng" : undefined, text: value }))));
  }

  function counts(dl, items) {
    dl.replaceChildren(...items.map(([label, n, unit]) =>
      el("div", {}, el("dt", { text: label }), el("dd", {}, String(n), el("small", { text: unit })))));
  }

  // 「確認が必要です」の赤い枠。action は { text, href, onclick }
  function alertBox({ title = "確認が必要です", text, action }) {
    return el("div", { class: "alert" },
      el("b", { text: title }),
      el("p", { text }),
      action && el("a", { class: "btn", ...action }));
  }

  // 現場の人が埋めるところ。全角・半角どちらの角かっこも見る
  const BLANK = /［[^］]*］|\[[^\]]*\]/;

  // 直せる下書き。［　］が残っている間はコピーさせない
  function draftBox({ value, lang = "ja", label = "下書き", button = "文章をコピー", onInput }) {
    const msg = el("p", { class: "msg", role: "status" });
    const textarea = el("textarea", { lang, "aria-label": label });
    textarea.value = value;
    textarea.addEventListener("input", () => {
      onInput?.(textarea.value);
      showMessage(msg, "");
      fitHeight(textarea);
    });
    const actions = el("div", { class: "actions" },
      el("button", {
        class: "btn btn-main", type: "button", text: button,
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
      msg);
    return { textarea, actions };
  }

  // 渡した部分だけを紙に出す
  function printNode(title, ...nodes) {
    const sheet = el("div", { id: "print-sheet" }, el("h1", { text: title }), nodes.map((node) => node.cloneNode(true)));
    sheet.querySelectorAll("button, .no-print").forEach((n) => n.remove());
    document.body.append(sheet);
    document.body.classList.add("printing");
    window.addEventListener("afterprint", () => {
      document.body.classList.remove("printing");
      sheet.remove();
    }, { once: true });
    window.print();
  }

  /* ---------- 減る時間の見積もり ---------- */

  function setupEffect(root, { works, wage = 1300 }) {
    const hoursText = el("p", { class: "big", role: "status" });
    const yenText = el("p");
    const wageInput = numberField({ id: "wage", label: "その作業をする人の時給", unit: "円", value: wage, step: "10" });
    const columns = [["count", "月の回数", "回"], ["before", "今の時間", "分"], ["after", "導入後", "分"]];
    root.replaceChildren(
      el("div", { class: "box" }, works.map((work, i) => el("div", { class: "work" },
        el("h3", { text: work.label }),
        el("div", { class: "trio" }, columns.map(([key, label, unit]) =>
          numberField({ id: `wk-${i}-${key}`, label, unit, value: work[key] })))))),
      el("div", { class: "total" }, el("p", { text: "1か月で減る時間" }), hoursText, yenText),
      el("div", { class: "box" }, wageInput),
      el("p", { class: "fine", text: "「導入後」の時間は目安です。実際の導入では、最初の2週間に本当の時間を計って比べます。" }));

    const render = () => {
      const minutes = sum(works.map((_, i) => i), (i) => {
        const [times, before, after] = columns.map(([key]) => readNumber($(`wk-${i}-${key}`)));
        return times * Math.max(0, before - after);
      });
      const hours = minutes / 60;
      const perHour = readNumber($("wage"));
      hoursText.textContent = `約${hours.toFixed(1)}時間`;
      yenText.textContent = `時給${yen(perHour)}で計算すると、約${yen(Math.round((hours * perHour) / 100) * 100)}分です。`;
    };
    root.addEventListener("input", render);
    render();
  }

  /* ---------- 聞き取りから作る手順書 ---------- */

  // 《漢字|かな》 はふりがな、{id} は確認が要る数字
  function richText(text, answers) {
    return text.split(/(《[^》]+》|\{[a-z]+\})/).filter(Boolean).map((part) => {
      const ruby = part.match(/^《([^|]+)\|([^》]+)》$/);
      if (ruby) return el("ruby", {}, ruby[1], el("rt", { text: ruby[2] }));
      const slot = part.match(/^\{([a-z]+)\}$/);
      if (slot) return answers[slot[1]] ? el("b", { text: answers[slot[1]] }) : el("mark", { text: "［未確認］" });
      return part;
    });
  }

  function setupManual(root, manual) {
    const answers = {};
    let lang = manual.langs[0][0];
    const sheet = el("div", { class: "box manual" });
    const msg = el("p", { class: "msg", role: "status" });
    const left = () => manual.questions.filter((q) => !answers[q.id]).length;

    function renderSheet() {
      sheet.lang = manual.langs.find(([key]) => key === lang)[2];
      sheet.replaceChildren(
        el("h3", {}, richText(manual.title[lang], answers)),
        el("ol", {}, manual.steps.map((step) => el("li", {},
          el("p", { class: "do" }, richText(step.text[lang], answers)),
          step.why && el("p", { class: "why" }, richText(step.why[lang], answers)),
          step.from && el("p", { class: "from no-print", lang: "ja", text: step.from })))),
        el("p", { class: "sign", lang: "ja", text: "確かめた人：＿＿＿＿＿＿＿＿＿＿　　日付：＿＿＿年＿＿月＿＿日" }));
      showMessage(msg, left() ? `あと${left()}つ確認が終わると、紙に出せます` : "", true);
    }

    root.replaceChildren(
      el("div", { class: "cols" },
        el("div", {},
          el("div", { class: "box" },
            el("h3", { text: manual.source.title }),
            el("blockquote", { text: manual.source.text })),
          el("div", { class: "box ask" },
            el("h3", { text: "話だけでは分からなかったこと" }),
            el("p", { class: "note", text: "AIが数字を作ることはありません。本人に聞いて、ここに入れます。" }),
            el("div", { class: "fields" }, manual.questions.map((q) => {
              const field = numberField({ id: `ask-${q.id}`, label: q.label, unit: q.unit });
              field.append(el("p", { class: "note", text: q.hint }));
              field.querySelector("input").addEventListener("input", (event) => {
                answers[q.id] = readNumber(event.target) ? String(readNumber(event.target)) : "";
                renderSheet();
              });
              return field;
            })))),
        el("div", {},
          segment({ label: "手順書の言葉", options: manual.langs, value: lang, onChange: (key) => { lang = key; renderSheet(); } }),
          sheet,
          el("div", { class: "actions" },
            el("button", {
              class: "btn btn-main", type: "button", text: "手順書を紙に出す",
              onclick: () => {
                if (left()) return $(`ask-${manual.questions.find((q) => !answers[q.id]).id}`).focus();
                printNode(manual.owner, sheet);
              },
            }),
            msg))));
    renderSheet();
    return { left };
  }

  return {
    $, el, sum, count, yen, toDay, addDays, dateText, readNumber, showMessage, copyText,
    setupTabs, segment, numberField, selectField, results, counts, alertBox, draftBox, BLANK,
    fitHeight, richText, printNode, setupEffect, setupManual,
  };
})();
