"use client";

import { useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import type { Lesson, LessonProgress } from "@/lib/types";
import { readLearnerState, subscribeLearnerState, type LearnerState } from "@/lib/learner-store";
import {
  LEVELS, STAMP_SETS, lessonStamp, readReflection, saveReflection, sendReflection, themeStamp,
  type EarnedLevel, type Reflection,
} from "@/lib/journal";
import { FlipBook, type FlipBookHandle } from "./FlipBook";
import wordData from "../../content/journal-words.json";
import styles from "./JourneyDiary.module.css";

const WORDS = wordData as Record<string, { ipa: string }>;
const EMPTY: LearnerState = { profile: null, progress: {}, savedWords: {} };
const NARROW = "(max-width: 759px)";

const subscribeNarrow = (cb: () => void) => {
  const m = window.matchMedia(NARROW);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

const noSubscribe = () => () => {};

function speak(text: string) {
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\s*\(.*\)/, ""));
  u.lang = "en-GB";
  u.rate = 0.85;
  window.speechSynthesis.speak(u);
}

const date = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

function Stamp({ theme, level, size }: { theme: string; level: EarnedLevel; size: number }) {
  const s = themeStamp(theme, level);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={s.src} alt={`${s.name} stamp, ${s.tier}`} width={size} height={size} />;
}

function Summary({ lessons, progress, name }: { lessons: Lesson[]; progress: Record<string, LessonProgress>; name: string }) {
  const levels = lessons.map((l) => lessonStamp(progress[l.passage_code]));
  return (
    <>
      <h3 className={styles.title}>{name}&rsquo;s journey</h3>
      <ul className={styles.counts}>
        {([1, 2, 3] as const).map((n) => (
          <li key={n}>
            {levels.filter((x) => x === n).length} {LEVELS[n].tier}
          </li>
        ))}
      </ul>
      <p className={styles.note}>{levels.filter(Boolean).length} of {lessons.length} lessons stamped.</p>
    </>
  );
}

