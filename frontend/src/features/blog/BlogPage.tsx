'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { pagesService } from '@/services/pages.service';
import type { Page } from '@/types';

/**
 * BlogPage — Fetches CMS pages with status=published.
 *
 * The backend Pages module doubles as a CMS; blog posts are stored
 * as Page entities. We filter client-side by convention (pages whose
 * slug starts with "blog-") or simply display all published pages.
 *
 * When the blog is not yet populated the page renders a "coming soon" state.
 */

function ArticleSkeleton() {
  return (
    <div className="animate-pulse rounded-xl bg-white shadow-sm border border-gray-100 overflow-hidden">
      <div className="h-48 bg-gray-200" />
      <div className="p-5 space-y-2">
        <div className="h-4 w-3/4 rounded bg-gray-200" />
        <div className="h-3 w-full rounded bg-gray-100" />
        <div className="h-3 w-2/3 rounded bg-gray-100" />
      </div>
    </div>
  );
}

function ArticleCard({ page }: { page: Page }) {
  const publishedDate = page.publishedAt
    ? new Date(page.publishedAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <article className="group rounded-xl bg-white shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200">
      {/* Placeholder cover */}
      <div className="flex h-48 items-center justify-center bg-gradient-to-br from-brand-50 to-blue-50">
        <span className="text-5xl opacity-30">📝</span>
      </div>
      <div className="p-5">
        {publishedDate && (
          <time className="mb-2 block text-xs text-gray-400">{publishedDate}</time>
        )}
        <h2 className="mb-2 text-lg font-semibold text-gray-900 group-hover:text-brand-600 transition-colors line-clamp-2">
          {page.title}
        </h2>
        {page.metaDescription && (
          <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed">{page.metaDescription}</p>
        )}
        <div className="mt-4">
          <Link
            href={`/blog/${page.slug}`}
            className="inline-flex items-center text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            Read more →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function BlogPage() {
  const [pages, setPages]     = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    pagesService.getAll(1, 12)
      .then((res) => {
        const list = Array.isArray(res) ? res : (res as { data?: Page[] }).data ?? [];
        // Only show published pages
        setPages(list.filter((p) => p.status === 'published'));
      })
      .catch(() => setPages([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Navbar />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-gray-900 to-brand-900 py-16 text-white">
        <div className="container-custom text-center">
          <h1 className="mb-3 text-4xl font-bold">Blog</h1>
          <p className="text-brand-200 max-w-xl mx-auto">
            Insights, tutorials, and updates from the INTAM SOLUTIONS engineering team.
          </p>
        </div>
      </section>

      {/* ── Content ────────────────────────────────────────────────────── */}
      <section className="bg-gray-50 py-16">
        <div className="container-custom">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <ArticleSkeleton key={i} />)}
            </div>
          ) : pages.length === 0 ? (
            /* ── Coming-soon state ─────────────────────────────────────── */
            <div className="mx-auto max-w-md py-20 text-center">
              <div className="mb-6 text-6xl">✍️</div>
              <h2 className="mb-3 text-2xl font-bold text-gray-900">Coming Soon</h2>
              <p className="mb-8 text-gray-600 leading-relaxed">
                Our engineering team is busy crafting articles on software architecture,
                TypeScript best practices, and lessons learned from the field.
                Check back soon!
              </p>
              <Link
                href="/contact"
                className="inline-block rounded-xl bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-700 transition-colors"
              >
                Get Notified
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {pages.map((p) => <ArticleCard key={p.id} page={p} />)}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}
