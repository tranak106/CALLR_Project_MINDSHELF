/*
 * Lesson text from MINDSHELF-MASTER_SHEET. Every lesson reads one tab: "LessonText".
 *
 * EDU02, HIS01 and SOC01 call SheetText.lesson(code), which returns the whole lesson. Their activity text and
 * picture labels are read with t(), like in the other lessons, once the tab has loaded.
 *
 * The other lessons keep their code in <script type="text/plain" id="lesson-code"> and end with
 * SheetText.start('ENV01'). That reads the tab first, then runs the lesson, so the text is ready before
 * anything is drawn. There, every text has a TextID and a built-in copy. The Sheet's text wins. The
 * built-in copy is used only when the Sheet can't be reached, or when a row or cell is missing or not usable.
 *
 * The Apps Script marks the saved checkpoint answers of EDU01, ENV01 and SCI03 against the "Checkpoints"
 * tab, so an answer changed in LessonText has to be changed there too.
 */
window.SheetText = (() => {
  const SHEET_ID = '1eVBGI3t1gC_7geR-IVIpLgpieZ1lA89dL5bBL6NuRYo';
  const TAB = 'LessonText';
  const rows = new Map();
  let seq = 0;

  /* Google answers with a script call. Asking for a tab that doesn't exist returns another tab,
     so the header is checked too. */
  function load(code, waitMs) {
    return new Promise((resolve, reject) => {
      const name = '__sheetText' + (seq++), s = document.createElement('script');
      const end = (fn, v) => { clearTimeout(timer); window[name] = () => {}; s.remove(); fn(v); };
      const timer = setTimeout(() => end(reject, new Error(TAB + ': timed out')), waitMs);
      window[name] = r => {
        if (!r || r.status === 'error') return end(reject, new Error(TAB + ': the Sheet refused the request'));
        const head = r.table.cols.map(c => String(c.label || '').trim());
        if (!head.includes('TextID')) return end(reject, new Error(TAB + ': column "TextID" not found'));
        r.table.rows.forEach(row => {
          const x = Object.fromEntries(head.map((h, i) => { const c = row.c[i]; return [h, c && c.v != null ? String(c.v).trim() : '']; }));
          if (x.PassageCode.toUpperCase() === code) rows.set(x.TextID, x);
        });
        end(resolve);
      };
      s.onerror = () => end(reject, new Error(TAB + ': could not connect'));
      s.src = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/gviz/tq?tqx=out:json;responseHandler:' + name +
        '&headers=1&sheet=' + encodeURIComponent(TAB);
      document.head.appendChild(s);
    });
  }

  /* Only simple formatting tags may come from a cell. */
  const clean = v => v.replace(/<(?!\/?(?:b|i|em|br)\s*\/?>)/gi, '‹');
  const cell = (id, col) => { const r = rows.get(id); return r && r[col] ? clean(r[col]) : ''; };
  const list = v => (v || '').split('|').map(x => x.trim()).filter(Boolean);

  const t = (id, own) => cell(id, 'English') || own;
  const vi = (id, own) => cell(id, 'Vietnamese') || own;
  /* For text that goes inside an HTML attribute, such as aria-label="…". */
  const attr = v => String(v).replace(/<[^>]*>/g, '').replace(/"/g, '&quot;');
  /* Puts the row's cells into an object or array: fields = {property: column}. */
  function over(item, id, fields) {
    for (const k in fields) { const v = cell(id, fields[k]); if (v) item[k] = v; }
    return item;
  }
  const words = (dict, fields) => { for (const k in dict) over(dict[k], 'WORD-' + k, fields); };
  const each = (arr, prefix, fields) => arr.forEach((x, i) => over(x, prefix + (i + 1), fields));
  const texts = (arr, prefix) => arr.forEach((x, i) => { arr[i] = t(prefix + (i + 1), x); });

  /* Gap sentences: [sentence, answer, options]. A sentence needs its ___, and the options need the answer. */
  function gaps(arr, prefix) {
    arr.forEach((g, i) => {
      const id = prefix + (i + 1), s = cell(id, 'English'), a = cell(id, 'Answer'), o = list(cell(id, 'Options'));
      if (s.includes('___') && a && o.includes(a)) { g[0] = s; g[1] = a; g[2] = o; }
      else if (rows.has(id)) console.warn('LessonText ' + id + ': needs ___ in the sentence, and the answer among the options');
    });
  }
  /* Typed gaps: the answer is tied to the lesson's pictures and hints, so only the sentence comes from the Sheet. */
  function sentences(arr, prefix, key) {
    arr.forEach((g, i) => { const s = cell(prefix + (i + 1), 'English'); if (s.includes('___')) g[key] = s; });
  }

  /* A checkpoint row: English = question, Options = "A. … | B. …", Answer = the letter. */
  function choice(r) {
    const opts = list(r.Options).map(x => x.replace(/^[A-D]\.\s*/, '')), right = 'ABCD'.indexOf((r.Answer || '-').toUpperCase());
    if (r.English && opts.length > 1 && right >= 0 && right < opts.length) return { q: r.English, opts, right, why: r.Explanation || '' };
    console.warn(TAB + ' ' + r.TextID + ': needs a question, options, and the letter of the right one');
    return null;
  }
  /* [question, options, index of the answer, explanation] */
  function cp(id, q, opts, right, why) {
    const c = rows.has(id) && choice(rows.get(id));
    return c ? [clean(c.q), c.opts.map(clean), c.right, clean(c.why) || why] : [q, opts, right, why];
  }
  const cpLetter = (id, q, opts, key, why) => { const [a, b, k, w] = cp(id, q, opts, 'ABCD'.indexOf(key), why); return [id, a, b, 'ABCD'[k], w]; };
  function cpOrder(id, q, items, why) {
    const o = list(cell(id, 'Answer'));
    return cell(id, 'English') && o.length > 1 ? [cell(id, 'English'), o, cell(id, 'Explanation') || why] : [q, items, why];
  }

  /* A whole lesson, for the lessons that have no built-in copy. */
  async function lesson(code) {
    await load(code, 15000);
    const all = [...rows.values()], own = re => all.filter(r => re.test(r.TextID));
    const scenes = own(/^TITLE-\d+$/).map(r => { const s = rows.get(r.TextID.replace('TITLE-', 'S') + '-1') || {}; return { title: r.English, text: s.English || '', vi: s.Vietnamese || '' }; });
    if (scenes.length < 4) throw new Error(TAB + ' needs four scenes for ' + code);
    return {
      title: (rows.get('TITLE') || {}).English || '', scenes,
      cps: own(/^CP\d+$/).map(r => { const c = choice(r); return c && { after: Number((r.Scene.match(/\d+/) || [])[0]) || 4, q: c.q, opts: c.opts, ans: c.right, why: c.why }; }).filter(Boolean),
      words: own(/^WORD-/).filter(r => r.English).map(r => ({ w: r.English, ipa: r.Pronunciation, pos: r.PartOfSpeech, vi: r.Vietnamese, def: r.Meaning, ex: r.Example })),
    };
  }

  async function start(code) {
    const page = document.documentElement;
    /* The lesson's Start button does nothing until the lesson runs. */
    const go = document.getElementById('go');
    if (go) go.disabled = true;
    try {
      await load(code, 8000);
      page.dataset.text = rows.size ? 'sheet' : 'built-in';
      if (!rows.size) console.warn('LessonText has no rows for ' + code + '; using the built-in text');
    } catch (e) {
      page.dataset.text = 'built-in';
      console.warn('Lesson text did not come from the Sheet; using the built-in text.', e.message);
    }
    if (go) go.disabled = false;
    document.querySelectorAll('[data-text-id]').forEach(n => { n.textContent = t(n.dataset.textId, n.textContent); });
    const code_ = document.getElementById('lesson-code'), run = document.createElement('script');
    if (code_.dataset.module != null) run.type = 'module';
    run.textContent = code_.textContent + '\n//# sourceURL=' + code.toLowerCase() + '-lesson.js';
    document.body.appendChild(run);
  }

  return { start, lesson, t, vi, attr, over, words, each, texts, gaps, sentences, cp, cpLetter, cpOrder };
})();
