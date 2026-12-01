'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Layers,
  Lock,
  Minus,
  Monitor,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { resolveImageUrl } from '@/components/public';
import type { Product } from '@/types';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Known engineering, networking, security, and software tokens to extract
 * strictly when present inside a product's own text fields.
 */
const TECH_KEYWORDS = [
  '4K Ultra-HD',
  'ColorVu',
  '130 dB True WDR',
  'WDR',
  'H.265+',
  'RAID',
  'IP67',
  'IK10',
  'OSDP v2',
  'RS-485',
  'Wiegand',
  'TCP/IP',
  'Wi-Fi',
  'Mifare DESFire',
  'RFID',
  'UHF',
  'ANPR',
  'PoE++',
  'PoE+',
  'IEEE 802.3bt',
  'SNMP v3',
  'RSTP',
  'NestJS',
  'Next.js',
  'PostgreSQL',
  'RBAC',
  'REST API',
  'API',
  'MQTT',
  'IoT',
  'Biometric',
  'AI',
  'NVR',
  'Cloud',
];

function extractProductTechnologies(product: Product): string[] {
  const corpus = [
    product.name,
    product.shortDescription ?? '',
    product.description ?? '',
    ...(Array.isArray(product.features) ? product.features : []),
  ].join(' ');

  if (!corpus.trim()) return [];

  const matched: string[] = [];
  for (const token of TECH_KEYWORDS) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i');
    if (regex.test(corpus) && !matched.includes(token)) {
      matched.push(token);
    }
    if (matched.length >= 8) break;
  }
  return matched;
}

function extractBenefitsParagraphs(product: Product): string[] {
  const paragraphs = (product.description ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length > 1) {
    return paragraphs.slice(1);
  }

  const features = Array.isArray(product.features) ? product.features : [];
  if (features.length > 3) {
    return features.slice(Math.ceil(features.length / 2));
  }

  return [];
}

function inferCategoryLabel(product: Product): string {
  const text = `${product.name} ${product.slug ?? ''}`.toLowerCase();
  if (text.includes('commandhub') || text.includes('platform') || text.includes('software')) {
    return 'Unified Software Platform';
  }
  if (text.includes('vision') || text.includes('cctv') || text.includes('nvr') || text.includes('camera')) {
    return 'Intelligent Surveillance Suite';
  }
  if (text.includes('biogate') || text.includes('face') || text.includes('palm') || text.includes('access')) {
    return 'Biometric Access System';
  }
  if (text.includes('poe') || text.includes('switch') || text.includes('network')) {
    return 'Enterprise Network Infrastructure';
  }
  if (text.includes('gate') || text.includes('barrier') || text.includes('automation')) {
    return 'Smart Perimeter Automation';
  }
  if (text.includes('fire') || text.includes('alarm') || text.includes('intrusion')) {
    return 'Safety & Intrusion System';
  }
  return 'Enterprise Solution';
}

interface AccordionEntry {
  id: string;
  title: string;
  content: React.ReactNode;
}

export interface ProductShowcaseSectionProps {
  product: Product;
  index: number;
  onViewDetails: (product: Product) => void;
}

/**
 * Full-width 3-area SaaS/Enterprise Product Showcase Section:
 * - Left / Outer: Product Info (category, bold title, description, highlights, CTAs)
 * - Center: Desktop Browser Frame + Companion Smartphone Mockup + Floating Indicators
 * - Right / Opposite: Interactive Plus/Minus Accordion (Overview, Key Features, Technologies, Benefits)
 * Alternates layout emphasis and section background cleanly by index.
 */
