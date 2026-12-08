/**
 * Приёмник заявок с лендингов: строка в Google Таблицу + заявка в amoCRM («Неразобранное»).
 * Публикация: Начать развёртывание → Новое развёртывание → «Веб-приложение»,
 * «Запуск от имени» — я, «У кого есть доступ» — Все. Ссылку /exec вставить в leadform.js (SHEET_URL).
 * После правки кода: Управление развёртываниями → карандаш → Версия «Новая» → Развернуть (ссылка не меняется).
 *
 * amoCRM: Настройки проекта (шестерёнка) → Свойства скрипта:
 *   AMO_DOMAIN      — адрес аккаунта, например smarthub.amocrm.ru
 *   AMO_TOKEN       — долгосрочный токен интеграции amoCRM
 *   AMO_PIPELINE_ID — (необязательно) ID воронки; пусто — Shodiyor (AMO_PIPELINE_DEFAULT)
 * Пока AMO_DOMAIN/AMO_TOKEN не заданы, заявки пишутся только в таблицу.
 */
// ID таблицы (из её адреса). Нужен, если скрипт создан отдельно, а не через «Расширения → Apps Script»
const SPREADSHEET_ID = "15EG_3FFJjAwJ49zL6JndMbObgISVc5cmAz6Yfihvgoo";
const SHEET_NAME = "Заявки";
const HEADERS = ["Дата (Ташкент)", "Лендинг", "Имя", "Телефон", "Доп. телефон", "Возраст", "Сейчас",
  "Главная цель", "Готов платить", "Когда начать", "utm_source", "utm_campaign", "utm_content", "Страница", "amoCRM"];
// Воронка amoCRM по умолчанию — Shodiyor. Другую можно задать свойством AMO_PIPELINE_ID.
const AMO_PIPELINE_DEFAULT = 10342434;
// Отдельные воронки по коду источника (поле landing): заявки с сайта smarthub-education.uz — в первую «Воронку»
const AMO_PIPELINE_BY_CODE = { SITE: 9700974 };
// Поля карточки сделки amoCRM (ID полей), куда пишутся ответы квиза — так же, как заявки с сайта
const AMO_QUIZ_FIELDS = {
  age: 1050990,     // Yoshingiz?
  status: 1058135,  // Hozirgi asosiy faoliyatingiz nima?
  goal: 1058133,    // Nega aynan hozir buxgalteriyani o'rganmoqchisiz?
  ready: 1055939,   // Sabab
  when: 1058631     // Hozirgi kunda nima bilan bandsiz?
};
const AMO_UTM_FIELDS = { utm_source: 1036339, utm_medium: 1036335, utm_campaign: 1036337, utm_content: 1036333, utm_term: 1036341 };

// Запустить один раз вручную: создаёт лист с заголовками (и Google спросит разрешение на доступ к таблице)
function setup() {
  getSheet();
}

function getSheet() {
  const ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME, 0);
  if (sh.getRange(1, HEADERS.length).getValue() !== HEADERS[HEADERS.length - 1]) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold").setBackground("#c9fa29");
    sh.setFrozenRows(1);
  }
  return sh;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    const sh = getSheet();
    const page = String(d.page || "");
    // апостроф в начале: телефон остаётся текстом, а текст из формы не превращается в формулу
    const t = v => (v === undefined || v === null || v === "") ? "" : "'" + String(v);
    // сначала строка в таблицу — заявка не потеряется, даже если amoCRM не ответит
    sh.appendRow([
      Utilities.formatDate(new Date(), "Asia/Tashkent", "dd.MM.yyyy HH:mm"),
      t(d.landing), t(d.name), t(d.phone), t(d.phone2),
      t(d.age), t(d.status), t(d.goal), t(d.ready), t(d.when),
      t(param(page, "utm_source")), t(param(page, "utm_campaign")), t(param(page, "utm_content")),
      t(page), ""
    ]);
    const row = sh.getLastRow();
    let status;
    try { status = sendToAmo(d); } catch (err) { status = "ошибка: " + err; }
    sh.getRange(row, HEADERS.length).setValue("'" + status);
    return ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

