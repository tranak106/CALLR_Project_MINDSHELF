#!/usr/bin/env python3
"""
Sync lessons from Google Sheet `english_across_subjects_template_v3` into
`content/sheet-lessons.json`.

Reads rich-text bold runs in `Learn.InteractiveQuestions` so author-marked
correct answers are extracted directly without guessing.

Usage:
  python3 scripts/sync-sheet.py                   # export via gdrive CLI + parse
  python3 scripts/sync-sheet.py --file /tmp/template_v3.xlsx
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
import openpyxl

SHEET_ID = "1eVBGI3t1gC_7geR-IVIpLgpieZ1lA89dL5bBL6NuRYo"
DEFAULT_XLSX = Path("/tmp/template_v3.xlsx")
OUT_PATH = Path(__file__).resolve().parent.parent / "content" / "sheet-lessons.json"

THEME_DESCRIPTIONS = {
    "education": "How the human mind learns, remembers, and builds language.",
    "environment": "Earth's carbon, freshwater, and the shared choices that shape them.",
    "history": "Ingenuity, logistics, and turning points from the past.",
    "maths": "Patterns, codes, and the logic powering the digital world.",
    "science": "Sound, motion, deep time, and the laws behind everyday phenomena.",
    "society": "Materials, trade, and forces that shaped human civilisation.",
}

# Editorial book-spine styles (all verified >= 4.5:1 WCAG AA contrast).
SPINE_PALETTE = [
    {"color": "#1f3550", "ink": "#eef0ea", "font": "serif", "ornament": "bands"},
    {"color": "#7a2e22", "ink": "#f6e7d6", "font": "serif", "ornament": "rule"},
    {"color": "#2f4a3a", "ink": "#f3ead8", "font": "sans", "ornament": "bands"},
    {"color": "#3d3a5c", "ink": "#efe9dc", "font": "serif", "ornament": "dot"},
    {"color": "#4c5b2e", "ink": "#f1ecd8", "font": "serif", "ornament": "rule"},
    {"color": "#232325", "ink": "#e8c37a", "font": "mono", "ornament": "dot"},
    {"color": "#a8432a", "ink": "#fff6ec", "font": "sans", "ornament": "rule"},
    {"color": "#e9dfc9", "ink": "#3a2f25", "font": "serif", "ornament": "none"},
    {"color": "#d9c7a3", "ink": "#2a2420", "font": "sans", "ornament": "dot"},
    {"color": "#2b3d4f", "ink": "#f2eadf", "font": "serif", "ornament": "bands"},
]


def slugify(text: str) -> str:
    s = text.lower().strip()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def parse_scenes(raw_text: str) -> list[dict]:
    """Split Learn 'Text (English)' into structured scenes."""
    scenes: list[dict] = []
    # Match "Scene 1: ..." blocks
    pattern = re.compile(r"(?:^|\n)Scene\s+(\d+)\s*:\s*", re.IGNORECASE)
    matches = list(pattern.finditer(raw_text.strip()))
    for i, m in enumerate(matches):
        idx = int(m.group(1))
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(raw_text)
        chunk = raw_text[start:end].strip()
        lines = [ln.strip() for ln in chunk.splitlines() if ln.strip()]
        if len(lines) >= 2 and len(lines[0]) <= 90:
            title = lines[0]
            body = "\n\n".join(lines[1:])
        else:
            # Single-paragraph scene (e.g. SCI01)
            title = f"Scene {idx}"
            body = "\n\n".join(lines)
        scenes.append({"index": idx, "title": title, "text": body})
    return scenes


def extract_bold_strings(rich_val) -> list[str]:
    """Return all non-empty bold text runs from an openpyxl CellRichText."""
    if rich_val is None or isinstance(rich_val, str):
        return []
    out: list[str] = []
    for block in rich_val:
        if hasattr(block, "font") and block.font and block.font.b:
            t = block.text.strip()
            if t:
                out.append(t)
    return out


def clean_option(opt: str) -> str:
    opt = opt.strip().rstrip("·").strip()
    opt = re.sub(r"^[A-D]\.\s*", "", opt).strip()
    return opt


def match_bold_index(options: list[str], bolds: list[str]) -> int:
    """Find which option matches one of the bold runs from the sheet."""
    norm_bolds = [clean_option(b).lower() for b in bolds]
    for i, opt in enumerate(options):
        o = opt.lower()
        for nb in norm_bolds:
            if not nb:
                continue
            if o == nb or o in nb or nb in o:
                return i
    return -1


def parse_questions(raw_iq: str, bolds: list[str], code: str) -> list[dict]:
    """Parse Checkpoint / Check / Scene / Hook / Review questions from Learn.InteractiveQuestions."""
    text = raw_iq.strip()
    if not text:
        return []

    # Strip trailing "Fact sources: ..." notes (present in SCI01)
    text = re.sub(r"\nFact sources:.*$", "", text, flags=re.DOTALL | re.IGNORECASE).strip()
    # Strip header note "Updated questions (answers in bold)"
    text = re.sub(r"^Updated questions[^\n]*\n+", "", text, flags=re.IGNORECASE).strip()

    header_re = re.compile(
        r"(?:^|\n)(?=(?:Checkpoint\s+\d+|Check\s+\d+|Scene\s+\d+:|After\s+scene\s+\d+|Hook\s+Question|Review\s*:))",
        re.IGNORECASE,
    )
    blocks = [b.strip() for b in header_re.split(text) if b.strip()]

    questions: list[dict] = []
    for block in blocks:
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        if not lines:
            continue
        first = lines[0]

        kind = "checkpoint"
        after_scene: int | None = None

        m_after = re.search(r"after\s+scene\s+(\d+)", first, re.IGNORECASE)
        m_scene = re.match(r"^Scene\s+(\d+)\s*:\s*(.*)$", first, re.IGNORECASE)
        m_check = re.match(r"^Check\s+(\d+)\s*:\s*(.*)$", first, re.IGNORECASE)

        if re.match(r"^(Hook\s+Question|Review\s*:|After\s+scene\s+\d+\s*\(review\))", first, re.IGNORECASE):
            kind = "hook"
            after_scene = None
        elif m_after:
            after_scene = int(m_after.group(1))
        elif m_scene:
            after_scene = int(m_scene.group(1))
        elif m_check:
            after_scene = int(m_check.group(1))

        # Extract prompt and options
        # Case A: bullet options "- A. ..."
        opt_lines = [ln for ln in lines if re.match(r"^[-•]?\s*[A-D]\.\s+", ln)]
        # Case B: inline "A. ... · B. ... · C. ... · D. ..."
        inline_opt_line = next((ln for ln in lines if "· B." in ln or "· C." in ln), None)

        if inline_opt_line:
            parts = re.split(r"\s*·\s*(?=[A-D]\.)", inline_opt_line)
            options = [clean_option(p) for p in parts if p.strip()]
            prompt_lines = [ln for ln in lines if ln != inline_opt_line]
            # Strip leading "Check N: " / "Scene N: " / "Review: "
            prompt = re.sub(
                r"^(?:Check\s+\d+|Scene\s+\d+|Review)\s*:\s*",
                "",
                " ".join(prompt_lines),
                flags=re.IGNORECASE,
            )
            prompt = re.sub(r"\s*\(Answer:\s*[A-D]\)\s*", " ", prompt).strip()
        elif opt_lines:
            options = [clean_option(re.sub(r"^[-•]\s*", "", ln)) for ln in opt_lines]
            prompt_lines = [ln for ln in lines if ln not in opt_lines]
            # Drop pure header line like "Checkpoint 1 (after Scene 1)" or "Hook Question"
            if len(prompt_lines) >= 2 and re.match(
                r"^(?:Checkpoint\s+\d+|Hook\s+Question)", prompt_lines[0], re.IGNORECASE
            ):
                prompt_lines = prompt_lines[1:]
            prompt = " ".join(prompt_lines).strip()
        elif "Put the path of the sound in order" in block:
            # SCI01 final ordering review: 4 word blocks graded by exact order
            prompt = "Put the path of the sound in order:"
            blocks = ["bell", "lips", "tubing", "mouthpiece"]
            correct_order = ["lips", "mouthpiece", "tubing", "bell"]
            questions.append(
                {
                    "id": f"{code}-Q{len(questions) + 1}",
                    "kind": kind,
                    "type": "ordering",
                    "after_scene": after_scene,
                    "prompt": prompt,
                    "options": blocks,
                    "correct_order": correct_order,
                    "correct_index": None,
                    "explanation": "Correct order: Lips → mouthpiece → tubing → bell",
                }
            )
            continue
        else:
            continue

        correct_idx = match_bold_index(options, bolds)
        if correct_idx < 0:
            raise ValueError(f"{code}: could not match bold answer for prompt: {prompt!r}")

        questions.append(
            {
                "id": f"{code}-Q{len(questions) + 1}",
                "kind": kind,
                "type": "mcq",
                "after_scene": after_scene,
                "prompt": prompt,
                "options": options,
                "correct_index": correct_idx,
                "explanation": f"Correct answer: {options[correct_idx]}",
            }
        )
    return questions


def parse_concept_headword(raw: str) -> tuple[str, str]:
    """Split 'Hippocampus (n.)' -> ('Hippocampus', 'noun')."""
    s = raw.strip()
    m = re.match(r"^(.*?)\s*\(([^)]+)\)\s*$", s)
    if not m:
        return s, "term"
    word = m.group(1).strip()
    pos_raw = m.group(2).strip().lower().rstrip(".")
    pos_map = {
        "n": "noun",
        "v": "verb",
        "adj": "adjective",
        "adv": "adverb",
        "n. phr": "noun phrase",
        "v. phr": "verb phrase",
        "phr": "phrase",
        "n./v": "noun / verb",
    }
    return word, pos_map.get(pos_raw, pos_raw)


def map_diagrams_to_scenes(scenes: list[dict], vocab_rows: list[dict]) -> None:
    """Attach diagram_ref hints from Understand rows to their matching scene."""
    scene_diagrams: dict[int, list[str]] = {}
    for v in vocab_rows:
        ref = (v.get("diagram_ref") or "").strip()
        if not ref:
            continue
        m = re.match(r"^(\d+)\.\s*(.*)$", ref)
        if m:
            s_idx = int(m.group(1))
            desc = m.group(2).strip()
            scene_diagrams.setdefault(s_idx, [])
            if desc not in scene_diagrams[s_idx]:
                scene_diagrams[s_idx].append(desc)
    for sc in scenes:
        refs = scene_diagrams.get(sc["index"], [])
        sc["diagram_ref"] = " ".join(refs) if refs else f"Visual placeholder for {sc['title']}"


def derange_blocks(items: list[str]) -> list[str]:
    """Deterministically scramble Reorder blocks so options are not already in solved order."""
    n = len(items)
    if n <= 1:
        return list(items)
    if n == 3:
        return [items[1], items[2], items[0]]
    if n == 4:
        return [items[2], items[0], items[3], items[1]]
    # General deterministic derangement (rotate by 2 or 1)
    shift = 2 if n > 2 else 1
    return items[shift:] + items[:shift]


def parse_practise_rows(ws_practise) -> dict[str, list[dict]]:
    """
    Parse the 100 rows in `Practise` in exact sheet order (Q01 -> Q10 per passage).
    Columns:
      0: PassageCode
      1: QuestionID
      2: Category (Vocabulary | Comprehension)
      3: Type (MCQ | True/False | Gap-fill | Reorder | Comprehension)
      4: Prompt
      5: Options (pipe-separated)
      6: Answer
      7: Explanation / Feedback
    """
    by_code: dict[str, list[dict]] = {}
    for row in ws_practise.iter_rows(min_row=2, values_only=True):
        if not row or not row[0] or not row[1]:
            continue
        code = str(row[0]).strip()
        qid = str(row[1]).strip()
        category = str(row[2] or "Comprehension").strip()
        raw_type = str(row[3] or "").strip()
        prompt = str(row[4] or "").strip()
        raw_opts = row[5]
        raw_ans = row[6]
        explanation = str(row[7] or "").strip()

        if raw_type == "MCQ":
            options = [o.strip() for o in str(raw_opts or "").split("|") if o.strip()]
            ans_str = str(raw_ans or "").strip()
            try:
                correct_idx = next(i for i, o in enumerate(options) if o.lower() == ans_str.lower())
            except StopIteration as exc:
                raise ValueError(f"{qid}: MCQ answer {ans_str!r} not in options {options!r}") from exc
            q_obj = {
                "id": qid,
                "kind": "practice",
                "category": category,
                "type": "mcq",
                "after_scene": None,
                "prompt": prompt,
                "options": options,
                "correct_index": correct_idx,
                "points": 1,
                "explanation": explanation,
            }
        elif raw_type == "True/False":
            options = ["True", "False"]
            if isinstance(raw_ans, bool):
                ans_bool = raw_ans
            else:
                ans_bool = str(raw_ans or "").strip().lower() == "true"
            q_obj = {
                "id": qid,
                "kind": "practice",
                "category": category,
                "type": "true_false",
                "after_scene": None,
                "prompt": prompt,
                "options": options,
                "correct_index": 0 if ans_bool else 1,
                "points": 1,
                "explanation": explanation,
            }
        elif raw_type == "Gap-fill":
            ans_str = str(raw_ans or "").strip()
            if not ans_str:
                raise ValueError(f"{qid}: Gap-fill missing answer")
            q_obj = {
                "id": qid,
                "kind": "practice",
                "category": category,
                "type": "gap_fill",
                "after_scene": None,
                "prompt": prompt,
                "options": [],
                "correct_index": None,
                "correct_answer": ans_str,
                "points": 1,
                "explanation": explanation,
            }
        elif raw_type == "Reorder":
            correct_order = [a.strip() for a in str(raw_ans or "").split("|") if a.strip()]
            raw_blocks = [o.strip() for o in str(raw_opts or "").split("|") if o.strip()]
            options = derange_blocks(raw_blocks) if raw_blocks == correct_order else raw_blocks
            q_obj = {
                "id": qid,
                "kind": "practice",
                "category": category,
                "type": "ordering",
                "after_scene": None,
                "prompt": prompt,
                "options": options,
                "correct_order": correct_order,
                "correct_index": None,
                "points": 1,
                "explanation": explanation,
            }
        elif raw_type == "Comprehension":
            rubric = str(raw_ans or "").strip()
            if not rubric:
                raise ValueError(f"{qid}: Comprehension missing rubric in Answer column")
            q_obj = {
                "id": qid,
                "kind": "practice",
                "category": category,
                "type": "comprehension",
                "after_scene": None,
                "prompt": prompt,
                "options": [],
                "correct_index": None,
                "rubric": rubric,
                "points": 6,
                "explanation": explanation,
            }
        else:
            raise ValueError(f"{qid}: Unsupported Practise question type {raw_type!r}")

        by_code.setdefault(code, []).append(q_obj)
    return by_code


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", type=Path, default=None, help="Existing .xlsx export (skips gdrive export)")
    args = ap.parse_args()

    xlsx_path = args.file or DEFAULT_XLSX
    if args.file is None:
        subprocess.run(
            ["gdrive", "readonly", "export", SHEET_ID, str(xlsx_path), "--format", "xlsx"],
            check=True,
        )

    wb_val = openpyxl.load_workbook(xlsx_path, data_only=True)
    wb_rich = openpyxl.load_workbook(xlsx_path, rich_text=True, data_only=True)
    wb_link = openpyxl.load_workbook(xlsx_path, data_only=False)

    # 1. Understand tab -> concepts grouped by PassageCode
    ws_und = wb_val["Understand"]
    concepts_by_code: dict[str, list[dict]] = {}
    for row in ws_und.iter_rows(min_row=2, values_only=True):
        code = (row[0] or "").strip() if isinstance(row[0], str) else ""
        if not code or not row[3]:
            continue
        headword, pos = parse_concept_headword(str(row[3]))
        concepts_by_code.setdefault(code, []).append(
            {
                "concept_id": str(row[1] or "").strip(),
                "headword": headword,
                "part_of_speech": pos,
                "definition_en": str(row[4] or "").strip(),
                "definition_vi": str(row[5] or "").strip(),
                "diagram_ref": str(row[6] or "").strip(),
                "example_en": str(row[7] or "").strip().strip('"'),
            }
        )

    # 2. Practise tab -> 10-question practice tests grouped by PassageCode
    practise_by_code = parse_practise_rows(wb_val["Practise"]) if "Practise" in wb_val.sheetnames else {}

    # 3. Learn tab -> themes & lessons
    ws_learn_val = wb_val["Learn"]
    ws_learn_rich = wb_rich["Learn"]
    ws_learn_link = wb_link["Learn"]

    themes_seen: dict[str, dict] = {}
    lessons: list[dict] = []

    for r in range(2, ws_learn_val.max_row + 1):
        code = ws_learn_val.cell(r, 1).value
        if not code or not isinstance(code, str):
            continue
        code = code.strip()
        theme_title = str(ws_learn_val.cell(r, 3).value or "").strip()
        theme_slug = slugify(theme_title)
        if theme_slug not in themes_seen:
            themes_seen[theme_slug] = {
                "slug": theme_slug,
                "title": theme_title,
                "description": THEME_DESCRIPTIONS.get(theme_slug, ""),
                "sort_order": len(themes_seen) + 1,
            }

        heading = str(ws_learn_val.cell(r, 4).value or "").strip()
        body_text = str(ws_learn_val.cell(r, 5).value or "").strip()
        iq_plain = str(ws_learn_val.cell(r, 6).value or "").strip()
        iq_rich = ws_learn_rich.cell(r, 6).value
        bolds = extract_bold_strings(iq_rich)

        media_cell_val = str(ws_learn_val.cell(r, 7).value or "").strip()
        media_cell_link = ws_learn_link.cell(r, 7).hyperlink
        media_url = media_cell_link.target if media_cell_link else ""
        media_caption = str(ws_learn_val.cell(r, 8).value or "").strip() or media_cell_val

        scenes = parse_scenes(body_text)
        vocab = concepts_by_code.get(code, [])
        map_diagrams_to_scenes(scenes, vocab)
        questions = parse_questions(iq_plain, bolds, code)
        practice_questions = practise_by_code.get(code, [])

        # Build clean short spine title (first sentence of heading if long)
        short_title = heading.split(".")[0].strip() if "." in heading and len(heading) > 60 else heading
        lesson_slug = f"{code.lower()}-{slugify(short_title)[:48].rstrip('-')}"
        word_count = len(re.findall(r"[\w']+", body_text))

        lessons.append(
            {
                "passage_code": code,
                "slug": lesson_slug,
                "theme_slug": theme_slug,
                "title": heading,
                "short_title": short_title,
                "author": "English Across Subjects",
                "word_count": word_count,
                "body_markdown": body_text,
                "scenes": scenes,
                "cover_style": SPINE_PALETTE[len(lessons) % len(SPINE_PALETTE)],
                "media_url": media_url,
                "media_caption": media_caption,
                "source_note": f"Synced from Google Sheet MINDSHELF-MASTER_SHEET ({code}). Reference video: {media_url or media_caption}",
                "licence_note": "Lesson text adapted for English Across Subjects (CALLR). Verify licence & attribution before public release.",
                "published": True,
                "vocab": vocab,
                "questions": questions,
                "practice_questions": practice_questions,
            }
        )

    payload = {
        "sheet_id": SHEET_ID,
        "themes": list(themes_seen.values()),
        "lessons": lessons,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"✓ Synced {len(payload['themes'])} themes and {len(lessons)} lessons -> {OUT_PATH.relative_to(OUT_PATH.parent.parent)}")
    for l in lessons:
        print(
            f"  {l['passage_code']}  {l['theme_slug']:11}  {len(l['scenes'])} scenes  "
            f"{len(l['vocab'])} concepts  {len(l['questions'])} checks  "
            f"{len(l['practice_questions'])} practice Qs  {l['slug']}"
        )


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"✗ {exc}", file=sys.stderr)
        sys.exit(1)
