'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen, FileText, RotateCcw } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  Breadcrumbs,
  CTASection,
  parsePublicBlogContent,
  PublicErrorState,
  type PublicBlogContent,
} from '@/components/public';
import { pagesService } from '@/services/pages.service';
import type { Page } from '@/types';
import { EditorialBlogCard, EditorialBlogSkeleton } from './EditorialBlogCard';

const RESERVED_SLUGS = new Set(['about', 'footer']);
const CORE_CATEGORIES = [
  'Electronic Security',
  'Smart Automation',
  'Enterprise Software',
] as const;
const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface HydratedArticle {
  page: Page;
  parsed: PublicBlogContent;
}

export default function TechnicalBlogShowcase() {
  const prefersReducedMotion = useReducedMotion();
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const loadBlogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await pagesService.getAll(1, 50);
      const list = Array.isArray(res) ? res : (res as { data?: Page[] })?.data ?? [];
      const published = list.filter(
        (p) => p.status === 'published' && !RESERVED_SLUGS.has(p.slug),
      );

      // Hydrate full content when getById is available (since GET /pages projects list columns)
      if (published.length > 0 && typeof pagesService.getById === 'function') {
        const hydrated = await Promise.all(
          published.map((item) =>
            Promise.resolve(pagesService.getById(item.id)).catch(() => item),
          ),
        );
        setPages(hydrated.map((h, idx) => h ?? published[idx]));
      } else {
        setPages(published);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load blog articles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBlogs();
  }, [loadBlogs]);

  const articles: HydratedArticle[] = useMemo(
    () =>
      pages.map((page) => ({
        page,
        parsed: parsePublicBlogContent(page.content, page.metaDescription),
      })),
    [pages],
  );

  // Merge core INTAM categories with any dynamically derived categories from published CMS posts
  const categoryOptions = useMemo(() => {
    const derived = articles
      .map((a) => a.parsed.category?.trim())
      .filter((c): c is string => Boolean(c));
    return Array.from(new Set<string>([...CORE_CATEGORIES, ...derived]));
  }, [articles]);

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'all') return articles;
    const normalizedTarget = selectedCategory.toLowerCase();
    return articles.filter(
      (a) => a.parsed.category.trim().toLowerCase() === normalizedTarget,
    );
  }, [articles, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />

      <main className="min-h-[70vh] overflow-x-hidden">
        {/* ── 1. Compact Dark Navy Hero (#0B192C) ──────────────────────────── */}
        <section className="relative overflow-hidden border-b border-slate-800/60 bg-[#0B192C] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)',
              backgroundSize: '46px 46px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#60A5FA]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-96 rounded-full bg-[#2563EB]/20 blur-3xl"
          />

          <div className="container-custom relative z-10 py-10 sm:py-12 lg:py-14">
            <Breadcrumbs items={[{ label: 'Blog' }]} variant="dark" />

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
              className="max-w-3xl"
            >
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-[#93C5FD] backdrop-blur-sm">
                <BookOpen size={12} className="text-[#60A5FA]" aria-hidden="true" />
                Engineering Publications
              </span>

              <h1 className="text-3xl font-extrabold leading-[1.15] tracking-[-0.03em] text-white sm:text-4xl lg:text-[2.75rem]">
                INTAM Technical Journal &amp;{' '}
                <span className="text-[#60A5FA]">Blog</span>
              </h1>

              <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-[1.0625rem]">
                Practical insights, engineering guides, technology trends and innovative solutions.
              </p>
            </motion.div>
          </div>
        </section>

        {/* ── 2. Category Filters & Alternating Editorial Showcase ─────────── */}
        <section className="overflow-x-hidden py-10 sm:py-14 lg:py-16">
          <div className="container-custom">
            {loading ? (
              <EditorialBlogSkeleton count={3} />
            ) : error ? (
              <PublicErrorState message={error} onRetry={loadBlogs} />
            ) : articles.length === 0 ? (
              /* Empty State when no published blogs exist in CMS */
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                className="mx-auto max-w-lg rounded-2xl border border-dashed border-slate-300 bg-[#FFFFFF] p-10 text-center shadow-[0_6px_28px_-8px_rgba(11,25,44,0.06)] sm:p-12"
              >
                <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
                  <FileText size={30} aria-hidden="true" />
                </div>
                <h2 className="mb-2.5 text-2xl font-extrabold text-[#0F172A]">Coming Soon</h2>
                <p className="mb-7 text-sm leading-relaxed text-[#64748B]">
                  Our engineering team is preparing technical guides on electronic security,
                  smart building automation, and enterprise software architecture.
                </p>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.09em] text-white transition hover:bg-[#0B192C]"
                >
                  Get Notified <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </motion.div>
            ) : (
              <>
                {/* Responsive Category Filter Strip */}
                <div className="mb-8 border-b border-slate-200/80 pb-5 sm:mb-10">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <LayoutGroup id="blog-category-tabs">
                      <div
                        role="tablist"
                        aria-label="Filter blog articles by topic"
                        className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
                      >
                        {[
                          { label: 'All Topics', value: 'all' },
                          ...categoryOptions.map((cat) => ({ label: cat, value: cat })),
                        ].map((tab) => {
                          const isActive = selectedCategory === tab.value;
                          return (
                            <button
                              key={tab.value}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              onClick={() => setSelectedCategory(tab.value)}
                              className={`relative shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 ${
                                isActive
                                  ? 'text-white'
                                  : 'border border-slate-200/90 bg-[#FFFFFF] text-[#475569] hover:border-[#2563EB]/40 hover:text-[#0F172A]'
                              }`}
                            >
                              {isActive && (
                                <motion.span
                                  layoutId="blog-active-category-pill"
                                  transition={{
                                    duration: prefersReducedMotion ? 0 : 0.35,
                                    ease: EASE_OUT_EXPO,
                                  }}
                                  className="absolute inset-0 rounded-xl bg-[#2563EB] shadow-sm shadow-blue-600/25"
                                />
                              )}
                              <span className="relative z-10">{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </LayoutGroup>

                    <p className="text-xs font-medium text-[#64748B]">
                      Showing{' '}
                      <span className="font-bold text-[#0F172A]">{filteredArticles.length}</span>{' '}
                      {filteredArticles.length === 1 ? 'article' : 'articles'}
                    </p>
                  </div>
                </div>

                {/* Alternating Editorial Cards with AnimatePresence + Layout Motion */}
                <AnimatePresence mode="popLayout" initial={false}>
                  {filteredArticles.length === 0 ? (
                    <motion.div
                      key="empty-category-filter"
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                      className="rounded-2xl border border-dashed border-slate-300 bg-[#FFFFFF] p-10 text-center sm:p-12"
                    >
                      <p className="text-base font-bold text-[#0F172A]">
                        No published articles in &ldquo;{selectedCategory}&rdquo; yet
                      </p>
                      <p className="mt-1.5 text-sm text-[#64748B]">
                        Switch back to All Topics to browse available engineering guides.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0B192C]"
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                        View All Topics
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      layout={!prefersReducedMotion}
                      className="space-y-7 md:space-y-9 lg:space-y-11"
                    >
                      {filteredArticles.map(({ page, parsed }, index) => (
                        <EditorialBlogCard
                          key={page.id}
                          page={page}
                          parsed={parsed}
                          index={index}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>
        </section>

        {/* ── Technical Consultation CTA ───────────────────────────────────── */}
        <CTASection
          eyebrow="Engineering Guidance"
          title="Need Architecture Advice for Your Facility or Platform?"
          description="Connect with INTAM SOLUTIONS engineers to discuss electronic security planning, smart automation, or custom enterprise software."
          primaryLabel="Speak With an Engineer"
          primaryHref="/contact"
          secondaryLabel="Explore Projects"
          secondaryHref="/projects"
        />
      </main>

      <Footer />
    </div>
  );
}
