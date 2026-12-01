'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BellRing,
  Camera,
  CheckCircle2,
  Cpu,
  Fingerprint,
  Headset,
  Minus,
  Network,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  AnimatedVideoBanner,
  CTASection,
  PublicDetailModal,
  PublicEmptyState,
  PublicErrorState,
  resolveImageUrl,
  ResponsiveGrid,
  SectionHeader,
} from '@/components/public';
import { productsService } from '@/services/products.service';
import type { PaginatedResponse, Product } from '@/types';
import {
  ProductShowcaseSection,
  ProductShowcaseSkeleton,
} from './ProductShowcaseSection';

const PAGE_SIZE = 9;
const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

const PROBLEM_SOLUTIONS = [
  {
    problem: 'Blind Spots & Poor Low-Light Footage',
    detail:
      'Standard cameras often lose clarity after dusk, struggle with backlighting, or miss wide perimeter angles.',
    solutionTitle: 'ColorVu & Starlight IP Surveillance',
    solutionDesc:
      'Our catalog features wide-dynamic-range cameras and smart NVRs engineered for sharp 24/7 color visibility even in near-zero light.',
  },
  {
    problem: 'Slow & Vulnerable Entry Management',
    detail:
      'Paper logs, misplaced RFID tags, and shared passcodes create queues and leave entry points exposed.',
    solutionTitle: 'Multi-Modal Biometric Access Control',
    solutionDesc:
      'Combine facial recognition, palm vein, and encrypted RFID readers for sub-second verification and accurate attendance logs.',
  },
  {
    problem: 'Disconnected Security & Alarm Devices',
    detail:
      'Juggling separate apps for CCTV, burglar alarms, intercoms, and gates slows down response during emergencies.',
    solutionTitle: 'Unified Smart Site Integration',
    solutionDesc:
      'We supply interoperable hardware with mobile-app alerts and central monitoring so your entire premises works as one system.',
  },
  {
    problem: 'No Site Planning or Post-Sales Support',
    detail:
      'Off-the-shelf hardware without proper cabling, storage sizing, or maintenance often fails when you need it most.',
    solutionTitle: 'End-to-End Engineering & AMC',
    solutionDesc:
      'From site survey and structured cabling to commissioning and annual maintenance, our team supports every installation.',
  },
];

const CORE_CAPABILITIES = [
  {
    icon: Camera,
    title: '24/7 HD & Night Vision',
    desc: 'High-resolution IP cameras with smart motion alerts, wide dynamic range, and clear low-light imaging.',
  },
  {
    icon: Fingerprint,
    title: 'Biometric & Access Control',
    desc: 'Touchless face, palm, and fingerprint terminals with real-time entry logs and electric lock integration.',
  },
  {
    icon: BellRing,
    title: 'Intrusion & Fire Detection',
    desc: 'Responsive smoke, heat, and perimeter sensors wired to instant sirens and mobile notifications.',
  },
  {
    icon: Cpu,
    title: 'Smart Building & Gate Automation',
    desc: 'Motorized sliding gates, boom barriers, and intelligent lighting controls tailored for modern properties.',
  },
  {
    icon: Network,
    title: 'Enterprise PoE & Networking',
    desc: 'Industrial PoE+ switches, Cat6 cabling, and rack solutions built for uninterrupted video and data uptime.',
  },
  {
    icon: Headset,
    title: 'Genuine OEM & AMC Support',
    desc: 'Authorized multi-brand hardware backed by expert installation, preventive checks, and responsive service.',
  },
];

