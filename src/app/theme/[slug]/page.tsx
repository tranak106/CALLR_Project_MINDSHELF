import Link from "next/link";
import { notFound } from "next/navigation";
import { getLessons, getThemeBySlug, getThemes } from "@/lib/catalog";
import { ThemeShelfClient } from "./ThemeShelfClient";

export function generateStaticParams() {
  return getThemes().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/theme/[slug]">) {
  const { slug } = await params;
  const theme = getThemeBySlug(slug);
  if (!theme) return { title: "Theme not found" };
  return {
    title: theme.title,
    description: theme.description || `Lessons in ${theme.title}.`,
  };
}

export default async function ThemePage({ params }: PageProps<"/theme/[slug]">) {
  const { slug } = await params;
  const theme = getThemeBySlug(slug);
  if (!theme) notFound();

  const lessons = getLessons(theme.slug);

  return (
    <div className="mx-auto max-w-4xl px-5 pt-12">
      <Link href="/" className="label hover:text-ink">
        ← Back to all shelves
      </Link>
      <p className="label mt-6">Theme shelf</p>
      <h1 className="mt-2 text-5xl">{theme.title}</h1>
      {theme.description ? (
        <p className="mt-3 max-w-[60ch] text-muted">{theme.description}</p>
      ) : null}

      <ThemeShelfClient theme={theme} lessons={lessons} />
    </div>
  );
}
