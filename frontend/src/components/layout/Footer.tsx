'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUp, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { pagesService } from '@/services/pages.service';
import { useHasPersistentShell } from './ShellContext';
import {
  DEFAULT_FOOTER_CONTENT,
  parseFooterContent,
  type FooterContentData,
} from '@/features/admin/AdminFooterPage';

const SOLUTIONS_LINKS = [
  { label: 'Products Catalog', href: '/products' },
  { label: 'Security & Surveillance', href: '/products?q=security' },
  { label: 'Smart Automation Systems', href: '/products?q=automation' },
  { label: 'Engineering & AMC Services', href: '/services' },
  { label: 'Delivered Projects', href: '/projects' },
];

export function Footer({ persistent = false }: { persistent?: boolean }) {
  const hasShell = useHasPersistentShell();
  const shouldSkipRender = hasShell && !persistent;

  const [content, setContent] = useState<FooterContentData>(DEFAULT_FOOTER_CONTENT);

  useEffect(() => {
    if (shouldSkipRender) return;
    if (typeof window !== 'undefined') {
      const cached = sessionStorage.getItem('intam_footer_cache');
      if (cached) {
        setContent(parseFooterContent(cached));
      }
    }
    pagesService
      .getAll(1, 50)
      .then(async (res) => {
        const list = Array.isArray(res) ? res : res?.data ?? [];
        const footerMeta = list.find((p) => p.slug === 'footer' && p.status === 'published');
        if (!footerMeta) return;
        const fullPage = await pagesService.getById(footerMeta.id);
        if (fullPage?.content) {
          setContent(parseFooterContent(fullPage.content));
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('intam_footer_cache', fullPage.content);
          }
        }
      })
      .catch(() => {
        // Keep default fallback when 'footer' CMS record is not yet seeded
      });
  }, [shouldSkipRender]);

  if (shouldSkipRender) {
    return null;
  }

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  return (
    <footer className="border-t border-footer-line bg-footer-ink text-footer-text text-[0.9375rem] leading-relaxed">
      {/* ── Viewfinder Contact Panel ─────────────────────────────────────── */}
      <div className="container-custom">
        <section
          aria-labelledby="footer-headline"
          className="footer-viewfinder mt-12 grid gap-8 px-6 py-8 md:grid-cols-[1.25fr_1fr] md:items-center md:gap-12 md:px-12 md:py-11"
        >
          <div>
            <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-brand-300">
              <ShieldCheck size={14} /> Enterprise Security &amp; Automation Partner
            </span>
            <h2
              id="footer-headline"
              className="text-[clamp(1.65rem,1.1rem+2.4vw,2.6rem)] font-bold leading-[1.12] tracking-[-0.02em] text-[#f4f7fb]"
            >
              <span className="block">{content.taglineLine1}</span>
              <span className="block text-brand-400">{content.taglineLine2}</span>
            </h2>
          </div>

          <div className="min-w-0">
            <p className="mb-3.5 flex items-center gap-2.5 text-sm font-semibold text-footer-muted">
              <span className="relative inline-block h-2 w-2 rounded-full bg-brand-500">
                <span className="animate-footer-pulse absolute inset-0 rounded-full bg-brand-500" />
              </span>
              {content.contactTitle}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              {content.phone && (
                <a
                  href={`tel:${content.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-brand-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
                >
                  <Phone size={16} />
                  Call {content.phone}
                </a>
              )}
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-footer-line bg-footer-ink/60 px-4 py-3 text-sm font-bold text-[#f4f7fb] transition hover:border-brand-400 hover:text-brand-300"
              >
                Request Consultation <ArrowRight size={15} />
              </Link>
            </div>

            <ul className="mt-4 flex flex-col gap-2 text-sm">
              {content.email && (
                <li className="flex items-start gap-2.5">
                  <Mail size={17} className="mt-0.5 shrink-0 text-brand-400" />
                  <a
                    href={`mailto:${content.email}`}
                    className="transition hover:text-[#f4f7fb] hover:underline hover:underline-offset-4"
                  >
                    {content.email}
                  </a>
                </li>
              )}
              {content.address && (
                <li className="flex items-start gap-2.5">
                  <MapPin size={17} className="mt-0.5 shrink-0 text-brand-400" />
                  <span>{content.address}</span>
                </li>
              )}
            </ul>
          </div>
        </section>
      </div>

      {/* ── Main Footer Columns (4 Columns) ──────────────────────────────── */}
      <div className="container-custom grid grid-cols-1 gap-x-8 gap-y-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        {/* 1. Brand Column */}
        <div className="min-w-0">
          <Link href="/" className="mb-4 inline-flex items-center gap-3">
            <svg
              className="h-10 w-10 shrink-0"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="48" height="48" rx="10" fill="#1e3a8a" />
              <path
                d="M24 8L10 14v10c0 8.4 5.9 16.3 14 18 8.1-1.7 14-9.6 14-18V14L24 8z"
                fill="#3b82f6"
              />
              <path
                d="M20 24l3 3 6-6"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="flex flex-col leading-tight">
              <span className="text-[1.05rem] font-extrabold tracking-[0.06em] text-[#f4f7fb]">
                {content.brandName}
              </span>
              <span className="text-[0.65rem] font-bold uppercase tracking-widest text-brand-400">
                Security &amp; Automation
              </span>
            </div>
          </Link>
          <p className="max-w-[34rem] text-sm text-footer-muted leading-relaxed">
            {content.brandDescription}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {content.socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={social.label}
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-footer-line bg-footer-panel text-xs font-bold text-footer-muted transition hover:border-brand-500 hover:bg-brand-600 hover:text-white"
              >
                {social.code}
              </a>
            ))}
          </div>
        </div>

        {/* 2. Quick Links */}
        <nav aria-label={content.quickLinksTitle} className="min-w-0">
          <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.14em] text-[#f4f7fb]">
            {content.quickLinksTitle}
          </h3>
          <ul className="flex flex-col gap-2.5 text-sm">
            {content.quickLinks.map((link, idx) => (
              <li key={`${link.href}-${idx}`}>
                <Link
                  href={link.href}
                  className="text-footer-muted transition hover:text-[#f4f7fb] hover:underline hover:underline-offset-4"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* 3. Products & Services */}
        <nav aria-label="Products & Services" className="min-w-0">
          <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.14em] text-[#f4f7fb]">
            Products &amp; Services
          </h3>
          <ul className="flex flex-col gap-2.5 text-sm">
            {SOLUTIONS_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-footer-muted transition hover:text-[#f4f7fb] hover:underline hover:underline-offset-4"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* 4. Company & Legal */}
        <nav aria-label={content.companyLinksTitle} className="min-w-0">
          <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.14em] text-[#f4f7fb]">
            {content.companyLinksTitle}
          </h3>
          <ul className="flex flex-col gap-2.5 text-sm">
            {content.companyLinks.map((link, idx) => (
              <li key={`${link.href}-${idx}`}>
                <Link
                  href={link.href}
                  className="text-footer-muted transition hover:text-[#f4f7fb] hover:underline hover:underline-offset-4"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* ── Bottom Bar ───────────────────────────────────────────────────── */}
      <div className="border-t border-footer-line bg-[#080d13]">
        <div className="container-custom flex flex-wrap items-center justify-between gap-4 py-5 text-[0.8125rem] text-footer-muted">
          <p>
            © {new Date().getFullYear()} {content.copyrightText}
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-footer-line bg-footer-panel px-3 py-1.5 text-xs font-bold text-footer-muted transition hover:border-brand-500 hover:text-[#f4f7fb]"
          >
            Back to top <ArrowUp size={13} />
          </button>
        </div>
      </div>
    </footer>
  );
}
