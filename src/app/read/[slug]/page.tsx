import Link from "next/link";
import { notFound } from "next/navigation";
import { getLessonBySlug, getLessons, getThemeBySlug } from "@/lib/catalog";
import { LessonPlayer } from "@/components/LessonPlayer";

export function generateStaticParams() {
  return getLessons().map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: PageProps<"/read/[slug]">) {
  const { slug } = await params;
  const lesson = getLessonBySlug(slug);
  if (!lesson) return { title: "Lesson not found" };
  return {
    title: lesson.short_title,
    description: lesson.title,
  };
}

export default async function ReadLessonPage({ params }: PageProps<"/read/[slug]">) {
  const { slug } = await params;
  const lesson = getLessonBySlug(slug);
  if (!lesson) notFound();

  const theme = getThemeBySlug(lesson.theme_slug);

  return (
    <div className="mx-auto max-w-4xl px-5 pt-10">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2">
        <Link href="/" className="label hover:text-ink">
          Library
        </Link>
        <span className="label" aria-hidden="true">/</span>
        {theme ? (
          <Link href={`/theme/${theme.slug}`} className="label hover:text-ink">
            {theme.title}
          </Link>
        ) : null}
        <span className="label" aria-hidden="true">/</span>
        <span className="label text-ink">{lesson.passage_code}</span>
      </nav>

      <header className="mt-5">
        <p className="label">
          {theme?.title ?? lesson.theme_slug} · {lesson.scenes.length} scenes · {lesson.word_count} words ·{" "}
          {lesson.vocab.length} concepts
        </p>
        <h1 className="mt-2.5 text-4xl sm:text-5xl leading-tight">{lesson.title}</h1>
      </header>

      <LessonPlayer lesson={lesson} />

      {/* Editorial source & licence note */}
      <aside className="mt-12 border-t hairline pt-6 space-y-2 text-xs text-muted">
        <p>
          <span className="label mr-2">Source</span>
          {lesson.source_note}
        </p>
        {lesson.media_url ? (
          <p>
            <span className="label mr-2">Reference video</span>
            <a
              href={lesson.media_url}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-ink"
            >
              {lesson.media_caption || lesson.media_url}
            </a>
          </p>
        ) : null}
        <p>
          <span className="label mr-2">Licence</span>
          {lesson.licence_note}
        </p>
      </aside>
    </div>
  );
}