export default function ProductsPage() {
  const prefersReducedMotion = useReducedMotion();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [openProblem, setOpenProblem] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [requestedSlug, setRequestedSlug] = useState<string | null>(null);

  const loadProducts = useCallback(() => {
    setLoading(true);
    setError(null);
    productsService
      .getAll(1, 50)
      .then(async (res: PaginatedResponse<Product>) => {
        const list = Array.isArray(res) ? res : res?.data ?? [];
        // Hydrate full product details (description & features) via existing getById endpoint
        if (list.length > 0 && typeof productsService.getById === 'function') {
          const hydrated = await Promise.all(
            list.map((item) =>
              Promise.resolve(productsService.getById(item.id)).catch(() => item),
            ),
          );
          setProducts(hydrated.map((h, idx) => h ?? list[idx]));
        } else {
          setProducts(list);
        }
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleOpenProductDetails = useCallback(async (product: Product) => {
    setSelectedProduct(product);
    setDetailLoading(true);
    try {
      const full = await productsService.getById(product.id);
      if (full) setSelectedProduct(full);
    } catch {
      // Keep list projection fallback
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const updateSearchWithUrlSync = (value: string) => {
    setSearchTerm(value);
    setVisibleCount(PAGE_SIZE);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (value.trim()) {
        url.searchParams.set('q', value);
      } else {
        url.searchParams.delete('q');
      }
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    }
  };

  useEffect(() => {
    const syncParamsFromUrl = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      setSearchTerm(params.get('q') ?? '');
      setRequestedSlug(params.get('product'));
    };

    syncParamsFromUrl();
    loadProducts();

    window.addEventListener('popstate', syncParamsFromUrl);
    window.addEventListener('intam:url-sync', syncParamsFromUrl);
    return () => {
      window.removeEventListener('popstate', syncParamsFromUrl);
      window.removeEventListener('intam:url-sync', syncParamsFromUrl);
    };
  }, [loadProducts]);

  useEffect(() => {
    if (!requestedSlug || products.length === 0) return;
    const match = products.find(
      (p) => p.slug === requestedSlug || p.id === requestedSlug,
    );
    if (match) {
      void handleOpenProductDetails(match);
      setRequestedSlug(null);
    }
  }, [requestedSlug, products, handleOpenProductDetails]);

  const filteredProducts = searchTerm.trim()
    ? products.filter((p) => {
        const q = searchTerm.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.shortDescription?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.slug?.toLowerCase().includes(q) ||
          p.features?.some((f) => f.toLowerCase().includes(q))
        );
      })
    : products;

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProducts.length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />

      <main className="min-h-[70vh] overflow-x-hidden bg-[#F8FAFC]">
        {/* ── Compact Full-Width Animated Video Banner ───────────────────── */}
        <AnimatedVideoBanner
          breadcrumbs={[{ label: 'Products' }]}
          eyebrow="INTAM SOLUTIONS · Product Portfolio"
          title="Enterprise Software &"
          highlight="Smart Systems"
          subtitle="Explore our flagship platforms, intelligent surveillance suites, biometric access terminals, and unified site management interfaces."
          videoSrc="https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-futuristic-devices-99786-large.mp4"
        />

        {/* ── Showcase Header & Search Toolbar ───────────────────────────── */}
        <section
          id="product-catalog"
          aria-label="Product showcase"
          className="overflow-x-hidden border-b border-slate-200/80 bg-white"
        >
          <div className="container-custom py-8 sm:py-10">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="section-kicker mb-1">Dedicated Product Suites</p>
                <h2 className="text-[clamp(1.5rem,2.8vw,2.05rem)] font-extrabold tracking-[-0.025em] text-[#0F172A]">
                  Product Showcase
                </h2>
                {!loading && !error && (
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Showing <span className="font-bold text-[#0F172A]">{displayedProducts.length}</span> of{' '}
                    <span className="font-bold text-[#0F172A]">{filteredProducts.length}</span>{' '}
                    {filteredProducts.length === 1 ? 'product' : 'products'}
                  </p>
                )}
              </div>

              {/* Search Input Synced With URL (?q=...) */}
              <div className="w-full max-w-sm">
                <div className="relative">
                  <Search
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => updateSearchWithUrlSync(e.target.value)}
                    placeholder="Search products, features, or specs..."
                    aria-label="Search products"
                    className="w-full rounded-xl border border-slate-200/90 bg-[#F8FAFC] py-2.5 pl-10 pr-9 text-xs font-medium text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => updateSearchWithUrlSync('')}
                      aria-label="Clear search filter"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Dedicated Full-Width Product Showcase Sections ───────────── */}
          {loading ? (
            <ProductShowcaseSkeleton count={2} />
          ) : error ? (
            <div className="container-custom py-14">
              <PublicErrorState message={error} onRetry={loadProducts} />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="container-custom py-14">
              <PublicEmptyState
                title={searchTerm ? 'No matching products' : 'No products available yet'}
                message={
                  searchTerm
                    ? `No products matched "${searchTerm}". Try clearing your search or contact our team for custom solutions.`
                    : 'Our product portfolio is currently being updated. Reach out to our team for live demonstrations and specifications.'
                }
                onReset={searchTerm ? () => updateSearchWithUrlSync('') : undefined}
                actionLabel="Request Custom Quote"
                actionHref="/contact"
              />
            </div>
          ) : (
            <div>
              {displayedProducts.map((product, index) => (
                <ProductShowcaseSection
                  key={product.id}
                  product={product}
                  index={index}
                  onViewDetails={handleOpenProductDetails}
                />
              ))}

              {hasMore && (
                <div className="bg-[#F8FAFC] py-12">
                  <div className="container-custom flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#2563EB]/30 bg-white px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.09em] text-[#1D4ED8] shadow-sm transition hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                    >
                      Load More Products ({filteredProducts.length - visibleCount} remaining)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ── Problem & Solution Accordion Section ───────────────────────── */}
        <section
          aria-label="Security challenges and solutions"
          className="overflow-x-hidden border-t border-slate-200 bg-white py-14 lg:py-18"
        >
          <div className="container-custom grid items-start gap-8 lg:grid-cols-[0.9fr_1.15fr] lg:gap-14">
            <div>
              <span className="eyebrow-pill">PROBLEM &amp; SOLUTION</span>
              <h2 className="mt-3 mb-2.5 text-[clamp(1.65rem,3.2vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.035em] text-navy-heading">
                Challenges You Face &amp; Our Solution
              </h2>
              <p className="text-[0.95rem] leading-[1.68] text-[#44546d]">
                Generic hardware and disconnected setups leave critical blind spots. See how our
                curated portfolio solves real-world site challenges.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {PROBLEM_SOLUTIONS.map((item, idx) => {
                const isOpen = openProblem === idx;
                return (
                  <div
                    key={item.problem}
                    className={`rounded-2xl border transition-all ${
                      isOpen
                        ? 'border-brand-200 bg-white shadow-[0_12px_28px_rgba(23,43,77,0.07)]'
                        : 'border-[#e2e8f2] bg-[#f8fafd]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenProblem(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[0.95rem] font-bold text-navy-ink"
                    >
                      <span>{item.problem}</span>
                      <span
                        aria-hidden="true"
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                          isOpen
                            ? 'bg-brand-600 text-white'
                            : 'bg-[#e9eff8] text-brand-600'
                        }`}
                      >
                        {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1, height: 'auto' }
                              : { opacity: 0, height: 0 }
                          }
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.26,
                            ease: EASE_OUT_EXPO,
                          }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-5">
                            <p className="mb-3.5 text-[0.86rem] leading-[1.62] text-[#526078]">
                              {item.detail}
                            </p>
                            <div className="flex items-start gap-3 rounded-xl border border-brand-100 bg-[#f0f6ff] p-3.5">
                              <span
                                aria-hidden="true"
                                className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] bg-brand-600 text-white"
                              >
                                <ShieldCheck size={16} />
                              </span>
                              <div>
                                <strong className="mb-0.5 block text-[0.85rem] font-bold text-navy-ink">
                                  {item.solutionTitle}
                                </strong>
                                <p className="text-[0.81rem] leading-[1.55] text-[#44546d]">
                                  {item.solutionDesc}
                                </p>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Core Capabilities Grid ──────────────────────────────────────── */}
        <section
          aria-label="Core product capabilities"
          className="overflow-x-hidden border-t border-slate-200 bg-surface-canvas py-14 lg:py-18"
        >
          <div className="container-custom">
            <SectionHeader
              kicker="Key Capabilities"
              title="Built for Reliable Security & Automation"
              description="Dependable hardware and software capabilities engineered to deliver continuous protection and effortless control."
            />

            <ResponsiveGrid cols={3}>
              {CORE_CAPABILITIES.map(({ icon: CapIcon, title, desc }, index) => {
                const rowIndex = Math.floor(index / 3);
                const colIndex = index % 3;
                const fromX = prefersReducedMotion ? 0 : rowIndex % 2 === 0 ? -40 : 40;

                return (
                  <motion.article
                    key={title}
                    initial={prefersReducedMotion ? { opacity: 1, x: 0 } : { x: fromX, opacity: 0 }}
                    whileInView={{ x: 0, opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.55,
                      delay: prefersReducedMotion ? 0 : colIndex * 0.12,
                      ease: EASE_OUT_EXPO,
                    }}
                    className="intam-card flex h-full flex-col items-start gap-2.5 p-6"
                  >
                    <span
                      aria-hidden="true"
                      className="grid h-11 w-11 place-items-center rounded-xl border border-brand-100 bg-surface-sky text-brand-600"
                    >
                      <CapIcon size={19} strokeWidth={1.8} />
                    </span>
                    <h3 className="mt-1 text-base font-extrabold text-navy-ink">{title}</h3>
                    <p className="text-sm leading-relaxed text-slate-600">{desc}</p>
                  </motion.article>
                );
              })}
            </ResponsiveGrid>
          </div>
        </section>

        <CTASection
          eyebrow="Custom Bill of Materials"
          title="Need Product Sizing or a Turnkey Site Quotation?"
          description="Share your floor plan or security checklist and our engineers will recommend the right cameras, access terminals, switches, and storage."
          primaryLabel="Request Quotation"
          primaryHref="/contact"
          secondaryLabel="Explore Services"
          secondaryHref="/services"
        />
      </main>

      {/* ── Product Detail Modal (Preserved) ─────────────────────────────── */}
      <PublicDetailModal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct?.name ?? ''}
        subtitle="INTAM SOLUTIONS · Product Specification"
      >
        {selectedProduct && (
          <div className="space-y-5">
            {resolveImageUrl(selectedProduct.imageUrl) && (
              <div className="overflow-hidden rounded-xl border border-[#e5edf8] bg-[#f7faff]">
                <img
                  src={resolveImageUrl(selectedProduct.imageUrl)!}
                  alt={selectedProduct.name}
                  className="max-h-72 w-full object-contain p-4"
                />
              </div>
            )}

            {selectedProduct.shortDescription && (
              <p className="text-sm font-semibold text-navy-ink">
                {selectedProduct.shortDescription}
              </p>
            )}

            {detailLoading ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-3.5 w-full rounded bg-slate-200" />
                <div className="h-3.5 w-5/6 rounded bg-slate-200" />
              </div>
            ) : (
              selectedProduct.description && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#44546d]">
                  {selectedProduct.description}
                </p>
              )
            )}

            {Array.isArray(selectedProduct.features) && selectedProduct.features.length > 0 && (
              <div className="rounded-xl border border-[#e2eaf5] bg-[#f8fafd] p-4">
                <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-brand-700">
                  Key Features &amp; Highlights
                </p>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectedProduct.features.map((f, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs font-medium text-navy-ink"
                    >
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-600" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#eef2f8] pt-4">
              <Link
                href={`/contact?product=${encodeURIComponent(
                  selectedProduct.slug || selectedProduct.name,
                )}`}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
              >
                Request Demo / Quote <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}
      </PublicDetailModal>

      <Footer />
    </div>
  );
}
