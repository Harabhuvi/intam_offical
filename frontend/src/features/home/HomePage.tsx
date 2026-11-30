'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Layers,
  Lock,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  BlogCard,
  CTASection,
  ProductCard,
  ProjectCoverflowCarousel,
  PublicLoadingGrid,
  ResponsiveGrid,
  SectionHeader,
  ServiceCard,
  StatsSection,
} from '@/components/public';
import { servicesService } from '@/services/services.service';
import { projectsService } from '@/services/projects.service';
import { productsService } from '@/services/products.service';
import { pagesService } from '@/services/pages.service';
import type { Service, Project, Product, Page } from '@/types';

const RESERVED_SLUGS = new Set(['about', 'footer']);

const HERO_FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Reliable Security',
    desc: 'Keep your people, property, and critical assets protected 24/7',
  },
  {
    icon: SlidersHorizontal,
    title: 'Smart Automation',
    desc: 'Simplify and automate access, gates, lighting, and operations',
  },
  {
    icon: Wrench,
    title: 'Lifecycle AMC Support',
    desc: 'Turnkey installation, preventive maintenance, and rapid SLA response',
  },
  {
    icon: Network,
    title: 'Enterprise Software & IoT',
    desc: 'Custom web platforms, cloud dashboards, and connected site systems',
  },
  {
    icon: Building2,
    title: 'Residential to Industrial',
    desc: 'Scalable architectures engineered for homes, offices, and plants',
  },
];

const STATS = [
  { label: 'Projects Delivered', value: '50+' },
  { label: 'Enterprise Clients', value: '30+' },
  { label: 'Years Experience', value: '5+' },
  { label: 'Specialists & Engineers', value: '20+' },
];

const WHY_CHOOSE_ITEMS = [
  {
    icon: Award,
    title: 'Single-Point Accountability',
    desc: 'From initial site survey and structured cabling to software deployment and AMC — one engineering team owns the entire outcome.',
  },
  {
    icon: Lock,
    title: 'Defense-in-Depth Reliability',
    desc: 'Genuine multi-brand hardware, encrypted access protocols, redundant recording, and enterprise-grade network segmentation.',
  },
  {
    icon: Layers,
    title: 'Vendor-Neutral Architecture',
    desc: 'We select interoperable cameras, biometrics, controllers, and cloud stacks matched to your operational budget — never locked to a single vendor.',
  },
  {
    icon: Cpu,
    title: 'Future-Ready Scalability',
    desc: 'Modular infrastructure and clean APIs let you expand from a single facility to multi-branch centralized monitoring seamlessly.',
  },
];

const CAPABILITY_TAGS = [
  'IP Video Surveillance (CCTV & NVR)',
  'Biometric & RFID Access Control',
  'Smart Gate & Barrier Automation',
  'Intrusion & Fire Alarm Systems',
  'Structured Cabling & PoE+ Networking',
  'Custom Enterprise Web Applications',
  'Cloud & IIoT Telemetry Dashboards',
  'Annual Maintenance Contracts (AMC)',
];

