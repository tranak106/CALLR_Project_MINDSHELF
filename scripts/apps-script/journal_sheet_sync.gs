/**
 * MindShelf journal -> Google Sheet.
 *
 * How to install (Extensions > Apps Script in MINDSHELF-MASTER_SHEET):
 *   1. In your existing code, rename  function doPost(e)  to  function doPostMain_(e).
 *   2. Add this file as a new script file.
 *   3. Deploy > Manage deployments > edit the web app > New version.
 *
 * Adds StampLevel and MasteredAt columns to Progress (old Stamp/StampDate stay),
 * and a Journal_Reflections tab. Both are created on first use.
 */
function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) {}

  if (body.action === 'saveReflection') return journalJson_(saveReflection_(body));

  var response = doPostMain_(e); // your existing handler runs first, unchanged
  if (body.action === 'saveProgress' && body.stampLevel) saveStamp_(body);
  return response;
}

function saveStamp_(body) {
  var learner = String(body.learnerId || '').trim();
  var passage = String(body.passageCode || '').trim();
  var level = Number(body.stampLevel);
  if (!learner || !passage || [1, 2, 3].indexOf(level) < 0) return;

  withLock_(function () {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Progress');
    var head = headers_(sheet, ['StampLevel', 'MasteredAt']);
    var section = String(body.section || 'Review');
    var row = findRow_(sheet, head, { LearnerID: learner, PassageCode: passage, Section: section })
      || findRow_(sheet, head, { LearnerID: learner, PassageCode: passage });
    if (!row) {
      row = sheet.getLastRow() + 1;
      sheet.getRange(row, head.LearnerID).setValue(safe_(learner));
      sheet.getRange(row, head.PassageCode).setValue(safe_(passage));
      sheet.getRange(row, head.Section).setValue(safe_(section));
    }
    var current = Number(sheet.getRange(row, head.StampLevel).getValue()) || 0;
    if (level <= current) return; // never downgrade, keep the first date of this level
    sheet.getRange(row, head.StampLevel).setValue(level);
    sheet.getRange(row, head.MasteredAt).setValue(safe_(body.masteredAt || new Date().toISOString()));
  });
}

function saveReflection_(body) {
  var learner = String(body.learnerId || '').trim();
  var passage = String(body.passageCode || '').trim();
  if (!learner || !passage) return { success: false, error: { code: 'BAD_REQUEST' } };

  withLock_(function () {
    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = book.getSheetByName('Journal_Reflections') || book.insertSheet('Journal_Reflections');
    var head = headers_(sheet, ['LearnerID', 'PassageCode', 'Learned', 'StillHard', 'Sentence', 'UpdatedAt']);
    var row = findRow_(sheet, head, { LearnerID: learner, PassageCode: passage }) || sheet.getLastRow() + 1;
    var values = {
      LearnerID: learner,
      PassageCode: passage,
      Learned: body.learned,
      StillHard: body.stillHard,
      Sentence: body.sentence,
      UpdatedAt: new Date().toISOString()
    };
    Object.keys(values).forEach(function (name) {
      sheet.getRange(row, head[name]).setValue(safe_(values[name]));
    });
  });
  return { success: true };
}

/** Returns {header: column number}, adding any missing headers at the end of row 1. */
function headers_(sheet, needed) {
  var width = sheet.getLastColumn();
  var names = width ? sheet.getRange(1, 1, 1, width).getValues()[0] : [];
  needed.forEach(function (name) {
    if (names.indexOf(name) < 0) {
      names.push(name);
      sheet.getRange(1, names.length).setValue(name);
    }
  });
  var map = {};
  names.forEach(function (name, i) { if (name) map[name] = i + 1; });
  return map;
}

function findRow_(sheet, head, match) {
  var last = sheet.getLastRow();
  if (last < 2) return 0;
  var rows = sheet.getRange(2, 1, last - 1, sheet.getLastColumn()).getValues();
  for (var i = 0; i < rows.length; i++) {
    var same = Object.keys(match).every(function (name) {
      return String(rows[i][head[name] - 1]).trim().toLowerCase() === match[name].toLowerCase();
    });
    if (same) return i + 2;
  }
  return 0;
}

/** Stops learner text from being read as a formula, and caps its length. */
function safe_(value) {
  var text = String(value == null ? '' : value).slice(0, 500);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function withLock_(work) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { work(); } finally { lock.releaseLock(); }
}

function journalJson_(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
