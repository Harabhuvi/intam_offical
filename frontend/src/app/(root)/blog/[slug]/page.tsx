'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, Clock, Tag, User as UserIcon } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  Breadcrumbs,
  CTASection,
  parsePublicBlogContent,
  PublicErrorState,
  resolveImageUrl,
} from '@/components/public';
import { pagesService } from '@/services/pages.service';
import type { Page } from '@/types';

export default function BlogDetailPage() {
  const params = useParams();
  const slug = typeof params?.slug === 'string' ? params.slug : '';

  const [post, setPost]       = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    pagesService
      .getBySlug(slug)
      .then((res) => setPost(res))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const parsed = parsePublicBlogContent(post?.content, post?.metaDescription);

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-ink">
      <Navbar />

      <main>
        {/* ── Editorial Header Surface ───────────────────────────────────── */}
        <section className="info-hero-surface mt-2">
          <div className="container-custom relative z-10 max-w-4xl py-12 lg:py-16">
            <Breadcrumbs
              items={[
                { label: 'Blogs', href: '/blog' },
                { label: post?.title ?? 'Article' },
              ]}
              variant="dark"
            />

            <Link
              href="/blog"
              className="mb-5 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-300 transition hover:text-white"
            >
              <ArrowLeft size={14} /> Back to All Articles
            </Link>

            {post && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mb-3 flex flex-wrap items-center gap-3 text-xs font-bold text-brand-200">
                  <span className="rounded-full bg-brand-600 px-3 py-1 text-white">
                    {parsed.category}
                  </span>
                  {post.publishedAt && (
                    <time className="inline-flex items-center gap-1">
                      <Calendar size={13} />
                      {new Date(post.publishedAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </time>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} />
                    {parsed.readTime}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <UserIcon size={13} />
                    {parsed.author}
                  </span>
                </div>

                <h1 className="text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold leading-[1.12] tracking-[-0.025em] text-white">
                  {post.title}
                </h1>

                {post.metaDescription && (
                  <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#c9d7ee]">
                    {post.metaDescription}
                  </p>
                )}
              </motion.div>
            )}
          </div>
        </section>

        {/* ── Editorial Body ─────────────────────────────────────────────── */}
        <section className="container-custom max-w-4xl py-12 lg:py-16">
          {loading ? (
            <div className="space-y-4 rounded-2xl bg-white p-8 shadow-card animate-pulse">
              <div className="h-64 w-full rounded-xl bg-slate-200" />
              <div className="h-5 w-2/3 rounded bg-slate-200" />
              <div className="h-4 w-full rounded bg-slate-100" />
              <div className="h-4 w-5/6 rounded bg-slate-100" />
            </div>
          ) : error || !post ? (
            <PublicErrorState
              message={error ?? 'The requested article could not be found.'}
            />
          ) : (
            <motion.article
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-2xl border border-[#dce6f5] bg-white shadow-card"
            >
              {resolveImageUrl(parsed.featuredImage) && (
                <img
                  src={resolveImageUrl(parsed.featuredImage)!}
                  alt={post.title}
                  className="max-h-[440px] w-full object-cover"
                />
              )}

              <div className="p-7 sm:p-10 lg:p-12">
                <div className="prose prose-slate max-w-none whitespace-pre-wrap text-[1.02rem] leading-[1.85] text-[#2c3b52]">
                  {parsed.body}
                </div>

                {parsed.tags.length > 0 && (
                  <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-[#e8eef7] pt-6">
                    <span className="mr-1 text-xs font-extrabold uppercase tracking-wider text-[#64748b]">
                      Topics:
                    </span>
                    {parsed.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-md border border-[#dbe6f6] bg-[#f6f9fe] px-2.5 py-1 text-xs font-bold text-[#35508a]"
                      >
                        <Tag size={11} />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-8 flex items-center justify-between border-t border-[#e8eef7] pt-6">
                  <Link
                    href="/blog"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-600 hover:underline"
                  >
                    <ArrowLeft size={14} /> Back to Blog
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
                  >
                    Discuss This Topic With Us
                  </Link>
                </div>
              </div>
            </motion.article>
          )}
        </section>

        <CTASection
          eyebrow="Engineering Consultation"
          title="Planning a Security or Automation Upgrade?"
          description="Connect with INTAM SOLUTIONS for tailored hardware recommendations, structured installation, and software integration."
          primaryLabel="Contact Our Team"
          primaryHref="/contact"
        />
      </main>

      <Footer />
    </div>
  );
}
