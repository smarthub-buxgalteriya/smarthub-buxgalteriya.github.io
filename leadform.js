/*
 * Лид-форма (квиз) для лендингов — как на smarthub-education.uz.
 * Подключение в конце body: тег script с src=leadform.js и атрибутом data-code="A".
 * data-code — код лендинга (A, B, C, M): уходит в заявку и в сообщение Telegram.
 * Все кнопки-ссылки на t.me/smarthubmanager открывают эту форму вместо Telegram.
 * Заявки идут туда же, куда с сайта: функция submit-lead в базе сайта (Lovable).
 */
(function () {
  "use strict";

  var ENDPOINT = "https://c--1d36cbf3-5839-44e1-8a35-1e09d6ef366a-prod.lovable.cloud/functions/v1/submit-lead";
  var KEY = "sb_publishable_V9ZPihdgRnZlzMV182AMbA_orZj6OXx"; // публичный ключ сайта, тот же, что в его коде
  var script = document.currentScript;
  var CODE = (script && script.dataset.code) || "";
  // Копия заявки в Google Таблицу (скрипт таблицы — sheet-script.gs). Пусто — не отправлять.
  var SHEET_URL = "https://script.google.com/macros/s/AKfycbzNHVq8PerWNXgG8X303krxq_NINPY9FzChVLH85Lymdtj8EJxX6Gu-fkEx-rR6xQTL/exec";
  var SHEET_CODES = ["A", "B"]; // эти лендинги шлют в таблицу + amoCRM (Shodiyor) вместо сайта
  var BOT = "https://t.me/SmartBux_bot"; // кнопка на экране «спасибо» после заявки — как на сайте
  var TG = "https://t.me/smarthubmanager?text=" +
    encodeURIComponent("Assalomu alaykum! Buxgalteriya kursini sotib olmoqchi edim." + (CODE ? " #" + CODE : ""));

  // Вопросы — дословно как на сайте
  var STEPS = [
    { id: "age", title: "Yoshingiz nechada?", options: [
      ["18-23", "18–23"], ["24-28", "24–28"], ["28-34", "28–34"], ["34-40", "34–40"], ["40-50", "40–50"]] },
    { id: "status", title: "Hozirgi holatingizni tanlang:", options: [
      ["A", "A) Jismoniy og'ir ishdaman (doimiy charchoq va kam oylik)."],
      ["B", "B) Bank yoki ofisdaman (daromad «shifti» va vaqt yo'qligi)."],
      ["C", "C) Uydaman / Bola parvarishidaman (moliyaviy erkinlik kerak)."],
      ["D", "D) Kasbimni butunlay o'zgartirmoqchiman."]] },
    { id: "goal", title: "Siz uchun hozir eng muhim natija nima?", options: [
      ["remote", "Uydan chiqmay ishlash va farzandlarimga vaqt ajratish."],
      ["income", "Daromadimni 2–3 baravarga oshirish (10–15 mln so'm+)."],
      ["health", "Sog'lig'imni asrash va aqlli mehnatga o'tish."]] },
    { id: "ready", title: "Buxgalteriyani o'rganish uchun o'qishga mablag' va vaqt ajratishga tayyormisiz?", options: [
      ["yes", "Ha, albatta tayyorman!"], ["maybe", "Biroz ikkilanish bor"], ["no", "Yo'q, tayyor emasman"]] },
    { id: "when", title: "Hayotingizni o'zgartirishga qanchalik tayyorsiz?", options: [
      ["now", "Hoziroq boshlashga tayyorman."], ["next-month", "Kelasi oydan boshlamoqchiman."], ["info", "Shunchaki ma'lumot olmoqchiman."]] },
    { id: "contact", title: "Bog'lanish ma'lumotlari" }
  ];

  var CSS = '\
.lf-overlay{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;opacity:0;pointer-events:none;transition:opacity .25s}\
.lf-overlay.lf-open{opacity:1;pointer-events:auto}\
.lf-card{position:relative;width:100%;max-width:520px;max-height:94vh;max-height:94dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding:22px 20px calc(24px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;border:1px solid rgba(255,255,255,.08);border-bottom:0;background:linear-gradient(160deg,#3d4420 0%,#23261a 38%,#151515 100%);color:#fafafa;font-family:"Raleway",-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;transform:translateY(40px);transition:transform .3s cubic-bezier(.2,.8,.2,1);text-align:left}\
.lf-open .lf-card{transform:none}\
@media (min-width:640px){.lf-overlay{align-items:center}.lf-card{border-radius:28px;border-bottom:1px solid rgba(255,255,255,.08);padding:28px 28px 30px}}\
.lf-card *{box-sizing:border-box}\
.lf-close{position:absolute;top:12px;right:12px;width:36px;height:36px;border:0;border-radius:50%;background:rgba(255,255,255,.08);color:#fafafa;font-size:22px;line-height:1;cursor:pointer}\
.lf-head{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:600;color:#a3a3a3;margin:4px 48px 10px 0}\
.lf-pct{color:#c9fa29;font-weight:700}\
.lf-bar{height:8px;border-radius:99px;background:rgba(0,0,0,.55);overflow:hidden}\
.lf-bar i{display:block;height:100%;width:0;border-radius:99px;background:#c9fa29;transition:width .35s}\
.lf-q{font-size:21px;font-weight:700;line-height:1.3;margin:24px 0 18px}\
.lf-opts{display:grid;gap:10px}\
.lf-opt{display:flex;align-items:center;gap:14px;width:100%;min-height:56px;padding:12px 16px;border-radius:16px;border:1px solid rgba(255,255,255,.07);background:rgba(20,20,20,.72);color:#fafafa;font-weight:500;font-size:15px;line-height:1.35;font-family:inherit;text-align:left;cursor:pointer;transition:border-color .15s,background .15s}\
.lf-opt:hover{border-color:rgba(201,250,41,.45)}\
.lf-opt b{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid rgba(255,255,255,.18);transition:all .15s}\
.lf-opt.lf-on{border-color:#c9fa29;background:rgba(201,250,41,.1)}\
.lf-opt.lf-on b{border-color:#c9fa29;background:#c9fa29;box-shadow:inset 0 0 0 4px #1a1a1a}\
.lf-nav{display:flex;justify-content:space-between;align-items:center;margin-top:20px;font-size:14px;color:#a3a3a3}\
.lf-back{border:0;background:none;color:#a3a3a3;font-weight:600;font-size:14px;font-family:inherit;padding:8px 0;cursor:pointer}\
.lf-back[disabled]{opacity:.35;cursor:default}\
.lf-field{margin-bottom:16px}\
.lf-field label{display:block;font-size:14px;font-weight:600;margin-bottom:8px}\
.lf-field label span{font-weight:400;color:#a3a3a3}\
.lf-field input{width:100%;height:50px;padding:0 14px;border-radius:14px;border:1px solid rgba(255,255,255,.1);background:#0f0f0f;color:#fafafa;font-weight:500;font-size:16px;font-family:inherit;outline:none}\
.lf-field input:focus{border-color:#c9fa29;box-shadow:0 0 0 3px rgba(201,250,41,.18)}\
.lf-field input.lf-bad{border-color:#ff6b6b}\
.lf-err{min-height:18px;margin:-6px 0 10px;font-size:13px;color:#ff8a8a}\
.lf-submit{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:56px;border:0;border-radius:99px;background:#c9fa29;color:#0f0f0f;font-weight:800;font-size:15px;font-family:inherit;letter-spacing:.04em;text-transform:uppercase;cursor:pointer;box-shadow:0 10px 30px -8px rgba(201,250,41,.5);text-decoration:none}\
.lf-submit[disabled]{opacity:.6;cursor:wait}\
.lf-submit svg{width:20px;height:20px}\
.lf-safe{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:14px;font-size:12px;color:#a3a3a3}\
.lf-safe svg{width:16px;height:16px;color:#c9fa29}\
.lf-done{text-align:center;padding:26px 0 6px}\
.lf-done .lf-ok{width:64px;height:64px;margin:0 auto 18px;border-radius:50%;background:#c9fa29;color:#0f0f0f;display:flex;align-items:center;justify-content:center}\
.lf-done h3{font-size:22px;margin:0 0 8px}\
.lf-done p{color:#cfcfcf;margin:0 0 22px;line-height:1.45}\
.lf-free{font-size:19px;font-weight:700;margin:0 0 14px}\
.lf-tg{display:block;margin-top:12px;color:#c9fa29;font-weight:600;font-size:14px;text-align:center}\
';

  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var SHIELD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>';
  var CHECK = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  var step = 0, answers = {}, contact = { name: "", phone: "+998", phone2: "+998" }, done = false, busy = false;
  var overlay, card;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fixPhone(v) {
    var w = v.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
    if (w.indexOf("+998") !== 0) w = "+998" + w.replace(/\D/g, "").replace(/^998/, "");
    return w.slice(0, 13);
  }
  function fixName(v) {
    try { return v.replace(/[^\p{L}\s'\-‘’`]/gu, ""); } catch (e) { return v; }
  }

  function render() {
    var s = STEPS[step], n = STEPS.length;
    var pct = Math.round((step + (done ? 1 : 0)) / n * 100);
    var html = '<button type="button" class="lf-close" aria-label="Yopish">×</button>';
    if (done) {
      card.innerHTML = html + '<div class="lf-done"><div class="lf-ok">' + CHECK + '</div>' +
        '<h3>Rahmat, ' + esc(contact.name) + '!</h3><p>Arizangiz qabul qilindi. Kurator yaqin orada siz bilan bog\'lanadi va qabul natijasini ma\'lum qiladi.</p>' +
        '<div class="lf-free">Bepul darsni ko\'rish</div>' +
        '<a class="lf-submit" href="' + BOT + '" target="_blank" rel="noopener">Boshlash ' + ARROW + '</a></div>';
      return;
    }
    html += '<div class="lf-head"><span>' + (step + 1) + ' / ' + n + '</span><span class="lf-pct">' + pct + '%</span></div>' +
      '<div class="lf-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="lf-q">' + esc(s.title) + '</div>';
    if (s.options) {
      html += '<div class="lf-opts">' + s.options.map(function (o) {
        return '<button type="button" class="lf-opt' + (answers[s.id] === o[0] ? ' lf-on' : '') + '" data-v="' + esc(o[0]) + '"><b></b><span>' + esc(o[1]) + '</span></button>';
      }).join("") + '</div>' +
        '<div class="lf-nav"><button type="button" class="lf-back"' + (step ? '' : ' disabled') + '>← Orqaga</button><span>Variantni tanlang</span></div>';
    } else {
      html += '<form class="lf-form" novalidate>' +
        '<div class="lf-field"><label for="lf-name">Ismingiz</label><input id="lf-name" name="name" autocomplete="name" placeholder="Aliyev Akbar" maxlength="100" value="' + esc(contact.name) + '"></div>' +
        '<div class="lf-field"><label for="lf-phone">Telefon raqamingiz</label><input id="lf-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+998901234567" maxlength="13" value="' + esc(contact.phone) + '"></div>' +
        '<div class="lf-field"><label for="lf-phone2">Qo\'shimcha telefon raqami <span>(agar mavjud bo\'lsa)</span></label><input id="lf-phone2" name="phone2" type="tel" inputmode="tel" placeholder="+998901234567" maxlength="13" value="' + esc(contact.phone2) + '"></div>' +
        '<div class="lf-err" role="alert"></div>' +
        '<button type="submit" class="lf-submit">Arizani yuborish ' + ARROW + '</button>' +
        '<div class="lf-safe">' + SHIELD + 'Ma\'lumotlaringiz xavfsiz saqlanadi</div>' +
        '</form><div class="lf-nav"><button type="button" class="lf-back">← Orqaga</button><span>Ma\'lumotlarni to\'ldiring</span></div>';
    }
    card.innerHTML = html;
  }

  function open() {
    if (!overlay) build();
    overlay.classList.add("lf-open");
    document.documentElement.style.overflow = "hidden";
    card.scrollTop = 0;
  }
  function close() {
    overlay.classList.remove("lf-open");
    document.documentElement.style.overflow = "";
  }

  function submit(form) {
    if (busy) return;
    var err = form.querySelector(".lf-err");
    var nameEl = form.querySelector("#lf-name"), phoneEl = form.querySelector("#lf-phone");
    contact.name = nameEl.value.trim();
    contact.phone = phoneEl.value;
    contact.phone2 = form.querySelector("#lf-phone2").value;
    nameEl.classList.toggle("lf-bad", !contact.name);
    var phoneOk = /^\+998\d{9}$/.test(contact.phone);
    phoneEl.classList.toggle("lf-bad", !phoneOk);
    if (!contact.name || !phoneOk) {
      err.textContent = !contact.name ? "Iltimos, ismingizni yozing" : "Telefon raqamini to'liq kiriting: +998 va 9 ta raqam";
      return;
    }
    err.textContent = "";
    var labeled = {}, list = [];
    STEPS.forEach(function (s) {
      if (!s.options || !answers[s.id]) return;
      var o = s.options.filter(function (x) { return x[0] === answers[s.id]; })[0];
      var label = o ? o[1] : answers[s.id];
      labeled[s.id] = label;
      list.push({ question: s.title, answer: label });
    });
    var body = {
      name: contact.name,
      phone: contact.phone,
      phone2: contact.phone2 === "+998" ? "" : contact.phone2,
      age: labeled.age, status: labeled.status, goal: labeled.goal, ready: labeled.ready, when: labeled.when,
      answersRaw: answers,
      answers: list,
      source: "smartbux-landing",
      landing: CODE,
      page: location.href,
      userAgent: navigator.userAgent,
      submittedAt: new Date().toISOString()
    };
    busy = true;
    var btn = form.querySelector(".lf-submit");
    btn.disabled = true;
    btn.textContent = "Yuborilmoqda…";
    var req;
    if (SHEET_URL && SHEET_CODES.indexOf(CODE) !== -1) {
      // Эти лендинги шлют только в Google Таблицу + amoCRM (воронка Shodiyor), не на сайт:
      // функция сайта сама создаёт сделку в основной воронке, получился бы дубль.
      // text/plain — Google Apps Script принимает без предварительного запроса CORS.
      req = fetch(SHEET_URL, { method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body)
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) throw new Error("sheet: " + JSON.stringify(j));
      });
    } else {
      req = fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": KEY, "Authorization": "Bearer " + KEY },
        body: JSON.stringify(body)
      }).then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + " " + t); });
      });
    }
    req.then(function () {
      done = true;
      render();
      if (window.fbq) window.fbq("track", "Lead");
    }).catch(function (e) {
      console.error("Lead submit error:", e);
      btn.disabled = false;
      btn.innerHTML = "Arizani yuborish " + ARROW;
      err.innerHTML = 'Yuborib bo\'lmadi. Qayta urinib ko\'ring yoki <a href="' + TG + '" target="_blank" rel="noopener" style="color:#c9fa29">Telegram\'da yozing</a>.';
    }).then(function () { busy = false; });
  }

  function build() {
    var st = document.createElement("style");
    st.textContent = CSS;
    document.head.appendChild(st);
    overlay = document.createElement("div");
    overlay.className = "lf-overlay";
    overlay.innerHTML = '<div class="lf-card" role="dialog" aria-modal="true" aria-label="Ro\'yxatdan o\'tish"></div>';
    card = overlay.firstChild;
    document.body.appendChild(overlay);
    render();

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay || e.target.closest(".lf-close")) return close();
      var opt = e.target.closest(".lf-opt");
      if (opt) {
        answers[STEPS[step].id] = opt.getAttribute("data-v");
        opt.classList.add("lf-on");
        setTimeout(function () { if (step < STEPS.length - 1) { step++; render(); } }, 200);
        return;
      }
      if (e.target.closest(".lf-back") && step > 0) { step--; render(); }
    });
    overlay.addEventListener("input", function (e) {
      var t = e.target;
      if (t.id === "lf-phone" || t.id === "lf-phone2") t.value = fixPhone(t.value);
      if (t.id === "lf-name") t.value = fixName(t.value);
      t.classList.remove("lf-bad");
    });
    overlay.addEventListener("submit", function (e) { e.preventDefault(); submit(e.target); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }

  // Все кнопки Telegram на странице открывают форму
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="t.me/smarthubmanager"]');
    if (!a || (overlay && overlay.contains(a))) return;
    e.preventDefault();
    open();
  });
  if (location.hash === "#ariza") open();
})();
