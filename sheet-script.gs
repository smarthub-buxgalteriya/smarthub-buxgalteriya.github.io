/**
 * Приёмник заявок с лендингов в Google Таблицу.
 * Вставить в таблице: Расширения → Apps Script, заменить весь код этим, сохранить.
 * Затем: Начать развёртывание → Новое развёртывание → Тип «Веб-приложение»,
 * «Запуск от имени» — я, «У кого есть доступ» — Все. Ссылку /exec вставить в leadform.js (SHEET_URL).
 */
// ID таблицы (из её адреса). Нужен, если скрипт создан отдельно, а не через «Расширения → Apps Script»
const SPREADSHEET_ID = "15EG_3FFJjAwJ49zL6JndMbObgISVc5cmAz6Yfihvgoo";
const SHEET_NAME = "Заявки";
const HEADERS = ["Дата (Ташкент)", "Лендинг", "Имя", "Телефон", "Доп. телефон", "Возраст", "Сейчас",
  "Главная цель", "Готов платить", "Когда начать", "utm_source", "utm_campaign", "utm_content", "Страница"];

// Запустить один раз вручную: создаёт лист с заголовками (и Google спросит разрешение на доступ к таблице)
function setup() {
  getSheet();
}

function getSheet() {
  const ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME, 0);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#c9fa29");
    sh.setFrozenRows(1);
  }
  return sh;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const sh = getSheet();
    const page = String(d.page || "");
    // апостроф в начале: телефон остаётся текстом, а текст из формы не превращается в формулу
    const t = v => (v === undefined || v === null || v === "") ? "" : "'" + String(v);
    sh.appendRow([
      Utilities.formatDate(new Date(), "Asia/Tashkent", "dd.MM.yyyy HH:mm"),
      t(d.landing), t(d.name), t(d.phone), t(d.phone2),
      t(d.age), t(d.status), t(d.goal), t(d.ready), t(d.when),
      t(param(page, "utm_source")), t(param(page, "utm_campaign")), t(param(page, "utm_content")),
      t(page)
    ]);
    return ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function param(url, name) {
  const m = url.match(new RegExp("[?&]" + name + "=([^&#]*)"));
  if (!m) return "";
  try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (err) { return m[1]; }
}