/** Every theme's stamp set: one row per theme, one column per level. */
function Legend() {
  return (
    <table className={styles.legend}>
      <caption className="sr-only">Stamps and titles in each theme</caption>
      <thead>
        <tr>
          <td />
          {([1, 2, 3] as const).map((n) => (
            <th key={n} scope="col">{LEVELS[n].tier}<br />{LEVELS[n].range}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Object.entries(STAMP_SETS).map(([theme, set]) => (
          <tr key={theme} style={{ color: set.color }}>
            <th scope="row">{theme}</th>
            {([1, 2, 3] as const).map((n) => (
              <td key={n}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={themeStamp(theme, n).src} alt="" width={58} height={58} />
                {set.titles[n - 1]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PhotoPage({ lesson, progress }: { lesson: Lesson; progress?: LessonProgress }) {
  const level = lessonStamp(progress);
  const stamp = themeStamp(lesson.theme_slug, level);
  return (
    <>
      <p className={styles.kicker}>{lesson.theme_slug} · {lesson.passage_code}</p>
      <h3 className={styles.lessonTitle}>{lesson.title}</h3>
      <div className={styles.photo}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/journal/thumbnails/${lesson.passage_code}.jpg`} alt="" />
      </div>
      <div className={styles.result}>
        <div>
          {stamp && <p className={styles.earned} style={{ color: stamp.color }}>{stamp.name}</p>}
          <p>{progress?.quiz_score != null ? `Best ${progress.quiz_score}%` : "Not finished yet"}</p>
          {level > 0 && <p className={styles.note}>{date(progress?.mastered_at ?? progress?.stamp_date)}</p>}
          <a href={`/read/${lesson.slug}`}>Open lesson →</a>
        </div>
        {level !== 0 ? (
          <Stamp theme={lesson.theme_slug} level={level} size={120} />
        ) : (
          <div className={styles.noStamp}>
            No stamp yet
          </div>
        )}
      </div>
    </>
  );
}

const PROMPTS = ["One thing I learned", "Something I still find hard", "My sentence with a new word"];

function WordsPage({ lesson, learner, signedIn }: { lesson: Lesson; learner: string; signedIn: boolean }) {
  const [text, setText] = useState<Reflection>(() => readReflection(learner, lesson.passage_code));
  const dirty = useRef(false);
  const canSpeak = useSyncExternalStore(noSubscribe, () => "speechSynthesis" in window, () => false);

  return (
    <>
      <h3 className={styles.heading}>Words</h3>
      <ul className={styles.words}>
        {lesson.vocab.map((v) => (
          <li key={v.concept_id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/journal/words/${v.concept_id}.svg`} alt={v.definition_en} width={56} height={56} />
            <div>
              <strong>{v.headword}</strong>
              <span className={styles.ipa}>{WORDS[v.concept_id]?.ipa}</span>
              <span className={styles.meaning} lang="vi">{v.definition_vi.split(/[,;.]/)[0]}</span>
            </div>
            {canSpeak && (
              <button type="button" onClick={() => speak(v.headword)} aria-label={`Play ${v.headword}`}>
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                  <path d="M2 6h3l4-3v10l-4-3H2z" />
                  <path d="M11.5 5.5q2 2.5 0 5" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </li>
        ))}
      </ul>
      <h3 className={styles.heading}>Looking back</h3>
      {PROMPTS.map((label, i) => (
        <label key={label} className={styles.field}>
          {label}
          <input
            type="text"
            maxLength={500}
            value={text[i]}
            onChange={(e) => {
              const next: Reflection = [...text];
              next[i] = e.target.value;
              setText(next);
              dirty.current = true;
              saveReflection(learner, lesson.passage_code, next);
            }}
            onBlur={() => {
              if (!signedIn || !dirty.current) return;
              dirty.current = false;
              void sendReflection(learner, lesson.passage_code, text);
            }}
          />
        </label>
      ))}
    </>
  );
}

/** With `onClose` the book starts open, and closing it is left to the parent. */
export function JourneyDiary({ lessons, onClose }: { lessons: Lesson[]; onClose?: () => void }) {
  const state = useSyncExternalStore(subscribeLearnerState, readLearnerState, () => EMPTY);
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const [open, setOpen] = useState(Boolean(onClose));
  const [spread, setSpread] = useState(0);
  const flip = useRef<FlipBookHandle>(null);
  const root = useRef<HTMLDivElement>(null);
  const close = onClose ?? (() => setOpen(false));

  const signedIn = Boolean(state.profile);
  const learner = state.profile?.username ?? "guest";
  const name = state.profile?.username ?? "My";
  const stamped = lessons.filter((l) => lessonStamp(state.progress[l.passage_code])).length;

  const spreads: [ReactNode, ReactNode][] = [
    [<Summary key="s" lessons={lessons} progress={state.progress} name={state.profile?.username ?? "My"} />, <Legend key="l" />],
    ...lessons.map((l): [ReactNode, ReactNode] => [
      <PhotoPage key={l.passage_code} lesson={l} progress={state.progress[l.passage_code]} />,
      <WordsPage key={`${learner}-${l.passage_code}`} lesson={l} learner={learner} signedIn={signedIn} />,
    ]),
  ];
  const last = spreads.length - 1;
  const go = (step: number) => {
    window.speechSynthesis?.cancel();
    if (!narrow) flip.current?.turn(step > 0 ? 1 : -1);
    else {
      setSpread((s) => Math.min(last, Math.max(0, s + step)));
      root.current?.closest("dialog")?.scrollTo(0, 0);
    }
  };

  /** Click the right half of the book to go forward, the left half to go back. */
  const clickToTurn = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element;
    // Only paper turns: the corners handle themselves, and controls keep their own clicks.
    if (!target.closest(`.${styles.page}`) || target.closest("a, button, input, label")) return;
    if (window.getSelection()?.isCollapsed === false) return;
    const box = e.currentTarget.getBoundingClientRect();
    go(e.clientX > box.left + box.width / 2 ? 1 : -1);
  };

  if (!open) {
    return (
      <button type="button" className={styles.cover} onClick={() => setOpen(true)}>
        <span className={styles.plate}>
          <span>{name === "My" ? "My journey" : `${name}’s journey`}</span>
          <small>{stamped} {stamped === 1 ? "stamp" : "stamps"}</small>
        </span>
        <span className={styles.hint}>tap to open</span>
      </button>
    );
  }

  return (
    <div
      ref={root}
      // Focusable, so the arrow keys still work after a click on the paper.
      tabIndex={-1}
      className={styles.reader}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
        if (e.target instanceof HTMLInputElement) return;
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div onClick={clickToTurn}>
        {narrow ? (
          <div key={spread} className={styles.stack}>
            <div className={`${styles.page} ${styles.single}`}>{spreads[spread][0]}</div>
            <div className={`${styles.page} ${styles.single}`}>{spreads[spread][1]}</div>
          </div>
        ) : (
          <FlipBook ref={flip} spreads={spreads} spread={spread} onSpread={setSpread} />
        )}
      </div>
      <div className={styles.controls}>
        <button type="button" onClick={() => go(-1)} disabled={spread === 0} aria-label="Previous page">← back</button>
        <button type="button" onClick={close}>close</button>
        <button type="button" onClick={() => go(1)} disabled={spread === last} aria-label="Next page">next →</button>
      </div>
      <p className="sr-only" aria-live="polite">{spread === 0 ? "Summary" : lessons[spread - 1].short_title}</p>
    </div>
  );
}