// Создаёт заявку в «Неразобранном» amoCRM + примечание с ответами квиза. Возвращает статус для таблицы.
function sendToAmo(d) {
  const props = PropertiesService.getScriptProperties();
  const domain = (props.getProperty("AMO_DOMAIN") || "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const token = (props.getProperty("AMO_TOKEN") || "").trim();
  if (!domain || !token) return "не настроено";
  const base = "https://" + domain + "/api/v4";
  const headers = { Authorization: "Bearer " + token };
  const code = String(d.landing || "?");
  const page = String(d.page || "https://smarthub-buxgalteriya.github.io/");
  const now = Math.floor(Date.now() / 1000);

  const phones = [{ value: String(d.phone || ""), enum_code: "MOB" }];
  if (d.phone2 && String(d.phone2).length > 5) phones.push({ value: String(d.phone2), enum_code: "OTHER" });
  // ответы квиза и UTM — в поля карточки сделки
  const fields = [];
  Object.keys(AMO_QUIZ_FIELDS).forEach(k => {
    if (d[k]) fields.push({ field_id: AMO_QUIZ_FIELDS[k], values: [{ value: String(d[k]) }] });
  });
  Object.keys(AMO_UTM_FIELDS).forEach(k => {
    const v = param(page, k);
    if (v) fields.push({ field_id: AMO_UTM_FIELDS[k], values: [{ value: v }] });
  });
  const item = {
    source_name: "Лендинг " + code,
    source_uid: "landing-" + code,
    created_at: now,
    metadata: { form_id: "landing-" + code, form_name: "Квиз — лендинг " + code, form_page: page, form_sent_at: now },
    _embedded: {
      leads: [{ name: "Лендинг " + code + " — " + (d.name || "без имени"), custom_fields_values: fields,
        _embedded: { tags: [{ name: "лендинг " + code }] } }],
      contacts: [{ name: String(d.name || "Без имени"), custom_fields_values: [{ field_code: "PHONE", values: phones }] }]
    }
  };
  item.pipeline_id = Number(AMO_PIPELINE_BY_CODE[code.toUpperCase()] ||
    (props.getProperty("AMO_PIPELINE_ID") || "").trim() || AMO_PIPELINE_DEFAULT);

  const r = UrlFetchApp.fetch(base + "/leads/unsorted/forms", {
    method: "post", contentType: "application/json", headers: headers,
    payload: JSON.stringify([item]), muteHttpExceptions: true
  });
  const body = r.getContentText();
  if (r.getResponseCode() !== 200) return "ошибка " + r.getResponseCode() + ": " + body.slice(0, 300);
  const un = ((JSON.parse(body)._embedded || {}).unsorted || [])[0] || {};
  const leadId = (((un._embedded || {}).leads || [])[0] || {}).id;
  return leadId ? "сделка " + leadId : "создано, но нет ID сделки: " + body.slice(0, 200);
}

// Запустить вручную после ввода токена: отправляет тестовую заявку прямо в amoCRM (в таблицу не пишет)
function testAmo() {
  const res = sendToAmo({
    landing: "TEST", name: "TEST Claude", phone: "+998900000000",
    age: "24–28", status: "B) Bank yoki ofisdaman", goal: "Daromadimni 2–3 baravarga oshirish",
    ready: "Ha, albatta tayyorman!", when: "Hoziroq boshlashga tayyorman.",
    page: "https://smarthub-buxgalteriya.github.io/?utm_source=test_claude&utm_campaign=amo_api"
  });
  console.log(res);
}

// Запустить вручную: показывает воронки и их ID (для AMO_PIPELINE_ID)
function listPipelines() {
  const props = PropertiesService.getScriptProperties();
  const domain = (props.getProperty("AMO_DOMAIN") || "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const r = UrlFetchApp.fetch("https://" + domain + "/api/v4/leads/pipelines", {
    headers: { Authorization: "Bearer " + (props.getProperty("AMO_TOKEN") || "").trim() }, muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) return console.log("ошибка " + r.getResponseCode() + ": " + r.getContentText().slice(0, 300));
  JSON.parse(r.getContentText())._embedded.pipelines.forEach(p => console.log(p.id + " — " + p.name + (p.is_main ? " (основная)" : "")));
}

function param(url, name) {
  const m = String(url).match(new RegExp("[?&]" + name + "=([^&#]*)"));
  if (!m) return "";
  try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (err) { return m[1]; }
}