export function ProductShowcaseSection({
  product,
  index,
  onViewDetails,
}: ProductShowcaseSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(media.matches);
    sync();
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', sync);
      return () => media.removeEventListener('change', sync);
    }
    media.addListener(sync);
    return () => media.removeListener(sync);
  }, []);

  useEffect(() => {
    setImageError(false);
  }, [product.imageUrl]);

  const isReversed = index % 2 === 1;
  const resolvedImage = !imageError ? resolveImageUrl(product.imageUrl) : null;
  const features = useMemo(
    () => (Array.isArray(product.features) ? product.features.filter(Boolean) : []),
    [product.features],
  );
  const technologies = useMemo(() => extractProductTechnologies(product), [product]);
  const benefitItems = useMemo(() => extractBenefitsParagraphs(product), [product]);
  const categoryLabel = useMemo(() => inferCategoryLabel(product), [product]);

  const overviewText = useMemo(() => {
    if (product.description?.trim()) {
      return product.description.split(/\n\s*\n/)[0].trim();
    }
    return product.shortDescription?.trim() ?? '';
  }, [product.description, product.shortDescription]);

  const accordionEntries: AccordionEntry[] = useMemo(() => {
    const entries: AccordionEntry[] = [];

    if (overviewText) {
      entries.push({
        id: 'overview',
        title: 'Overview',
        content: (
          <p className="text-[0.86rem] leading-[1.68] text-[#475569]">{overviewText}</p>
        ),
      });
    }

    if (features.length > 0) {
      entries.push({
        id: 'features',
        title: 'Key Features',
        content: (
          <ul className="space-y-2">
            {features.map((feat, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-[0.83rem] leading-[1.55] text-[#334155]"
              >
                <CheckCircle2
                  size={14}
                  className="mt-0.5 shrink-0 text-[#2563EB]"
                  aria-hidden="true"
                />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        ),
      });
    }

    if (technologies.length > 0) {
      entries.push({
        id: 'technologies',
        title: 'Technologies',
        content: (
          <div className="flex flex-wrap gap-1.5">
            {technologies.map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-blue-200/80 bg-[#EFF6FF] px-2.5 py-1 text-[0.73rem] font-semibold text-[#1D4ED8]"
              >
                {tech}
              </span>
            ))}
          </div>
        ),
      });
    }

    if (benefitItems.length > 0) {
      entries.push({
        id: 'benefits',
        title: 'Benefits',
        content:
          benefitItems.length === 1 ? (
            <p className="text-[0.85rem] leading-[1.66] text-[#475569]">{benefitItems[0]}</p>
          ) : (
            <ul className="space-y-2">
              {benefitItems.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-[0.83rem] leading-[1.55] text-[#334155]"
                >
                  <Sparkles
                    size={13}
                    className="mt-1 shrink-0 text-[#2563EB]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ),
      });
    }

    return entries;
  }, [overviewText, features, technologies, benefitItems]);

  const [openAccordionId, setOpenAccordionId] = useState<string>(() => 'overview');

  useEffect(() => {
    if (
      accordionEntries.length > 0 &&
      !accordionEntries.some((entry) => entry.id === openAccordionId)
    ) {
      setOpenAccordionId(accordionEntries[0].id);
    }
  }, [accordionEntries, openAccordionId]);

  const sectionBgClass =
    index % 3 === 0
      ? 'bg-[#FFFFFF]'
      : index % 3 === 1
        ? 'bg-[#F2F7FF]'
        : 'bg-[#F8FAFC]';

  const demoHref = `/contact?product=${encodeURIComponent(product.slug || product.name)}`;
  const sectionNumber = String(index + 1).padStart(2, '0');
  const highlights = features.slice(0, 2);

  const sideOffset = prefersReducedMotion || isMobile ? 0 : 28;

  return (
    <section
      id={product.slug ? `product-${product.slug}` : undefined}
      aria-labelledby={`product-heading-${product.id}`}
      className={`relative overflow-hidden border-b border-slate-200/80 py-14 sm:py-18 lg:py-24 ${sectionBgClass}`}
    >
      {/* Subtle ambient background accent */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full blur-3xl ${
          isReversed
            ? '-left-40 bg-[#2563EB]/[0.06]'
            : '-right-40 bg-[#2563EB]/[0.06]'
        }`}
      />

      <div className="container-custom relative z-10">
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.35fr)_minmax(0,0.95fr)] lg:gap-8 xl:gap-12">
          {/* ── Area 1: Product Information ──────────────────────────────── */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1, x: 0, y: 0 }
                : {
                    opacity: 0,
                    x: isReversed ? sideOffset : -sideOffset,
                    y: isMobile ? 18 : 0,
                  }
            }
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.58, ease: EASE_OUT_EXPO }}
            className={`order-1 ${
              isReversed ? 'md:order-2 lg:order-3' : 'md:order-1 lg:order-1'
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex h-6 items-center rounded-md bg-[#0F172A] px-2 text-[0.68rem] font-extrabold tracking-wider text-[#60A5FA]">
                {sectionNumber}
              </span>
              <span className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#2563EB]">
                {categoryLabel}
              </span>
            </div>

            <h3
              id={`product-heading-${product.id}`}
              className="text-2xl font-extrabold leading-[1.16] tracking-[-0.03em] text-[#0F172A] sm:text-3xl xl:text-[2.05rem]"
            >
              {product.name}
            </h3>

            {(product.shortDescription || overviewText) && (
              <p className="mt-4 text-[0.95rem] leading-[1.7] text-[#475569]">
                {product.shortDescription || overviewText}
              </p>
            )}

            {highlights.length > 0 && (
              <ul className="mt-5 space-y-2 border-l-2 border-[#2563EB]/30 pl-3.5">
                {highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="text-xs font-semibold leading-relaxed text-[#1E293B]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            )}

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={demoHref}
                className="group/cta inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 text-xs font-extrabold uppercase tracking-[0.09em] text-white shadow-sm transition-all duration-200 hover:bg-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
              >
                <span>Request Demo</span>
                <ArrowRight
                  size={14}
                  className="transition-transform duration-200 group-hover/cta:translate-x-1"
                  aria-hidden="true"
                />
              </Link>

              <button
                type="button"
                onClick={() => onViewDetails(product)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300/90 bg-white px-4 py-3 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0F172A] shadow-sm transition-colors duration-200 hover:border-[#2563EB] hover:text-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
              >
                <Eye size={14} aria-hidden="true" />
                <span>View Details</span>
              </button>
            </div>
          </motion.div>

          {/* ── Area 2: Center Desktop & Mobile Preview Showcase ─────────── */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.95, y: 20 }
            }
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.62, delay: 0.06, ease: EASE_OUT_EXPO }}
            className="order-2 md:col-span-2 md:order-3 lg:col-span-1 lg:order-2"
          >
            <div className="relative mx-auto max-w-[560px] px-2 py-6 sm:px-6 sm:py-8">
              {/* Decorative Concentric Halo & Geometric Ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-[#DBEAFE]/80 via-[#EFF6FF]/60 to-transparent blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[88%] w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#2563EB]/20"
              />

              {/* Floating Indicator Chip — Top */}
              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { y: [0, -6, 0] }
                }
                transition={
                  prefersReducedMotion
                    ? undefined
                    : { duration: 4.6, repeat: Infinity, ease: 'easeInOut' }
                }
                className={`relative z-20 mb-3 inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3.5 py-1.5 text-[0.7rem] font-bold text-[#0F172A] shadow-[0_10px_25px_-6px_rgba(15,23,42,0.14)] backdrop-blur-md sm:absolute sm:-top-1 ${
                  isReversed ? 'sm:right-4' : 'sm:left-4'
                }`}
              >
                <span className="grid h-5 w-5 place-items-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
                  <ShieldCheck size={12} aria-hidden="true" />
                </span>
                <span className="truncate max-w-[200px]">{categoryLabel}</span>
              </motion.div>

              {/* Realistic Desktop / Laptop Browser Mockup */}
              <motion.div
                whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
                className="relative z-10 mx-auto w-full"
              >
                <div className="overflow-hidden rounded-2xl border border-slate-300/90 bg-[#0F172A] shadow-[0_28px_60px_-15px_rgba(15,23,42,0.28)]">
                  {/* Browser Window Top Bar */}
                  <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#1E293B] px-3.5 py-2.5">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400/85" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400/85" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/85" />
                    </div>

                    <div className="flex min-w-0 flex-1 items-center justify-center">
                      <div className="flex max-w-[260px] items-center gap-1.5 truncate rounded-md bg-[#0F172A]/80 px-2.5 py-1 text-[0.65rem] font-medium text-slate-300">
                        <Lock size={10} className="shrink-0 text-[#60A5FA]" aria-hidden="true" />
                        <span className="truncate">
                          intam.solutions/{product.slug || 'products'}
                        </span>
                      </div>
                    </div>

                    <Monitor size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
                  </div>

                  {/* Browser Screen Content (16:10) */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B192C]">
                    {resolvedImage ? (
                      <img
                        src={resolvedImage}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        onError={() => setImageError(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0B192C] via-[#132C4E] to-[#1D4ED8] p-6 text-center text-white">
                        <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/20 bg-white/10 text-[#60A5FA]">
                          <Layers size={24} aria-hidden="true" />
                        </span>
                        <p className="max-w-xs text-sm font-bold text-white">{product.name}</p>
                        <span className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-blue-200">
                          INTAM SOLUTIONS · System Preview
                        </span>
                      </div>
                    )}

                    {/* Subtle screen bottom bar with product title */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B192C]/85 via-[#0B192C]/35 to-transparent px-4 pb-3 pt-8">
                      <p className="truncate text-xs font-bold text-white">{product.name}</p>
                    </div>
                  </div>
                </div>

                {/* Sleek Laptop Base Lip */}
                <div
                  aria-hidden="true"
                  className="mx-auto h-2.5 w-[94%] rounded-b-xl bg-gradient-to-b from-slate-300 to-slate-400 shadow-sm"
                />
              </motion.div>

              {/* Companion Smartphone Frame (Overlapping Corner on sm+, Stacked Badge on xs) */}
              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { y: [0, 5, 0] }
                }
                transition={
                  prefersReducedMotion
                    ? undefined
                    : { duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }
                }
                className={`z-20 hidden sm:block sm:absolute sm:-bottom-2 ${
                  isReversed ? 'sm:left-2' : 'sm:right-2'
                }`}
              >
                <div className="w-[116px] overflow-hidden rounded-[22px] border-[3.5px] border-[#0F172A] bg-[#0B192C] shadow-[0_20px_40px_-10px_rgba(15,23,42,0.38)] md:w-[126px]">
                  {/* Smartphone Dynamic Notch */}
                  <div className="flex justify-center bg-[#0F172A] py-1" aria-hidden="true">
                    <span className="h-1 w-8 rounded-full bg-slate-700" />
                  </div>

                  <div className="relative aspect-[9/15] w-full overflow-hidden bg-[#0B192C]">
                    {resolvedImage ? (
                      <img
                        src={resolvedImage}
                        alt={`${product.name} mobile companion view`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-b from-[#0F172A] to-[#1D4ED8] p-2.5 text-center text-white">
                        <Layers size={16} className="text-[#60A5FA]" aria-hidden="true" />
                        <span className="line-clamp-2 text-[0.58rem] font-bold leading-tight">
                          {product.name}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B192C]/95 via-[#0B192C]/60 to-transparent p-2">
                      <span className="block truncate text-[0.56rem] font-extrabold uppercase tracking-wider text-[#60A5FA]">
                        Mobile Access
                      </span>
                      <span className="block truncate text-[0.6rem] font-semibold text-white">
                        {product.name}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Floating Feature Indicator — Bottom Opposite Corner */}
              {features[0] && (
                <motion.div
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { y: [0, -5, 0] }
                  }
                  transition={
                    prefersReducedMotion
                      ? undefined
                      : { duration: 4.9, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }
                  }
                  className={`relative z-20 mt-3 inline-flex max-w-full items-center gap-2 rounded-xl border border-blue-200/90 bg-white/95 px-3 py-2 text-[0.7rem] font-semibold text-[#1E293B] shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)] backdrop-blur-md sm:absolute sm:bottom-1 sm:mt-0 sm:max-w-[235px] ${
                    isReversed ? 'sm:right-3' : 'sm:left-3'
                  }`}
                >
                  <CheckCircle2
                    size={14}
                    className="shrink-0 text-[#2563EB]"
                    aria-hidden="true"
                  />
                  <span className="truncate">{features[0]}</span>
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* ── Area 3: Interactive Product Details Accordion ─────────────── */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1, x: 0, y: 0 }
                : {
                    opacity: 0,
                    x: isReversed ? -sideOffset : sideOffset,
                    y: isMobile ? 18 : 0,
                  }
            }
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.58, delay: 0.1, ease: EASE_OUT_EXPO }}
            className={`order-3 ${
              isReversed ? 'md:order-1 lg:order-1' : 'md:order-2 lg:order-3'
            }`}
          >
            {accordionEntries.length > 0 && (
              <div className="rounded-2xl border border-slate-200/90 bg-white/90 p-2 shadow-[0_8px_30px_-10px_rgba(15,23,42,0.07)] backdrop-blur-sm sm:p-3">
                <div className="divide-y divide-slate-200/80">
                  {accordionEntries.map((entry) => {
                    const isOpen = openAccordionId === entry.id;
                    const panelId = `acc-panel-${product.id}-${entry.id}`;
                    const triggerId = `acc-trigger-${product.id}-${entry.id}`;

                    return (
                      <div key={entry.id} className="px-2 py-1">
                        <button
                          id={triggerId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() =>
                            setOpenAccordionId(isOpen ? '' : entry.id)
                          }
                          className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-extrabold tracking-[-0.01em] text-[#0F172A] transition-colors hover:text-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
                        >
                          <span>{entry.title}</span>
                          <span
                            aria-hidden="true"
                            className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-colors duration-200 ${
                              isOpen
                                ? 'border-[#2563EB] bg-[#2563EB] text-white'
                                : 'border-slate-200 bg-[#F8FAFC] text-[#0F172A]'
                            }`}
                          >
                            {isOpen ? <Minus size={13} /> : <Plus size={13} />}
                          </span>
                        </button>

                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              id={panelId}
                              role="region"
                              aria-labelledby={triggerId}
                              initial={
                                prefersReducedMotion
                                  ? { opacity: 1, height: 'auto' }
                                  : { opacity: 0, height: 0 }
                              }
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={
                                prefersReducedMotion
                                  ? { opacity: 0, height: 0 }
                                  : { opacity: 0, height: 0 }
                              }
                              transition={{
                                duration: prefersReducedMotion ? 0 : 0.28,
                                ease: EASE_OUT_EXPO,
                              }}
                              className="overflow-hidden"
                            >
                              <div className="pb-3.5 pt-1">{entry.content}</div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/**
 * Loading skeleton matching the 3-column Product Showcase layout.
 */
export function ProductShowcaseSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading product showcase">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={`border-b border-slate-200/80 py-14 sm:py-18 lg:py-22 ${
            index % 2 === 0 ? 'bg-white' : 'bg-[#F2F7FF]'
          }`}
        >
          <div className="container-custom grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.35fr)_minmax(0,0.95fr)] lg:gap-10">
            {/* Left Info Skeleton */}
            <div className="space-y-4">
              <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
              <div className="space-y-2">
                <div className="h-8 w-11/12 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-8 w-3/4 animate-pulse rounded-lg bg-slate-200/80" />
              </div>
              <div className="space-y-2 pt-1">
                <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="flex gap-3 pt-3">
                <div className="h-11 w-36 animate-pulse rounded-xl bg-slate-200" />
                <div className="h-11 w-32 animate-pulse rounded-xl bg-slate-100" />
              </div>
            </div>

            {/* Center Browser Frame Skeleton */}
            <div className="mx-auto w-full max-w-[520px]">
              <div className="aspect-[16/10] w-full animate-pulse rounded-2xl bg-slate-200/90 shadow-sm" />
              <div className="mx-auto h-2.5 w-[92%] rounded-b-xl bg-slate-300/70" />
            </div>

            {/* Right Accordion Skeleton */}
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5">
              <div className="h-6 w-full animate-pulse rounded bg-slate-200/80" />
              <div className="h-16 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-6 w-full animate-pulse rounded bg-slate-200/70" />
              <div className="h-6 w-full animate-pulse rounded bg-slate-200/70" />
              <div className="h-6 w-full animate-pulse rounded bg-slate-200/70" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
