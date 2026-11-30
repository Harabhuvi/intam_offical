'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Box,
  Camera,
  CheckCircle2,
  CircleHelp,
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
  Breadcrumbs,
  CTASection,
  ProductCard,
  PublicDetailModal,
  PublicEmptyState,
  PublicErrorState,
  PublicLoadingGrid,
  resolveImageUrl,
  ResponsiveGrid,
  SectionHeader,
} from '@/components/public';
import { productsService } from '@/services/products.service';
import type { Product, PaginatedResponse } from '@/types';

const PAGE_SIZE = 9;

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
  const [products, setProducts]         = useState<Product[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [searchTerm, setSearchTerm]     = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [openProblem, setOpenProblem]   = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [detailLoading, setDetailLoading]     = useState(false);

  const loadProducts = () => {
    setLoading(true);
    setError(null);
    productsService
      .getAll(1, 50)
      .then((res: PaginatedResponse<Product>) => {
        const list = Array.isArray(res) ? res : res.data ?? [];
        setProducts(list);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('q');
      if (q) setSearchTerm(q);
    }
    loadProducts();
  }, []);

  const handleOpenProductDetails = async (product: Product) => {
    setSelectedProduct(product);
    setDetailLoading(true);
    try {
      const full = await productsService.getById(product.id);
      setSelectedProduct(full);
    } catch {
      // Keep list projection fallback
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredProducts = searchTerm.trim()
    ? products.filter((p) => {
        const q = searchTerm.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.shortDescription?.toLowerCase().includes(q) ||
          p.slug?.toLowerCase().includes(q)
        );
      })
    : products;

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProducts.length;
  const featured = products[0];

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-ink">
      <Navbar />

      <main className="min-h-[70vh] bg-surface-canvas">
        {/* ── Light Sky Enterprise Product Hero ──────────────────────────── */}
        <section className="light-hero-surface mt-2">
          <div className="container-custom relative z-10 grid items-center gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.78fr)] lg:gap-16 lg:py-18">
            <div className="max-w-[660px]">
              <Breadcrumbs items={[{ label: 'Products' }]} variant="light" />
              <span className="eyebrow-pill">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-600 shadow-[0_0_0_3px_rgba(37,99,235,0.12)]" />
                INTAM SOLUTIONS · PRODUCT CATALOG
              </span>
              <h1 className="mt-3.5 mb-3 text-[clamp(2.25rem,5.2vw,3.85rem)] font-extrabold leading-[1.04] tracking-[-0.04em] text-[#101827]">
                Security &amp; Automation{' '}
                <span className="text-brand-600">Product Range</span>
              </h1>
              <p className="max-w-[640px] text-[1rem] leading-[1.7] text-[#4d5e78]">
                Explore dependable electronic security, biometric access, smart building automation,
                and enterprise software platforms selected for commercial, industrial, and
                residential facilities.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#product-catalog"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-brand-600 px-5.5 py-2.5 text-xs font-extrabold text-white shadow-[0_8px_18px_rgba(37,99,235,0.22)] transition hover:-translate-y-0.5 hover:bg-brand-700"
                >
                  Browse Catalog <ArrowDown size={15} />
                </a>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#cbd8e9] bg-white/80 px-5.5 py-2.5 text-xs font-extrabold text-[#1e2e48] transition hover:border-brand-300 hover:bg-white"
                >
                  Talk to a Specialist <ArrowRight size={15} />
                </Link>
              </div>

              <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#5b6c85]">
                <ShieldCheck size={16} className="text-emerald-600" />
                Genuine multi-brand hardware backed by site planning &amp; AMC support
              </div>
            </div>

            {/* Hero Showcase Visual */}
            <div className="relative flex min-h-[340px] flex-col items-center justify-center gap-4">
              <div className="pointer-events-none absolute aspect-square w-[min(100%,380px)] rounded-full border border-brand-600/15 shadow-[0_0_0_28px_rgba(255,255,255,0.22),0_0_0_58px_rgba(37,99,235,0.035)]" />
              <div className="pointer-events-none absolute aspect-square w-[min(78%,300px)] rounded-full border border-dashed border-brand-600/20 opacity-70" />

              {featured ? (
                <article className="relative z-10 w-[min(100%,350px)] overflow-hidden rounded-[22px] border border-white bg-white/95 shadow-[0_24px_65px_rgba(35,74,132,0.18)]">
                  <div className="flex items-center justify-between px-4 py-3 text-[0.58rem] font-extrabold tracking-[0.12em] text-[#61718a]">
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                      FEATURED SOLUTION
                    </span>
                    <span className="grid h-[28px] w-[28px] place-items-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
                      <ShieldCheck size={14} />
                    </span>
                  </div>
                  <div className="relative grid h-[190px] place-items-center overflow-hidden bg-gradient-to-br from-[#f3f7fc] to-[#e9f1fc]">
                    {resolveImageUrl(featured.imageUrl) ? (
                      <img
                        src={resolveImageUrl(featured.imageUrl)!}
                        alt={featured.name}
                        className="h-full w-full object-contain p-4"
                      />
                    ) : (
                      <Box size={68} strokeWidth={1.25} className="text-brand-500" />
                    )}
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-[#e4ebf4] bg-white/95 px-2.5 py-1 text-[0.6rem] font-bold text-slate-600 shadow-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Available
                    </span>
                  </div>
                  <div className="p-4">
                    <span className="text-[0.61rem] font-extrabold uppercase tracking-[0.1em] text-brand-600">
                      INTAM CATALOG
                    </span>
                    <h2 className="mt-1 mb-2.5 line-clamp-2 text-[0.98rem] font-extrabold leading-snug text-navy-ink">
                      {featured.name}
                    </h2>
                    <div className="flex items-center justify-between border-t border-[#edf1f6] pt-2.5 text-xs font-extrabold text-navy-ink">
                      <span>Enterprise Ready</span>
                      <button
                        type="button"
                        onClick={() => handleOpenProductDetails(featured)}
                        className="inline-flex items-center gap-1 text-[0.7rem] font-extrabold text-brand-600 hover:underline"
                      >
                        Quick View <ArrowUpRight size={13} />
                      </button>
                    </div>
                  </div>
                </article>
              ) : (
                <div className="relative z-10 grid min-h-[320px] w-[min(100%,340px)] place-items-center gap-3 rounded-[22px] border border-white bg-white/95 p-6 shadow-[0_24px_65px_rgba(35,74,132,0.16)]">
                  <span className="grid aspect-square w-36 place-items-center rounded-full border border-brand-100 bg-gradient-to-br from-[#f2f7ff] to-[#e6f0ff] text-brand-600">
                    <Box size={64} strokeWidth={1.25} />
                  </span>
                  <span className="text-xs font-bold text-[#53647d]">
                    Explore the INTAM product catalog
                  </span>
                </div>
              )}

              <div className="relative z-20 hidden w-[min(100%,350px)] items-center justify-between gap-2.5 rounded-[15px] border border-[#dae6f5] bg-white/95 px-3.5 py-2.5 shadow-[0_12px_30px_rgba(35,74,132,0.12)] sm:flex">
                <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[11px] border border-brand-100 bg-brand-50 text-brand-600">
                  <CircleHelp size={17} />
                </span>
                <div className="flex flex-col">
                  <strong className="text-[0.68rem] text-navy-ink">Need help choosing?</strong>
                  <small className="text-[0.6rem] leading-tight text-[#758196]">
                    We match systems to your floor plan &amp; budget.
                  </small>
                </div>
                <Link
                  href="/contact"
                  aria-label="Talk to a specialist"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-brand-600 hover:bg-brand-50"
                >
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Products Catalog Grid ───────────────────────────────────────── */}
        <section
          id="product-catalog"
          aria-label="Product catalog"
          className="container-custom py-14 pb-16"
        >
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="section-kicker mb-1">Hardware &amp; Software Solutions</p>
              <h2 className="text-[clamp(1.5rem,2.8vw,2rem)] font-extrabold tracking-[-0.025em] text-navy-heading">
                All Products
              </h2>
              {!loading && !error && (
                <p className="mt-1 text-xs font-medium text-[#64748b]">
                  Showing {displayedProducts.length} of {filteredProducts.length}{' '}
                  {filteredProducts.length === 1 ? 'product' : 'products'}
                </p>
              )}
            </div>

            {products.length > 0 && (
              <div className="flex min-h-[44px] w-full max-w-[340px] items-center gap-2 rounded-xl border border-[#d9e3f0] bg-white px-3.5 shadow-sm focus-within:border-brand-500 focus-within:ring-[3px] focus-within:ring-brand-600/10">
                <Search size={16} className="text-[#8290a4]" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  placeholder="Search products by name or keyword…"
                  aria-label="Filter catalog"
                  className="w-full border-0 bg-transparent text-xs font-medium text-navy-ink placeholder:text-[#98a3b3] focus:outline-none focus:ring-0"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="Clear filter"
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}
          </div>

          {loading ? (
            <PublicLoadingGrid count={6} cols={3} />
          ) : error ? (
            <PublicErrorState message={error} onRetry={loadProducts} />
          ) : filteredProducts.length === 0 ? (
            <PublicEmptyState
              title={searchTerm ? 'No matching products' : 'No products available yet'}
              message={
                searchTerm
                  ? `No products matched "${searchTerm}". Try clearing your search or contact our team for custom hardware sourcing.`
                  : 'Our product catalog is currently being updated. Reach out to our team for datasheets and pricing.'
              }
              onReset={searchTerm ? () => setSearchTerm('') : undefined}
              actionLabel="Request Custom Quote"
              actionHref="/contact"
            />
          ) : (
            <>
              <ResponsiveGrid cols={3}>
                {displayedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onViewDetails={handleOpenProductDetails}
                  />
                ))}
              </ResponsiveGrid>

              {hasMore && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-6 py-3 text-xs font-extrabold text-brand-700 shadow-sm transition hover:border-brand-400 hover:bg-brand-50"
                  >
                    Load More Products ({filteredProducts.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* ── Problem & Solution Accordion Section ───────────────────────── */}
        <section
          aria-label="Security challenges and solutions"
          className="border-t border-[#e5ebf4] bg-white py-14 lg:py-18"
        >
          <div className="container-custom grid items-start gap-8 lg:grid-cols-[0.9fr_1.15fr] lg:gap-14">
            <div>
              <span className="eyebrow-pill">PROBLEM &amp; SOLUTION</span>
              <h2 className="mt-3 mb-2.5 text-[clamp(1.65rem,3.2vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.035em] text-navy-heading">
                Challenges You Face &amp; Our Solution
              </h2>
              <p className="text-[0.95rem] leading-[1.68] text-[#44546d]">
                Generic hardware and disconnected setups leave critical blind spots. See how our
                curated catalog solves real-world site challenges.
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
                          isOpen ? 'bg-brand-600 text-white' : 'bg-[#e9eff8] text-brand-600'
                        }`}
                      >
                        {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                      </span>
                    </button>
                    {isOpen && (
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
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Core Capabilities Grid ──────────────────────────────────────── */}
        <section
          aria-label="Core product capabilities"
          className="border-t border-[#e5ebf4] bg-surface-canvas py-14 lg:py-18"
        >
          <div className="container-custom">
            <SectionHeader
              kicker="Key Capabilities"
              title="Built for Reliable Security & Automation"
              description="Dependable hardware and software capabilities engineered to deliver continuous protection and effortless control."
            />

            <ResponsiveGrid cols={3}>
              {CORE_CAPABILITIES.map(({ icon: CapIcon, title, desc }) => (
                <article key={title} className="intam-card flex flex-col items-start gap-2.5 p-6">
                  <span
                    aria-hidden="true"
                    className="grid h-11 w-11 place-items-center rounded-xl border border-brand-100 bg-surface-sky text-brand-600"
                  >
                    <CapIcon size={19} strokeWidth={1.8} />
                  </span>
                  <h3 className="mt-1 text-base font-extrabold text-navy-ink">{title}</h3>
                  <p className="text-sm leading-relaxed text-[#44546d]">{desc}</p>
                </article>
              ))}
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

      {/* ── Product Detail Modal ─────────────────────────────────────────── */}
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
                    <li key={idx} className="flex items-start gap-2 text-xs font-medium text-navy-ink">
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
