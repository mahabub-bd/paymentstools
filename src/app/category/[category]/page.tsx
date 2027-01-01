import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BrandLogo } from '../../../components/BrandLogo';
import { TOOL_CATEGORIES } from '../../../data';
import {
  buildCategoryJsonLd,
  buildCategoryMetadata,
  CATEGORY_SEO,
  getToolsByCategory,
  isCategoryId,
  type CategoryId,
} from '../../../lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return (Object.keys(TOOL_CATEGORIES) as CategoryId[]).map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  if (!isCategoryId(category)) {
    return { title: 'Category Not Found', robots: { index: false, follow: false } };
  }
  return buildCategoryMetadata(category);
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!isCategoryId(category)) {
    notFound();
  }

  const catMeta = TOOL_CATEGORIES[category];
  const catSeo = CATEGORY_SEO[category];
  const tools = getToolsByCategory(category);
  const siblingCategories = (Object.keys(TOOL_CATEGORIES) as CategoryId[]).filter(
    (id) => id !== category
  );
  const jsonLd = buildCategoryJsonLd(category);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex h-14 w-full max-w-400 items-center justify-between gap-3 px-3 sm:px-6 lg:px-8 xl:px-10">
          <Link href="/" className="flex items-center">
            <BrandLogo className="h-7 w-auto" />
          </Link>

          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-400">
            <Link href="/" className="hover:text-slate-900 dark:hover:text-white">
              Home
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-white">{catMeta.label}</span>
          </nav>

          <Link
            href={`/app/${tools[0]?.id || 'bitmap'}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-blue-600 px-3.5 text-xs font-bold text-white hover:bg-blue-700"
          >
            Open Workbench
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-400 flex-1 px-3 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
            <span>{catMeta.label}</span>
            <span className="text-slate-300 dark:text-zinc-700">·</span>
            <span>{tools.length} Free Browser Tools</span>
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            {catSeo.headline}
          </h1>
          <p className="mt-3 max-w-4xl text-sm sm:text-base leading-relaxed text-slate-600 dark:text-zinc-300">
            {catSeo.intro}
          </p>
        </div>

        <section aria-label={`${catMeta.label} tools list`}>
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
            All {catMeta.label} Utilities ({tools.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {tools.map((tool) => (
              <Link
                key={tool.id}
                href={`/app/${tool.id}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-blue-600"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-950 group-hover:text-blue-600 dark:text-white dark:group-hover:text-cyan-400">
                      {tool.label}
                    </h3>
                    {tool.group && (
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {tool.group}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                    {tool.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-blue-600 dark:text-cyan-400">
                  <span>Launch tool</span>
                  <span aria-hidden="true">→</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-10 border-t border-slate-200 pt-6 dark:border-zinc-800">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Explore Other Tool Categories
          </h2>
          <div className="flex flex-wrap gap-2">
            {siblingCategories.map((catId) => (
              <Link
                key={catId}
                href={`/category/${catId}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-cyan-500 dark:hover:text-cyan-400"
              >
                {TOOL_CATEGORIES[catId].label}
                <span className="font-mono text-[10px] text-slate-400">
                  ({getToolsByCategory(catId).length})
                </span>
              </Link>
            ))}
            <Link
              href="/"
              className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              ← All 53 Tools
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
