'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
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
  BlogMarquee,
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

const homeHeroVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.03,
    },
  },
};

const homeHeroItemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.38,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
};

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
      Promise.resolve(pagesService.getAll(1, 12))
        .then(async (res) => {
          const list = Array.isArray(res) ? res : (res as { data?: Page[] })?.data ?? [];
          const published = list.filter(
            (p) => p.status === 'published' && !RESERVED_SLUGS.has(p.slug),
          );
          if (published.length > 0 && typeof pagesService.getById === 'function') {
            const hydrated = await Promise.all(
              published.map((item) =>
                Promise.resolve(pagesService.getById(item.id)).catch(() => item),
              ),
            );
            setBlogs(hydrated.map((h, idx) => h ?? published[idx]));
          } else {
            setBlogs(published);
          }
        })
        .catch(() => setBlogs([]));
    }
  }, []);

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-ink">
      <Navbar />

      <main className="overflow-x-hidden">
        {/* ── 1. Enterprise Hero Section ─────────────────────────────────── */}
        <section className="w-full overflow-x-hidden bg-surface-hero" aria-label="INTAM SOLUTIONS Hero">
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
                    'linear-gradient(180deg, rgba(15, 23, 42, 0.86) 0%, rgba(15, 23, 42, 0.68) 48%, rgba(15, 23, 42, 0.94) 100%), radial-gradient(ellipse at 50% 35%, rgba(29, 78, 216, 0.34), transparent 68%)',
                }}
              />
            </div>

            <motion.div
              variants={homeHeroVariants}
              initial="hidden"
              animate="visible"
              className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center px-6 text-center"
            >
              <motion.div
                variants={homeHeroItemVariants}
                className="mb-6 inline-flex max-w-full flex-wrap items-center justify-center gap-2.5 rounded-full border border-white/25 bg-white/95 py-1 pr-4 pl-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.25)]"
              >
                <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-[0.68rem] font-extrabold uppercase tracking-[0.08em] text-white">
                  INTAM SOLUTIONS
                </span>
                <span className="text-[0.82rem] font-bold text-[#0F172A]">
                  Electronic Security, Automation &amp; Enterprise Software
                </span>
              </motion.div>

              <motion.h1
                variants={homeHeroItemVariants}
                className="mx-auto mb-5 max-w-[920px] text-[clamp(2.35rem,5.4vw,4.35rem)] font-extrabold leading-[1.06] tracking-[-0.035em] text-white"
              >
                Engineering Smarter Security &amp;{' '}
                <span className="text-brand-300">Connected Operations</span>
              </motion.h1>

              <motion.p
                variants={homeHeroItemVariants}
                className="mx-auto mb-8 max-w-[690px] text-[clamp(1rem,1.6vw,1.2rem)] font-medium leading-[1.68] text-slate-200"
              >
                We design, deploy, and maintain integrated surveillance, biometric access control,
                building automation, and custom software tailored for modern homes, commercial
                campuses, and industrial facilities.
              </motion.p>

              <motion.div variants={homeHeroItemVariants} className="flex flex-wrap justify-center gap-3.5">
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
              </motion.div>

              <motion.p
                variants={homeHeroItemVariants}
                className="mt-6 inline-flex items-center justify-center gap-2.5 text-[0.8rem] font-semibold text-slate-300"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,0.2)]"
                />
                Trusted turnkey partner for consultation, installation, and lifecycle AMC
              </motion.p>
            </motion.div>
          </div>

          {/* 5-Column Core Pillar Strip (Sequential Scale-Bloom, Even Top/Bottom Alignment) */}
          <div className="relative z-10 border-t border-slate-200 bg-[#F8FAFC]">
            <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-stretch gap-3.5 px-6 py-7 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 lg:gap-4 lg:py-9">
              {HERO_FEATURES.map(({ icon: FeatureIcon, title, desc }, idx) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, scale: 0.94 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex h-full min-h-[148px] flex-col items-start gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-feature transition-[border-color,box-shadow] duration-200 hover:border-brand-200 hover:shadow-feature-hover"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600"
                  >
                    <FeatureIcon size={19} strokeWidth={1.8} />
                  </span>
                  <div className="flex flex-1 flex-col gap-1">
                    <p className="text-[0.86rem] font-extrabold leading-[1.3] tracking-[-0.015em] text-[#0F172A]">
                      {title}
                    </p>
                    <p className="text-[0.75rem] leading-[1.52] text-slate-600">{desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 2. Stats Bar & Company Introduction ────────────────────────── */}
        <StatsSection stats={STATS} />

        <section className="overflow-x-hidden border-b border-slate-200 bg-white py-14 lg:py-16">
          <div className="container-custom grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <motion.div
              initial={{ x: -36, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="section-kicker mb-2">About INTAM SOLUTIONS</p>
              <h2 className="text-[clamp(1.65rem,3.1vw,2.25rem)] font-extrabold leading-[1.16] tracking-[-0.03em] text-[#0F172A]">
                Practical Engineering Built Around Real-World Sites
              </h2>
              <p className="mt-3.5 text-[0.98rem] leading-[1.75] text-slate-600">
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
                    className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]"
                  >
                    <CheckCircle2 size={16} className="shrink-0 text-brand-600" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 transition hover:text-brand-700 hover:underline"
                >
                  Learn more about our company <ArrowRight size={15} />
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ x: 36, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.58, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7 shadow-card"
            >
              <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-brand-600">
                Core Capabilities &amp; Technologies
              </p>
              <h3 className="mt-1.5 text-lg font-extrabold text-[#0F172A]">
                Integrated Hardware &amp; Software Stack
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Standardized across residential estates, commercial offices, warehouses, and
                enterprise cloud environments:
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {CAPABILITY_TAGS.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── 3. Featured Services (Scale-Up & Elevation Bloom) ──────────── */}
        <section className="section-padding overflow-x-hidden bg-surface-canvas">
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
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-slate-500">
                No services listed yet.
              </div>
            ) : (
              <ResponsiveGrid cols={3}>
                {services.map((s, idx) => (
                  <motion.div
                    key={s.id}
                    initial={{ scale: 0.92, y: 28, opacity: 0 }}
                    whileInView={{ scale: 1, y: 0, opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.52,
                      delay: (idx % 3) * 0.11,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="flex h-full"
                  >
                    <ServiceCard service={s} />
                  </motion.div>
                ))}
              </ResponsiveGrid>
            )}
          </div>
        </section>

        {/* ── 4. Featured Products (Spring Shutter Rise) ─────────────────── */}
        <section className="section-padding overflow-x-hidden border-t border-slate-200 bg-white">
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
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-6 py-6">
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    Explore Our Security &amp; Automation Product Catalog
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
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
                {products.map((product, idx) => (
                  <motion.div
                    key={product.id}
                    initial={{ y: 38, opacity: 0 }}
                    whileInView={{ y: 0, opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      type: 'spring',
                      stiffness: 220,
                      damping: 24,
                      delay: idx * 0.12,
                    }}
                    className="flex h-full"
                  >
                    <ProductCard product={product} />
                  </motion.div>
                ))}
              </ResponsiveGrid>
            )}
          </div>
        </section>

        {/* ── 5. Featured Projects (Stage Depth Reveal) ──────────────────── */}
        <section className="section-padding overflow-x-hidden border-t border-slate-200 bg-surface-canvas">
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
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-slate-500">
                No featured projects yet.
              </div>
            ) : (
              <motion.div
                initial={{ scale: 0.96, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <ProjectCoverflowCarousel projects={projects} />
              </motion.div>
            )}
          </div>
        </section>

        {/* ── 6. Why Choose INTAM SOLUTIONS (Alternating Up/Down Checkerboard Wave) ── */}
        <section className="section-padding overflow-x-hidden border-t border-slate-200 bg-white">
          <div className="container-custom">
            <SectionHeader
              kicker="Why Choose INTAM SOLUTIONS"
              title="Engineered for Long-Term Operational Confidence"
              description="Organizations choose INTAM SOLUTIONS for disciplined execution, clean engineering standards, and responsive post-installation support."
            />

            <ResponsiveGrid cols={4}>
              {WHY_CHOOSE_ITEMS.map(({ icon: WhyIcon, title, desc }, idx) => (
                <motion.article
                  key={title}
                  initial={{ y: idx % 2 === 0 ? -26 : 26, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.54,
                    delay: idx * 0.1,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="intam-card flex h-full flex-col items-start p-6"
                >
                  <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl border border-brand-100 bg-surface-sky text-brand-600">
                    <WhyIcon size={20} />
                  </span>
                  <h3 className="text-base font-extrabold text-[#0F172A]">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
                </motion.article>
              ))}
            </ResponsiveGrid>
          </div>
        </section>

        {/* ── 7. Latest Insights & Blogs Marquee ─────────────────────────── */}
        {blogs.length > 0 && (
          <section className="section-padding overflow-x-hidden border-t border-slate-200 bg-[#F8FAFC]">
            <div className="container-custom">
              <SectionHeader
                kicker="Technical Insights & Guides"
                title="Latest Insights &amp; Engineering Blogs"
                description="Continuous stream of field security checklists, smart automation guides, and software architecture insights."
                actionLabel="View All Articles"
                actionHref="/blog"
              />
            </div>

            <div className="w-full">
              <BlogMarquee pages={blogs} />
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
