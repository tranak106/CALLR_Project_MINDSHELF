/**
 * English Across Subjects — Google Sheets Apps Script Web App backend.
 *
 * Attach this script to `english_across_subjects_template_v3`
 * (Extensions → Apps Script), deploy as Web App ("Execute as: Me",
 * "Who has access: Anyone"), and set `APPS_SCRIPT_URL` in Next.js `.env.local`.
 *
 * GET endpoints:
 *   ?action=catalog               -> { themes, lessons }
 *   ?action=learner&email=...     -> { profile, progress, saved_words }
 *
 * POST JSON body:
 *   { action: "login", email, display_name }
 *   { action: "progress", email, passage_code, status, quiz_score }
 *   { action: "save_word", email, concept_id, passage_code, box, next_review_at }
 *   { action: "remove_word", email, concept_id }
 */

function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = params.action || "catalog";
  try {
    if (action === "learner") {
      var email = String(params.email || "").trim().toLowerCase();
      if (!email) return json_({ error: "Missing email" });
      return json_(getLearnerState_(email));
    }
    return json_(buildCatalog_());
  } catch (err) {
    return json_({ error: String(err) });
  }
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var action = body.action;
    var email = String(body.email || "").trim().toLowerCase();
    if (!email) return json_({ error: "Missing email" });

    if (action === "login") {
      return json_(upsertLearner_(email, String(body.display_name || "").trim()));
    }
    if (action === "progress") {
      return json_(upsertProgress_(email, body));
    }
    if (action === "save_word") {
      return json_(upsertSavedWord_(email, body));
    }
    if (action === "remove_word") {
      return json_(removeSavedWord_(email, String(body.concept_id || "")));
    }
    return json_({ error: "Unknown action: " + action });
  } catch (err) {
    return json_({ error: String(err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function slugify_(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function extractBoldRuns_(richText) {
  if (!richText) return [];
  var runs = richText.getRuns();
  var out = [];
  for (var i = 0; i < runs.length; i++) {
    var style = runs[i].getTextStyle();
    if (style && style.isBold()) {
      var t = runs[i].getText().trim();
      if (t) out.push(t);
    }
  }
  return out;
}

function parseScenes_(rawText) {
  var text = String(rawText || "").trim();
  var re = /(?:^|\n)Scene\s+(\d+)\s*:\s*/gi;
  var matches = [];
  var m;
  while ((m = re.exec(text)) !== null) {
    matches.push({ idx: Number(m[1]), start: m.index + m[0].length, matchStart: m.index });
  }
  var scenes = [];
  for (var i = 0; i < matches.length; i++) {
    var end = i + 1 < matches.length ? matches[i + 1].matchStart : text.length;
    var chunk = text.slice(matches[i].start, end).trim();
    var lines = chunk.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var title = lines.length >= 2 && lines[0].length <= 90 ? lines[0] : "Scene " + matches[i].idx;
    var body = lines.length >= 2 && lines[0].length <= 90 ? lines.slice(1).join("\n\n") : lines.join("\n\n");
    scenes.push({ index: matches[i].idx, title: title, text: body });
  }
  return scenes;
}

function buildCatalog_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var learnSheet = ss.getSheetByName("Learn");
  var undSheet = ss.getSheetByName("Understand");

  var undRows = undSheet.getDataRange().getValues();
  var conceptsByCode = {};
  for (var u = 1; u < undRows.length; u++) {
    var r = undRows[u];
    var code = String(r[0] || "").trim();
    if (!code || !r[3]) continue;
    if (!conceptsByCode[code]) conceptsByCode[code] = [];
    var rawConcept = String(r[3]).trim();
    var m = rawConcept.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    conceptsByCode[code].push({
      concept_id: String(r[1] || "").trim(),
      headword: m ? m[1].trim() : rawConcept,
      part_of_speech: m ? m[2].trim() : "term",
      definition_en: String(r[4] || "").trim(),
      definition_vi: String(r[5] || "").trim(),
      diagram_ref: String(r[6] || "").trim(),
      example_en: String(r[7] || "").trim().replace(/^"|"$/g, "")
    });
  }

  var learnRange = learnSheet.getDataRange();
  var learnValues = learnRange.getValues();
  var learnRich = learnRange.getRichTextValues();
  var themesMap = {};
  var themes = [];
  var lessons = [];

  for (var i = 1; i < learnValues.length; i++) {
    var row = learnValues[i];
    var code = String(row[0] || "").trim();
    if (!code) continue;
    var themeTitle = String(row[2] || "").trim();
    var themeSlug = slugify_(themeTitle);
    if (!themesMap[themeSlug]) {
      themesMap[themeSlug] = true;
      themes.push({ slug: themeSlug, title: themeTitle, description: "", sort_order: themes.length + 1 });
    }
    var heading = String(row[3] || "").trim();
    var bodyText = String(row[4] || "").trim();
    var iqBoldRuns = extractBoldRuns_(learnRich[i][5]);
    var mediaUrl = (learnRich[i][6] && learnRich[i][6].getLinkUrl()) || "";
    var mediaCaption = String(row[7] || row[6] || "").trim();
    var shortTitle = heading.indexOf(".") > -1 && heading.length > 60 ? heading.split(".")[0].trim() : heading;

    lessons.push({
      passage_code: code,
      slug: code.toLowerCase() + "-" + slugify_(shortTitle).slice(0, 48).replace(/-+$/, ""),
      theme_slug: themeSlug,
      title: heading,
      short_title: shortTitle,
      body_markdown: bodyText,
      scenes: parseScenes_(bodyText),
      media_url: mediaUrl,
      media_caption: mediaCaption,
      vocab: conceptsByCode[code] || [],
      interactive_questions_raw: String(row[5] || "").trim(),
      interactive_questions_bold_answers: iqBoldRuns
    });
  }

  return { themes: themes, lessons: lessons };
}

function upsertLearner_(email, displayName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Learners");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][1] || "").trim().toLowerCase() === email) {
      if (displayName) sheet.getRange(i + 1, 3).setValue(displayName);
      return {
        profile: { email: email, display_name: displayName || String(rows[i][2] || email.split("@")[0]) }
      };
    }
  }
  var name = displayName || email.split("@")[0];
  var id = "L-" + new Date().getTime();
  sheet.appendRow([id, email, name, "", new Date().toISOString(), "Y", "N"]);
  return { profile: { email: email, display_name: name } };
}

function getLearnerState_(email) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var learners = ss.getSheetByName("Learners").getDataRange().getValues();
  var profile = { email: email, display_name: email.split("@")[0] };
  for (var i = 1; i < learners.length; i++) {
    if (String(learners[i][1] || "").trim().toLowerCase() === email) {
      profile.display_name = String(learners[i][2] || profile.display_name);
      break;
    }
  }

  var progressRows = ss.getSheetByName("Progress").getDataRange().getValues();
  var progress = [];
  for (var p = 1; p < progressRows.length; p++) {
    if (String(progressRows[p][0] || "").trim().toLowerCase() === email) {
      progress.push({
        passage_code: String(progressRows[p][1] || ""),
        status: String(progressRows[p][9] || "") === "Y" ? "done" : "reading",
        quiz_score: progressRows[p][4] === "" ? null : Number(progressRows[p][4]),
        updated_at: String(progressRows[p][6] || "")
      });
    }
  }

  var vocabRows = ss.getSheetByName("Vocab_Log").getDataRange().getValues();
  var savedWords = [];
  for (var v = 1; v < vocabRows.length; v++) {
    if (String(vocabRows[v][0] || "").trim().toLowerCase() === email) {
      savedWords.push({
        concept_id: String(vocabRows[v][1] || ""),
        passage_code: String(vocabRows[v][2] || ""),
        box: Number(vocabRows[v][4] || 1),
        next_review_at: String(vocabRows[v][6] || new Date().toISOString())
      });
    }
  }

  return { profile: profile, progress: progress, saved_words: savedWords };
}

function upsertProgress_(email, body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Progress");
  var rows = sheet.getDataRange().getValues();
  var code = String(body.passage_code || "");
  var score = body.quiz_score == null ? "" : Number(body.quiz_score);
  var completed = body.status === "done" ? "Y" : "N";
  var now = new Date().toISOString();

  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || "").toLowerCase() === email && String(rows[i][1] || "") === code) {
      sheet.getRange(i + 1, 5).setValue(score);
      sheet.getRange(i + 1, 6).setValue(Number(rows[i][5] || 0) + 1);
      sheet.getRange(i + 1, 7).setValue(now);
      sheet.getRange(i + 1, 10).setValue(completed);
      return { ok: true };
    }
  }
  sheet.appendRow([email, code, "", "Learn", score, 1, now, 0, "", completed]);
  return { ok: true };
}

function upsertSavedWord_(email, body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Vocab_Log");
  var rows = sheet.getDataRange().getValues();
  var conceptId = String(body.concept_id || "");
  var code = String(body.passage_code || "");
  var box = Number(body.box || 1);
  var nextReview = String(body.next_review_at || new Date().toISOString());

  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || "").toLowerCase() === email && String(rows[i][1] || "") === conceptId) {
      sheet.getRange(i + 1, 5).setValue(box);
      sheet.getRange(i + 1, 6).setValue(Number(rows[i][5] || 0) + 1);
      sheet.getRange(i + 1, 7).setValue(nextReview);
      return { ok: true };
    }
  }
  sheet.appendRow([email, conceptId, code, "Saved", box, 1, nextReview]);
  return { ok: true };
}

function removeSavedWord_(email, conceptId) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Vocab_Log");
  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0] || "").toLowerCase() === email && String(rows[i][1] || "") === conceptId) {
      sheet.deleteRow(i + 1);
    }
  }
  return { ok: true };
}
