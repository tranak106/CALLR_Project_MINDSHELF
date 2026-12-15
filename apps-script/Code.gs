/**
 * English Across Subjects — Google Sheets Apps Script Web App backend.
 *
 * Attach this script to the spreadsheet `english_across_subjects_template_v3`
 * (Extensions → Apps Script), deploy as a Web App ("Execute as: Me",
 * "Who has access: Anyone"), and set `APPS_SCRIPT_URL` in Next.js `.env.local`.
 *
 * Endpoints:
 *   GET ?action=catalog             -> { themes, lessons } (summary + full scenes/vocab/questions)
 *   GET ?action=lesson&code=EDU01   -> single lesson object
 */

function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = params.action || "catalog";
  try {
    var catalog = buildCatalog_();
    if (action === "lesson" && params.code) {
      var code = String(params.code).trim().toUpperCase();
      var found = catalog.lessons.filter(function (l) {
        return l.passage_code === code;
      })[0];
      if (!found) return json_({ error: "Lesson not found: " + code });
      return json_(found);
    }
    return json_(catalog);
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

  // 1. Understand -> concepts grouped by PassageCode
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

  // 2. Learn -> themes & lessons (with rich-text bold runs & media link)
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