export default function HomePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [blogs, setBlogs] = useState<Page[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);

  useEffect(() => {
    servicesService
      .getAll(1, 6)
      .then((res) =>
        setServices(Array.isArray(res) ? res : (res as { data?: Service[] })?.data ?? []),
      )
      .catch(() => setServices([]))
      .finally(() => setServicesLoading(false));

    projectsService
      .getFeatured()
      .then((res) =>
        setProjects(Array.isArray(res) ? res : (res as { data?: Project[] })?.data ?? []),
      )
      .catch(() => setProjects([]))
      .finally(() => setProjectsLoading(false));

    if (productsService && typeof productsService.getAll === 'function') {
      Promise.resolve(productsService.getAll(1, 3))
        .then((res) =>
          setProducts(Array.isArray(res) ? res : (res as { data?: Product[] })?.data ?? []),
        )
        .catch(() => setProducts([]))
        .finally(() => setProductsLoading(false));
    } else {
      setProductsLoading(false);
    }

    if (pagesService && typeof pagesService.getAll === 'function') {
      Promise.resolve(pagesService.getAll(1, 6))
        .then((res) => {
          const list = Array.isArray(res) ? res : (res as { data?: Page[] })?.data ?? [];
          setBlogs(
            list
              .filter((p) => p.status === 'published' && !RESERVED_SLUGS.has(p.slug))
              .slice(0, 3),
          );
        })
        .catch(() => setBlogs([]));
    }
  }, []);

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-ink">
      <Navbar />

      <main>
        {/* ── 1. Enterprise Hero Section ─────────────────────────────────── */}
        <section className="w-full overflow-x-clip bg-surface-hero" aria-label="INTAM SOLUTIONS Hero">
          <div className="relative flex min-h-[600px] items-center overflow-hidden bg-navy-deep py-16 text-white lg:min-h-[640px] lg:py-20">
            {/* Subtle architectural grid & ambient radial lighting */}
            <div className="absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-35"
                style={{
                  backgroundImage:
                    "url('https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1920&q=75')",
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(11, 23, 48, 0.84) 0%, rgba(11, 23, 48, 0.66) 48%, rgba(11, 23, 48, 0.93) 100%), radial-gradient(ellipse at 35% 35%, rgba(37, 99, 235, 0.32), transparent 68%)',
                }}
              />
            </div>

            <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-6 lg:grid-cols-12 lg:gap-12">
              {/* Left Column: Headline & Primary Actions */}
              <div className="flex min-w-0 flex-col items-start text-left lg:col-span-7">
                <div className="mb-6 inline-flex max-w-full flex-wrap items-center gap-2.5 rounded-full border border-white/25 bg-white/95 py-1 pr-4 pl-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.25)]">
                  <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-[0.68rem] font-extrabold uppercase tracking-[0.08em] text-white">
                    INTAM SOLUTIONS
                  </span>
                  <span className="text-[0.8rem] font-bold text-navy-ink">
                    Electronic Security, Automation &amp; Enterprise Software
                  </span>
                </div>

                <h1 className="mb-5 max-w-[680px] text-[clamp(2.2rem,4.6vw,3.85rem)] font-extrabold leading-[1.07] tracking-[-0.035em] text-white">
                  Engineering Smarter Security &amp;{' '}
                  <span className="text-brand-300">Connected Operations</span>
                </h1>

                <p className="mb-8 max-w-[610px] text-[clamp(1rem,1.45vw,1.15rem)] font-medium leading-[1.68] text-[#d5e0f1]">
                  We design, deploy, and maintain integrated surveillance, biometric access control,
                  building automation, and custom software tailored for modern homes, commercial
                  campuses, and industrial facilities.
                </p>

                <div className="flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 rounded-[10px] bg-brand-600 px-6 py-3.5 text-base font-bold text-white shadow-cta transition duration-200 hover:-translate-y-0.5 hover:bg-brand-500"
                  >
                    Start a Project <ArrowRight size={17} />
                  </Link>
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 rounded-[10px] border border-white/40 bg-white/10 px-6 py-3.5 text-base font-bold text-white backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-white/70 hover:bg-white/18"
                  >
                    Explore Products <ChevronRight size={17} />
                  </Link>
                  <Link
                    href="/projects"
                    className="inline-flex items-center gap-2 rounded-[10px] border border-white/30 bg-white/5 px-6 py-3.5 text-base font-bold text-white backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-white/60 hover:bg-white/15"
                  >
                    View Delivered Work
                  </Link>
                </div>

                <p className="mt-6 inline-flex items-center gap-2.5 text-[0.8rem] font-semibold text-[#b9c8e0]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,0.2)]"
                  />
                  Trusted turnkey partner for consultation, installation, and lifecycle AMC
                </p>
              </div>

              {/* Right Column: Constrained Preview Card */}
              <div className="flex w-full min-w-0 items-center justify-center lg:col-span-5 lg:justify-end">
                <aside
                  aria-label="Integrated Site Architecture Preview"
                  className="w-full max-w-[430px] overflow-hidden rounded-[22px] border border-white/20 bg-white/[0.09] p-6 shadow-panel backdrop-blur-md"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-white/12 pb-4">
                    <div>
                      <span className="text-[0.66rem] font-extrabold uppercase tracking-[0.14em] text-brand-300">
                        CommandHub Architecture
                      </span>
                      <h2 className="mt-0.5 text-[1.08rem] font-extrabold tracking-[-0.015em] text-white">
                        Unified Site Operations
                      </h2>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-[0.68rem] font-extrabold text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      24/7 Active
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2.5">
                    {[
                      {
                        icon: ShieldCheck,
                        label: '4K ColorVu IP Surveillance',
                        meta: 'AI Perimeter & RAID NVR',
                      },
                      {
                        icon: Lock,
                        label: 'Touchless Biometric Access',
                        meta: 'OSDP v2 & Fire Interlock',
                      },
                      {
                        icon: SlidersHorizontal,
                        label: 'Smart Gate & ANPR Control',
                        meta: 'UHF RFID & Boom Barriers',
                      },
                      {
                        icon: Network,
                        label: 'Enterprise Cloud & AMC',
                        meta: 'PoE++ VLAN & Preventive SLA',
                      },
                    ].map(({ icon: ItemIcon, label, meta }) => (
                      <li
                        key={label}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-navy-deep/55 px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-brand-400/25 bg-brand-500/20 text-brand-300">
                            <ItemIcon size={17} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[0.82rem] font-bold text-white">{label}</p>
                            <p className="truncate text-[0.7rem] text-[#b8c7df]">{meta}</p>
                          </div>
                        </div>
                        <CheckCircle2 size={16} className="shrink-0 text-emerald-400" />
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex items-center justify-between border-t border-white/12 pt-3.5 text-xs">
                    <span className="font-semibold text-[#c5d4ea]">
                      Single-point engineering &amp; SLA
                    </span>
                    <Link
                      href="/services"
                      className="inline-flex items-center gap-1 font-extrabold text-brand-300 transition hover:text-white"
                    >
                      Explore Scope <ArrowRight size={13} />
                    </Link>
                  </div>
                </aside>
              </div>
            </div>
          </div>

          {/* 5-Column Core Pillar Strip */}
          <div className="relative z-10 border-t border-[#e2eaf5] bg-gradient-to-b from-[#f7faff] to-[#f1f6fd]">
            <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-stretch gap-3.5 px-6 py-7 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 lg:gap-4 lg:py-9">
              {HERO_FEATURES.map(({ icon: FeatureIcon, title, desc }) => (
                <div
                  key={title}
                  className="flex h-full min-h-[148px] flex-col items-start gap-3 rounded-[17px] border border-[#e2eaf5] bg-white p-5 shadow-feature transition-[border-color,box-shadow] duration-200 hover:border-brand-200 hover:shadow-feature-hover"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[12px] border border-brand-100 bg-surface-sky text-brand-600"
                  >
                    <FeatureIcon size={19} strokeWidth={1.8} />
                  </span>
                  <div className="flex flex-1 flex-col gap-1">
                    <p className="text-[0.86rem] font-extrabold leading-[1.3] tracking-[-0.015em] text-navy-ink">
                      {title}
                    </p>
                    <p className="text-[0.75rem] leading-[1.52] text-[#526078]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 2. Stats Bar & Company Introduction ────────────────────────── */}
        <StatsSection stats={STATS} />

        <section className="border-b border-[#e2eaf5] bg-white py-14 lg:py-16">
          <div className="container-custom grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="section-kicker mb-2">About INTAM SOLUTIONS</p>
              <h2 className="text-[clamp(1.65rem,3.1vw,2.25rem)] font-extrabold leading-[1.16] tracking-[-0.03em] text-navy-heading">
                Practical Engineering Built Around Real-World Sites
              </h2>
              <p className="mt-3.5 text-[0.98rem] leading-[1.75] text-[#44546d]">
                INTAM SOLUTIONS bridges physical site protection and modern digital engineering.
                Instead of selling isolated hardware boxes, we evaluate your floor plan, security
                risks, network backbone, and operational workflows to deliver unified systems that
                perform reliably day after day.
              </p>
              <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  'Site survey & custom bill-of-materials',
                  'Certified multi-brand hardware integration',
                  'Clean structured cabling & commissioning',
                  'Dedicated post-handover AMC support',
                ].map((point) => (
                  <li
                    key={point}
                    className="flex items-center gap-2 text-sm font-semibold text-navy-ink"
                  >
                    <CheckCircle2 size={16} className="shrink-0 text-brand-600" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1.5 text-sm font-extrabold text-brand-600 transition hover:text-brand-700 hover:underline"
                >
                  Learn more about our company <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="rounded-[20px] border border-[#dce6f5] bg-gradient-to-br from-[#f6f9ff] to-white p-7 shadow-card">
              <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-brand-600">
                Core Capabilities &amp; Technologies
              </p>
              <h3 className="mt-1.5 text-lg font-extrabold text-navy-ink">
                Integrated Hardware &amp; Software Stack
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526078]">
                Standardized across residential estates, commercial offices, warehouses, and
                enterprise cloud environments:
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {CAPABILITY_TAGS.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-[#dbe6f6] bg-white px-3 py-1.5 text-xs font-bold text-[#2b4475] shadow-[0_1px_3px_rgba(15,27,51,0.04)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── 3. Featured Services ───────────────────────────────────────── */}
        <section className="section-padding bg-surface-canvas">
          <div className="container-custom">
            <SectionHeader
              kicker="Explore Our Capabilities"
              title="Featured Engineering Services"
              description="End-to-end consultation, installation, software engineering, and annual maintenance designed around your facility."
              actionLabel="View All Services"
              actionHref="/services"
            />

            {servicesLoading ? (
              <PublicLoadingGrid count={6} cols={3} />
            ) : services.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#c3d3ea] bg-white py-14 text-center text-[#526078]">
                No services listed yet.
              </div>
            ) : (
              <ResponsiveGrid cols={3}>
                {services.map((s) => (
                  <ServiceCard key={s.id} service={s} />
                ))}
              </ResponsiveGrid>
            )}
          </div>
        </section>

        {/* ── 4. Featured Products ───────────────────────────────────────── */}
        <section className="section-padding border-t border-[#e2eaf5] bg-white">
          <div className="container-custom">
            <SectionHeader
              kicker="Curated Hardware & Platforms"
              title="Featured Products"
              description="Dependable surveillance cameras, biometric terminals, smart automation controllers, and enterprise systems."
              actionLabel="Browse Full Catalog"
              actionHref="/products"
            />

            {productsLoading ? (
              <PublicLoadingGrid count={3} cols={3} />
            ) : products.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#dbe6f6] bg-gradient-to-r from-[#f4f8ff] to-white px-6 py-6">
                <div>
                  <h3 className="text-base font-extrabold text-navy-ink">
                    Explore Our Security &amp; Automation Product Catalog
                  </h3>
                  <p className="mt-1 text-sm text-[#526078]">
                    Contact our specialists for product datasheets, OEM recommendations, and custom
                    site quotations.
                  </p>
                </div>
                <Link
                  href="/products"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
                >
                  Open Product Catalog <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <ResponsiveGrid cols={3}>
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </ResponsiveGrid>
            )}
          </div>
        </section>

        {/* ── 5. Featured Projects ───────────────────────────────────────── */}
        <section className="section-padding border-t border-[#e2eaf5] bg-surface-canvas">
          <div className="container-custom">
            <SectionHeader
              kicker="Proven Field Deployments"
              title="Featured Projects"
              description="A selection of electronic security, building automation, and software deployments delivered for our clients."
              actionLabel="View All Projects"
              actionHref="/projects"
            />

            {projectsLoading ? (
              <PublicLoadingGrid count={3} cols={3} />
            ) : projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#c3d3ea] bg-white py-14 text-center text-[#526078]">
                No featured projects yet.
              </div>
            ) : (
              <ProjectCoverflowCarousel projects={projects} />
            )}
          </div>
        </section>

        {/* ── 6. Why Choose INTAM SOLUTIONS ──────────────────────────────── */}
        <section className="section-padding border-t border-[#e2eaf5] bg-white">
          <div className="container-custom">
            <SectionHeader
              kicker="Why Choose INTAM SOLUTIONS"
              title="Engineered for Long-Term Operational Confidence"
              description="Organizations choose INTAM SOLUTIONS for disciplined execution, clean engineering standards, and responsive post-installation support."
            />

            <ResponsiveGrid cols={4}>
              {WHY_CHOOSE_ITEMS.map(({ icon: WhyIcon, title, desc }) => (
                <article
                  key={title}
                  className="intam-card flex flex-col items-start p-6"
                >
                  <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl border border-brand-100 bg-surface-sky text-brand-600">
                    <WhyIcon size={20} />
                  </span>
                  <h3 className="text-base font-extrabold text-navy-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#44546d]">{desc}</p>
                </article>
              ))}
            </ResponsiveGrid>
          </div>
        </section>

        {/* ── 7. Latest Blogs & Insights (when available) + Careers Strip ── */}
        {blogs.length > 0 && (
          <section className="section-padding border-t border-[#e2eaf5] bg-surface-canvas">
            <div className="container-custom">
              <SectionHeader
                kicker="Technical Insights & Guides"
                title="Latest from Our Engineering Blog"
                description="Practical guides on site security planning, smart automation standards, and enterprise software architecture."
                actionLabel="Read All Articles"
                actionHref="/blog"
              />
              <ResponsiveGrid cols={3}>
                {blogs.map((post) => (
                  <BlogCard key={post.id} page={post} />
                ))}
              </ResponsiveGrid>
            </div>
          </section>
        )}

        {/* ── 8. Careers Callout Strip ───────────────────────────────────── */}
        <section className="border-t border-[#e2eaf5] bg-surface-canvas py-12">
          <div className="container-custom">
            <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#cfe0f8] bg-gradient-to-r from-[#eaf2ff] via-[#f4f8ff] to-white p-7 shadow-card md:flex-row md:items-center">
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-brand-200 bg-white text-brand-600 shadow-sm">
                  <Briefcase size={22} />
                </span>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
                    Careers at INTAM SOLUTIONS
                  </p>
                  <h2 className="mt-0.5 text-xl font-extrabold text-navy-ink">
                    Build Next-Generation Security &amp; Software Systems With Us
                  </h2>
                  <p className="mt-1 text-sm text-[#44546d]">
                    We are always looking for talented field engineers, automation specialists, and
                    full-stack developers.
                  </p>
                </div>
              </div>
              <Link
                href="/careers"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-brand-600 bg-white px-5 py-3 text-xs font-extrabold text-brand-700 transition hover:bg-brand-600 hover:text-white"
              >
                Explore Open Roles <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </section>

        {/* ── 9. Primary Contact CTA Band ────────────────────────────────── */}
        <CTASection
          eyebrow="One Coordinated Plan"
          title="Ready to Secure & Automate Your Facility?"
          description="Combine video surveillance, biometric access control, networking, and custom software in one cohesive engineering plan suited to your site."
          primaryLabel="Request a Consultation"
          primaryHref="/contact"
          secondaryLabel="Browse Products"
          secondaryHref="/products"
        />
      </main>

      <Footer />
    </div>
  );
}
