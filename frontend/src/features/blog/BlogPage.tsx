'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Clock,
  FileText,
  Search,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  AnimatedVideoBanner,
  BlogCard,
  CTASection,
  parsePublicBlogContent,
  PublicLoadingGrid,
  resolveImageUrl,
  ResponsiveGrid,
  SectionHeader,
} from '@/components/public';
import { pagesService } from '@/services/pages.service';
import type { Page } from '@/types';

const RESERVED_SLUGS = new Set(['about', 'footer']);

export default function BlogPage() {
  const [pages, setPages]               = useState<Page[]>([]);
  const [loading, setLoading]           = useState(true);
  const [selectedCategory, setCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm]     = useState<string>('');

  useEffect(() => {
    pagesService
      .getAll(1, 24)
      .then(async (res) => {
        const list = Array.isArray(res) ? res : (res as { data?: Page[] })?.data ?? [];
        const published = list.filter(
          (p) => p.status === 'published' && !RESERVED_SLUGS.has(p.slug),
        );

        // Hydrate full content when getById is available so categories/images/excerpts display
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
      })
      .catch(() => setPages([]))
      .finally(() => setLoading(false));
  }, []);

  const categories = Array.from(
    new Set(
      pages
        .map((p) => parsePublicBlogContent(p.content, p.metaDescription).category)
        .filter(Boolean),
    ),
  );

  const filteredPages = pages.filter((p) => {
    const parsed = parsePublicBlogContent(p.content, p.metaDescription);
    if (selectedCategory !== 'all' && parsed.category !== selectedCategory) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        parsed.excerpt.toLowerCase().includes(q) ||
        parsed.category.toLowerCase().includes(q) ||
        parsed.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const featuredArticle =
    selectedCategory === 'all' && !searchTerm.trim() && filteredPages.length > 0
      ? filteredPages[0]
      : null;
  const featuredParsed = featuredArticle
    ? parsePublicBlogContent(featuredArticle.content, featuredArticle.metaDescription)
    : null;

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-ink">
      <Navbar />

      <main className="min-h-[70vh] overflow-x-hidden">
        <AnimatedVideoBanner
          breadcrumbs={[{ label: 'Blogs' }]}
          eyebrow="Insights & Engineering Guides"
          title="INTAM Technical"
          highlight="Journal & Blog"
          subtitle="Practical checklists, site security planning standards, smart automation architectures, and software engineering insights."
          videoSrc="https://assets.mixkit.co/videos/preview/mixkit-futuristic-hud-interface-screen-31637-large.mp4"
        />

        {/* ── Featured Article Spotlight (Editorial Lens Blur-Focus Reveal) ── */}
        {!loading && featuredArticle && featuredParsed && (
          <section className="overflow-x-hidden border-b border-slate-200 bg-white py-12">
            <div className="container-custom">
              <motion.article
                initial={{ opacity: 0, scale: 0.97, filter: 'blur(8px)' }}
                whileInView={{
                  opacity: 1,
                  scale: 1,
                  filter: 'blur(0px)',
                  transitionEnd: { filter: 'none' },
                }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="grid items-center gap-8 overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-card lg:grid-cols-[1.05fr_1fr] lg:p-8"
              >
                <Link
                  href={`/blog/${featuredArticle.slug}`}
                  className="relative block h-64 overflow-hidden rounded-xl bg-navy-deep sm:h-72"
                >
                  {resolveImageUrl(featuredParsed.featuredImage) ? (
                    <img
                      src={resolveImageUrl(featuredParsed.featuredImage)!}
                      alt={featuredArticle.title}
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b1730] via-[#132a52] to-[#1e40af] text-white">
                      <FileText size={38} className="text-brand-300" />
                      <span className="text-xs font-extrabold uppercase tracking-widest text-brand-200">
                        Featured Article
                      </span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">
                    <Sparkles size={12} /> Featured Insight
                  </span>
                </Link>

                <div>
                  <div className="mb-2.5 flex flex-wrap items-center gap-3 text-xs font-bold text-[#526078]">
                    <span className="rounded-full bg-brand-50 px-3 py-1 text-brand-700">
                      {featuredParsed.category}
                    </span>
                    {featuredArticle.publishedAt && (
                      <time className="inline-flex items-center gap-1">
                        <Calendar size={13} className="text-brand-600" />
                        {new Date(featuredArticle.publishedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </time>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} className="text-brand-600" />
                      {featuredParsed.readTime}
                    </span>
                  </div>

                  <h2 className="text-[clamp(1.5rem,2.8vw,2.1rem)] font-extrabold leading-tight text-navy-ink">
                    <Link
                      href={`/blog/${featuredArticle.slug}`}
                      className="transition hover:text-brand-600"
                    >
                      {featuredArticle.title}
                    </Link>
                  </h2>

                  {featuredParsed.excerpt && (
                    <p className="mt-3 text-sm leading-relaxed text-[#44546d] line-clamp-3">
                      {featuredParsed.excerpt}
                    </p>
                  )}

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#e5edf8] pt-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-ink">
                      <UserIcon size={14} className="text-brand-600" />
                      {featuredParsed.author}
                    </span>
                    <Link
                      href={`/blog/${featuredArticle.slug}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
                    >
                      Read Full Article <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </motion.article>
            </div>
          </section>
        )}

        {/* ── Articles Listing & Filters (Editorial Blur-to-Crisp Diagonal Wave) ── */}
        <section className="overflow-x-hidden py-16">
          <div className="container-custom">
            {loading ? (
              <PublicLoadingGrid count={6} cols={3} />
            ) : pages.length === 0 ? (
              <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-[#c3d3ea] bg-white p-12 text-center shadow-card">
                <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-surface-sky text-brand-600">
                  <FileText size={30} />
                </div>
                <h2 className="mb-3 text-2xl font-extrabold text-navy-ink">Coming Soon</h2>
                <p className="mb-7 text-sm leading-relaxed text-[#44546d]">
                  Our engineering team is crafting articles on electronic security planning, smart
                  building automation, and enterprise software architecture. Check back soon!
                </p>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 py-3 text-xs font-extrabold text-white transition hover:-translate-y-0.5 hover:bg-brand-700"
                >
                  Get Notified <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <>
                <SectionHeader
                  kicker="Editorial Archive"
                  title="All Articles & Technical Guides"
                  description="Browse articles by engineering discipline or search specific security and automation topics."
                />

                {/* Category Filter Pills */}
                <div className="mb-8 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCategory('all')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                      selectedCategory === 'all'
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700'
                    }`}
                  >
                    All Topics ({pages.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                        selectedCategory === cat
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {filteredPages.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#c3d3ea] bg-white p-12 text-center">
                    <p className="text-sm font-semibold text-navy-ink">
                      No articles match your current filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('all');
                        setSearchTerm('');
                      }}
                      className="mt-4 rounded-lg bg-brand-50 px-4 py-2 text-xs font-extrabold text-brand-700 hover:bg-brand-100"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <ResponsiveGrid cols={3}>
                    {filteredPages.map((p, index) => {
                      const diagonalDelay =
                        (index % 3) * 0.11 + Math.floor(index / 3) * 0.08;
                      return (
                        <motion.div
                          key={`${selectedCategory}-${p.id}`}
                          initial={{ y: 36, opacity: 0, filter: 'blur(6px)' }}
                          whileInView={{
                            y: 0,
                            opacity: 1,
                            filter: 'blur(0px)',
                            transitionEnd: { filter: 'none' },
                          }}
                          whileHover={{ y: -5, transition: { duration: 0.2 } }}
                          viewport={{ once: true, amount: 0.15 }}
                          transition={{
                            duration: 0.56,
                            delay: diagonalDelay,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="flex h-full"
                        >
                          <BlogCard page={p} />
                        </motion.div>
                      );
                    })}
                  </ResponsiveGrid>
                )}
              </>
            )}
          </div>
        </section>

        <CTASection
          eyebrow="Need Custom Site Advice?"
          title="Turn Technical Insights Into a Real Site Plan"
          description="Speak directly with INTAM SOLUTIONS engineers to evaluate surveillance, access control, or custom software for your property."
          primaryLabel="Book a Consultation"
          primaryHref="/contact"
        />
      </main>

      <Footer />
    </div>
  );
}
