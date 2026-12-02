'use client';
import React from 'react';
import Link from 'next/link';
import {
  motion,
  useAnimate,
  useReducedMotion,
  type AnimationPlaybackControls,
} from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Cpu,
  FileText,
  FolderKanban,
  Globe,
  Layers,
  MapPin,
  Network,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  User as UserIcon,
  Wrench,
  AlertCircle,
} from 'lucide-react';
import type { Product, Service, Project, CareerPost, Page } from '@/types';

// ── Safe Image URL Validator (prevents 404s on placeholder strings like "string") ──
export function resolveImageUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return null;
}

// ── Shared Icon Resolver ────────────────────────────────────────────────────
const ICON_MAP: Record<string, React.ComponentType<{ size?: number | string; className?: string }>> = {
  ShieldCheck,
  Cpu,
  Wrench,
  Network,
  Building2,
  Code2,
  Layers,
  Globe,
  Box,
  Sparkles,
  FolderKanban,
  Briefcase,
  FileText,
};

export function RenderServiceIcon({
  icon,
  className = 'h-6 w-6',
}: {
  icon?: string;
  className?: string;
}) {
  if (!icon) {
    return <ShieldCheck size={22} className={className} />;
  }
  const MatchedIcon = ICON_MAP[icon.trim()];
  if (MatchedIcon) {
    return <MatchedIcon size={22} className={className} />;
  }
  return <span className="text-2xl leading-none">{icon}</span>;
}

// ── Blog Content Parser (shared between public Blog views & cards) ──────────
export interface PublicBlogContent {
  body: string;
  excerpt: string;
  category: string;
  tags: string[];
  featuredImage: string;
  author: string;
  authorName: string;
  authorRole?: string;
  readTime: string;
}

function splitAuthorAndRole(
  rawAuthor: string,
  explicitRole?: unknown,
): { authorName: string; authorRole?: string } {
  const roleStr =
    typeof explicitRole === 'string' && explicitRole.trim() ? explicitRole.trim() : undefined;
  const separators = [' · ', ' | ', ' — ', ' – '];
  for (const sep of separators) {
    if (rawAuthor.includes(sep)) {
      const [namePart, ...rest] = rawAuthor.split(sep);
      const parsedRole = rest.join(sep).trim();
      return {
        authorName: namePart.trim() || rawAuthor,
        authorRole: roleStr ?? (parsedRole || undefined),
      };
    }
  }
  return { authorName: rawAuthor, authorRole: roleStr };
}

function estimateReadTime(text: string, fallback = '4 min read'): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return fallback;
  const minutes = Math.max(1, Math.round(words / 200));
  return `${minutes} min read`;
}

export function parsePublicBlogContent(
  rawContent?: string,
  fallbackMetaDescription?: string,
): PublicBlogContent {
  const defaultAuthor = 'INTAM Engineering Team';
  if (!rawContent) {
    return {
      body: '',
      excerpt: fallbackMetaDescription ?? '',
      category: 'Engineering & Security',
      tags: [],
      featuredImage: '',
      author: defaultAuthor,
      authorName: defaultAuthor,
      authorRole: undefined,
      readTime: '4 min read',
    };
  }
  try {
    const parsed = JSON.parse(rawContent);
    if (parsed && typeof parsed === 'object') {
      const body = typeof parsed.body === 'string' ? parsed.body : '';
      const rawAuthor =
        typeof parsed.author === 'string' && parsed.author.trim()
          ? parsed.author.trim()
          : defaultAuthor;
      const { authorName, authorRole } = splitAuthorAndRole(
        rawAuthor,
        parsed.authorRole ?? parsed.role,
      );
      return {
        body,
        excerpt:
          typeof parsed.excerpt === 'string' && parsed.excerpt.trim()
            ? parsed.excerpt
            : fallbackMetaDescription || body.slice(0, 180),
        category:
          typeof parsed.category === 'string' && parsed.category.trim()
            ? parsed.category
            : 'Engineering & Security',
        tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
        featuredImage:
          typeof parsed.featuredImage === 'string'
            ? parsed.featuredImage
            : typeof parsed.imageUrl === 'string'
              ? parsed.imageUrl
              : '',
        author: rawAuthor,
        authorName,
        authorRole,
        readTime:
          typeof parsed.readTime === 'string' && parsed.readTime.trim()
            ? parsed.readTime
            : estimateReadTime(body, '5 min read'),
      };
    }
  } catch {
    // Plain text content fallback
  }
  return {
    body: rawContent,
    excerpt: fallbackMetaDescription || rawContent.slice(0, 180),
    category: 'Engineering & Security',
    tags: [],
    featuredImage: '',
    author: defaultAuthor,
    authorName: defaultAuthor,
    authorRole: undefined,
    readTime: estimateReadTime(rawContent, '4 min read'),
  };
}

// ── 1. Breadcrumbs ──────────────────────────────────────────────────────────
export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({
  items,
  variant = 'dark',
}: {
  items: BreadcrumbItem[];
  variant?: 'dark' | 'light';
}) {
  const textBase =
    variant === 'dark'
      ? 'text-brand-200/80 hover:text-white'
      : 'text-[#53647d] hover:text-brand-600';
  const activeColor = variant === 'dark' ? 'text-white font-bold' : 'text-navy-ink font-bold';
  const sepColor = variant === 'dark' ? 'text-white/35' : 'text-slate-400';

  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
        <li>
          <Link href="/" className={`transition-colors ${textBase}`}>
            Home
          </Link>
        </li>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              <ChevronRight size={13} className={sepColor} aria-hidden="true" />
              {item.href && !isLast ? (
                <Link href={item.href} className={`transition-colors ${textBase}`}>
                  {item.label}
                </Link>
              ) : (
                <span className={activeColor} aria-current={isLast ? 'page' : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ── 2. HeroSection ──────────────────────────────────────────────────────────
export interface HeroStep {
  step: string;
  label: string;
}

export interface HeroSectionProps {
  eyebrow: string;
  title: string;
  highlight?: string;
  description: string;
  breadcrumbs?: BreadcrumbItem[];
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  badgeText?: string;
  asideTitle?: string;
  asideSubtitle?: string;
  asideSteps?: HeroStep[];
  children?: React.ReactNode;
}

const heroContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.36,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
};

export function HeroSection({
  eyebrow,
  title,
  highlight,
  description,
  breadcrumbs,
  primaryCta,
  secondaryCta,
  badgeText,
  asideTitle,
  asideSubtitle,
  asideSteps,
  children,
}: HeroSectionProps) {
  const hasAside = Boolean((asideSteps && asideSteps.length > 0) || children);

  return (
    <section className="info-hero-surface mt-2">
      <div
        className={`relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-6 py-14 lg:py-20 ${hasAside ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,390px)] lg:gap-12' : ''
          }`}
      >
        <motion.div
          variants={heroContainerVariants}
          initial="hidden"
          animate="visible"
          className="min-w-0 max-w-[680px] text-left"
        >
          {breadcrumbs && (
            <motion.div variants={heroItemVariants}>
              <Breadcrumbs items={breadcrumbs} variant="dark" />
            </motion.div>
          )}
          <motion.p variants={heroItemVariants} className="eyebrow-line mb-3.5">
            {eyebrow}
          </motion.p>
          <motion.h1
            variants={heroItemVariants}
            className="text-[clamp(2.15rem,4.6vw,3.45rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-white"
          >
            {title}{' '}
            {highlight && <span className="text-brand-300">{highlight}</span>}
          </motion.h1>
          <motion.p
            variants={heroItemVariants}
            className="mt-4 max-w-[58ch] text-[1.04rem] leading-[1.75] text-[#c3d2ea]"
          >
            {description}
          </motion.p>

          {badgeText && (
            <motion.div variants={heroItemVariants} className="mt-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold text-brand-200 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.22)]" />
                {badgeText}
              </span>
            </motion.div>
          )}

          {(primaryCta || secondaryCta) && (
            <motion.div
              variants={heroItemVariants}
              className="mt-7 flex flex-wrap items-center gap-3.5"
            >
              {primaryCta && (
                <Link
                  href={primaryCta.href}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-brand-600 px-6 py-3.5 text-[0.94rem] font-bold text-white shadow-cta transition duration-200 hover:-translate-y-0.5 hover:bg-brand-700"
                >
                  {primaryCta.label} <ArrowRight size={16} />
                </Link>
              )}
              {secondaryCta && (
                <Link
                  href={secondaryCta.href}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-white/35 bg-white/5 px-5.5 py-3.5 text-[0.94rem] font-bold text-white backdrop-blur-sm transition duration-200 hover:border-white/65 hover:bg-white/12"
                >
                  {secondaryCta.label}
                </Link>
              )}
            </motion.div>
          )}
        </motion.div>

        {asideSteps && asideSteps.length > 0 ? (
          <motion.aside
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[400px] rounded-[18px] border border-white/18 bg-white/10 p-6 shadow-panel backdrop-blur-md"
          >
            {asideSubtitle && (
              <span className="text-[0.78rem] font-extrabold uppercase tracking-wider text-brand-300">
                {asideSubtitle}
              </span>
            )}
            {asideTitle && (
              <h2 className="mt-1.5 mb-5 text-[1.3rem] font-bold tracking-[-0.015em] text-white">
                {asideTitle}
              </h2>
            )}
            <ul className="relative grid gap-4">
              {asideSteps.map((item) => (
                <li
                  key={item.step}
                  className="relative flex items-center gap-3.5 text-[0.93rem] font-semibold text-[#e6eefb]"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-extrabold text-white shadow-[0_0_0_5px_rgba(37,99,235,0.28)]">
                    {item.step}
                  </span>
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </motion.aside>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

// ── 2b. AnimatedVideoBanner (Compact Full-Width Video Header) ───────────────
export interface AnimatedVideoBannerProps {
  title: string;
  highlight?: string;
  subtitle?: string;
  eyebrow?: string;
  breadcrumbs?: BreadcrumbItem[];
  videoSrc?: string;
  posterSrc?: string;
}

const DEFAULT_AMBIENT_VIDEO =
  'https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-futuristic-devices-99786-large.mp4';

export function AnimatedVideoBanner({
  title,
  highlight,
  subtitle,
  eyebrow,
  breadcrumbs,
  videoSrc = DEFAULT_AMBIENT_VIDEO,
  posterSrc,
}: AnimatedVideoBannerProps) {
  const [videoFailed, setVideoFailed] = React.useState(false);

  return (
    <section
      aria-label={`${title}${highlight ? ` ${highlight}` : ''}`}
      className="relative w-full overflow-hidden border-b border-slate-800/80 bg-[#0F172A] text-white"
    >
      {/* Ambient Background Motion + Autoplay Muted Loop Video */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        {/* Animated royal-blue & slate ambient glow mesh */}
        <div
          className="animate-ambient-drift absolute -inset-12 opacity-90"
          style={{
            background:
              'radial-gradient(ellipse at 22% 40%, rgba(29, 78, 216, 0.36) 0%, transparent 55%), radial-gradient(ellipse at 80% 60%, rgba(37, 99, 235, 0.24) 0%, transparent 50%)',
          }}
        />

        {/* Subtle architectural coordinate grid */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(rgba(148, 163, 184, 0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.10) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        {/* Ambient Loop Video */}
        {!videoFailed && videoSrc && (
          <video
            ref={(el) => {
              if (el) {
                el.muted = true;
              }
            }}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster={posterSrc}
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-luminosity"
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        )}

        {/* Enterprise contrast scrim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(15, 23, 42, 0.94) 0%, rgba(15, 23, 42, 0.80) 55%, rgba(15, 23, 42, 0.90) 100%)',
          }}
        />
      </div>

      {/* Overlay Breadcrumb & Title */}
      <motion.div
        variants={heroContainerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 mx-auto flex min-h-[200px] w-full max-w-7xl flex-col justify-center px-6 py-9 sm:min-h-[228px] sm:py-11"
      >
        {breadcrumbs && (
          <motion.div variants={heroItemVariants}>
            <Breadcrumbs items={breadcrumbs} variant="dark" />
          </motion.div>
        )}

        {eyebrow && (
          <motion.div variants={heroItemVariants} className="mb-2 inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400 shadow-[0_0_0_3px_rgba(96,165,250,0.22)]" />
            <span className="text-[0.7rem] font-extrabold uppercase tracking-[0.14em] text-brand-300">
              {eyebrow}
            </span>
          </motion.div>
        )}

        <motion.h1
          variants={heroItemVariants}
          className="max-w-3xl text-[clamp(1.8rem,3.5vw,2.65rem)] font-extrabold leading-[1.12] tracking-[-0.03em] text-white"
        >
          {title} {highlight && <span className="text-brand-300">{highlight}</span>}
        </motion.h1>

        {subtitle && (
          <motion.p
            variants={heroItemVariants}
            className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-[0.95rem]"
          >
            {subtitle}
          </motion.p>
        )}
      </motion.div>
    </section>
  );
}

// ── 3. SectionHeader ────────────────────────────────────────────────────────
export function SectionHeader({
  kicker,
  title,
  description,
  actionLabel,
  actionHref,
  align = 'left',
}: {
  kicker?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  align?: 'left' | 'center';
}) {
  if (align === 'center') {
    return (
      <div className="mx-auto mb-10 max-w-[680px] text-center">
        {kicker && <p className="section-kicker mb-2">{kicker}</p>}
        <h2 className="text-[clamp(1.65rem,3.1vw,2.2rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#0F172A]">
          {title}
        </h2>
        {description && (
          <p className="mt-2.5 text-[0.95rem] leading-[1.68] text-slate-600">{description}</p>
        )}
      </div>
    );
  }

  return (
    <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="max-w-[660px]">
        {kicker && <p className="section-kicker mb-1.5">{kicker}</p>}
        <h2 className="text-[clamp(1.65rem,3.1vw,2.2rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#0F172A]">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-[0.95rem] leading-[1.68] text-slate-600">{description}</p>
        )}
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-1.5 text-[0.88rem] font-bold text-brand-600 transition hover:text-brand-700 hover:underline whitespace-nowrap"
        >
          {actionLabel} <ArrowRight size={15} />
        </Link>
      )}
    </div>
  );
}

// ── 4. ResponsiveGrid ───────────────────────────────────────────────────────
export function ResponsiveGrid({
  cols = 3,
  children,
  className = '',
}: {
  cols?: 2 | 3 | 4;
  children: React.ReactNode;
  className?: string;
}) {
  const colClass =
    cols === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : cols === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return <div className={`grid gap-6 ${colClass} ${className}`}>{children}</div>;
}

// ── 5. StatsSection ─────────────────────────────────────────────────────────
export interface StatItem {
  label: string;
  value: string;
}

export function StatsSection({ stats }: { stats: StatItem[] }) {
  return (
    <section className="border-y border-slate-200 bg-white">
      <div className="container-custom py-10">
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-5 py-5 text-center shadow-card transition duration-200 hover:border-brand-200 hover:bg-white"
            >
              <div className="text-[clamp(1.75rem,3vw,2.35rem)] font-extrabold tracking-tight text-brand-600">
                {s.value}
              </div>
              <div className="mt-1 text-xs font-bold uppercase tracking-[0.1em] text-slate-600">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── 6. CTASection ───────────────────────────────────────────────────────────
export function CTASection({
  eyebrow = 'One coordinated engineering plan',
  title,
  description,
  primaryLabel = 'Get in Touch',
  primaryHref = '/contact',
  secondaryLabel,
  secondaryHref,
  id,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  id?: string;
}) {
  return (
    <section id={id} className="info-band-surface py-14 lg:py-16">
      <div className="container-custom relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-[640px]">
          <p className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-brand-300">
            {eyebrow}
          </p>
          <h2 className="text-[clamp(1.65rem,3vw,2.25rem)] font-extrabold leading-[1.18] tracking-[-0.025em] text-white">
            {title}
          </h2>
          <p className="mt-2.5 text-[0.98rem] leading-relaxed text-[#c4d3ea]">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3.5 shrink-0">
          <Link
            href={primaryHref}
            className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-brand-600 px-6 py-3.5 text-sm font-bold text-white shadow-cta transition duration-200 hover:-translate-y-0.5 hover:bg-brand-500"
          >
            {primaryLabel} <ArrowRight size={15} />
          </Link>
          {secondaryLabel && secondaryHref && (
            <Link
              href={secondaryHref}
              className="inline-flex items-center justify-center gap-2 rounded-[10px] border-2 border-white/75 bg-transparent px-6 py-3.5 text-sm font-bold text-white transition duration-200 hover:bg-white/12"
            >
              {secondaryLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

// ── 7. ProductCard ──────────────────────────────────────────────────────────
export function ProductCard({
  product,
  onViewDetails,
}: {
  product: Product;
  onViewDetails?: (product: Product) => void;
}) {
  return (
    <article className="intam-card group flex h-full w-full flex-col overflow-hidden rounded-[14px]">
      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-[#F8FAFC] px-4 py-2.5 text-[0.6rem] font-extrabold tracking-[0.12em] text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
          INTAM HARDWARE &amp; SYSTEMS
        </span>
        <span className="grid h-7 w-7 place-items-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
          <ShieldCheck size={14} />
        </span>
      </div>

      {/* Product Visual */}
      <div className="relative grid h-52 w-full place-items-center overflow-hidden bg-slate-100">
        {resolveImageUrl(product.imageUrl) ? (
          <img
            src={resolveImageUrl(product.imageUrl)!}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-slate-400">
            <span className="grid h-16 w-16 place-items-center rounded-2xl border border-slate-200 bg-white shadow-sm">
              <Box size={34} strokeWidth={1.4} className="text-brand-600" />
            </span>
            <span className="text-[0.62rem] font-extrabold uppercase tracking-[0.14em] text-slate-500">
              Enterprise Grade
            </span>
          </div>
        )}
        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-1 text-[0.62rem] font-bold text-slate-700 shadow-sm backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Available
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[0.62rem] font-extrabold uppercase tracking-[0.08em] text-brand-700">
              Catalog Solution
            </span>
            {product.slug && (
              <span className="truncate font-mono text-[0.62rem] text-slate-400">
                {product.slug}
              </span>
            )}
          </div>

          <h3 className="text-[1.06rem] font-extrabold leading-snug tracking-[-0.015em] text-[#0F172A] transition-colors group-hover:text-brand-600">
            {product.name}
          </h3>

          {(product.shortDescription || product.description) && (
            <p className="mt-2 text-[0.86rem] leading-relaxed text-slate-600 line-clamp-2">
              {product.shortDescription || product.description}
            </p>
          )}

          {Array.isArray(product.features) && product.features.length > 0 && (
            <ul className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3">
              {product.features.slice(0, 3).map((feature, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-600" />
                  <span className="line-clamp-1">{feature}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-5 flex items-center gap-2 border-t border-slate-200/80 pt-3.5">
          {onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails(product)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-bold text-[#0F172A] transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            >
              View Details
            </button>
          )}
          <Link
            href={`/contact?product=${encodeURIComponent(product.slug || product.name)}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700"
          >
            Request Quote <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
}

// ── 8. ServiceCard ──────────────────────────────────────────────────────────
export function ServiceCard({
  service,
  onViewDetails,
  className = '',
}: {
  service: Service;
  onViewDetails?: (service: Service) => void;
  className?: string;
}) {
  return (
    <article
      id={service.slug || undefined}
      className={`intam-card group flex h-full w-full min-h-[250px] flex-col p-7 ${className}`}
    >
      <div className="mb-5 flex items-center justify-between">
        <span
          aria-hidden="true"
          className="grid h-12 w-12 place-items-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white"
        >
          <RenderServiceIcon icon={service.icon} />
        </span>
        <span className="rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-wider text-slate-600">
          Enterprise Service
        </span>
      </div>

      <h3 className="text-[1.14rem] font-extrabold tracking-[-0.015em] text-[#0F172A] transition-colors group-hover:text-brand-600">
        {service.name}
      </h3>

      {service.description ? (
        <p className="mt-2.5 text-[0.92rem] leading-[1.7] text-slate-600 line-clamp-3">
          {service.description}
        </p>
      ) : (
        <p className="mt-2.5 text-[0.92rem] leading-[1.7] text-slate-600">
          End-to-end site consultation, system architecture, deployment, and preventive maintenance
          tailored to your facility.
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4 mt-5">
        {onViewDetails ? (
          <button
            type="button"
            onClick={() => onViewDetails(service)}
            className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-brand-600 transition hover:text-brand-700"
          >
            Service Scope <ArrowUpRight size={14} />
          </button>
        ) : (
          <Link
            href={`/services#${service.slug || ''}`}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-600 group-hover:text-brand-700"
          >
            Explore Service <ArrowRight size={13} />
          </Link>
        )}

        <Link
          href={`/contact?service=${encodeURIComponent(service.slug || service.name)}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 transition hover:text-brand-600"
        >
          Inquire →
        </Link>
      </div>
    </article>
  );
}

/**
 * Curved Arch Carousel for Home Page Service Cards:
 * - Arranges cards along an upward curved arch (rotate -24deg to +24deg with
 *   parabolic vertical drop at the outer edges; no rainbow graphics/colors).
 * - Continuously glides cards smoothly along the curved arch (pausing during
 *   active drag, and respecting prefers-reduced-motion).
 * - Interactive cursor-driven white fade: cards furthest from the cursor fade
 *   toward pure white (opacity dropping + white veil up to 85%), while the
 *   closest card becomes sharp, vivid, and elevated.
 * - Supports left/right navigation arrows, drag scrubbing, and click-to-focus.
 */
export function ServiceCurvedArchCarousel({
  services,
  onViewDetails,
}: {
  services: Service[];
  onViewDetails?: (service: Service) => void;
}) {
  const count = services.length;
  const prefersReducedMotion = useReducedMotion();
  const stageRef = React.useRef<HTMLDivElement | null>(null);

  // Continuous unbounded arch offset for seamless circular movement
  const [offset, setOffset] = React.useState<number>(() =>
    count >= 3 ? Math.floor(count / 2) : 0,
  );
  const offsetRef = React.useRef<number>(offset);
  const targetOffsetRef = React.useRef<number | null>(null);
  const isDraggingRef = React.useRef<boolean>(false);

  // Normalized cursor X across stage [-1 (far left) .. 0 (center) .. +1 (far right)]
  const [cursorNorm, setCursorNorm] = React.useState<number>(0);
  const [isHovering, setIsHovering] = React.useState(false);
  const [cardStepPx, setCardStepPx] = React.useState<number>(215);
  const pointerDragRef = React.useRef<{ startX: number; startOffset: number; moved: boolean } | null>(
    null,
  );

  React.useEffect(() => {
    const updateStep = () => {
      const width =
        stageRef.current?.clientWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1200);
      if (width < 640) {
        setCardStepPx(125);
      } else if (width < 1024) {
        setCardStepPx(175);
      } else {
        setCardStepPx(225);
      }
    };
    updateStep();
    window.addEventListener('resize', updateStep);
    return () => window.removeEventListener('resize', updateStep);
  }, []);

  React.useEffect(() => {
    if (count <= 1 || prefersReducedMotion) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (!isDraggingRef.current) {
        if (targetOffsetRef.current !== null) {
          const diff = targetOffsetRef.current - offsetRef.current;
          if (Math.abs(diff) < 0.002) {
            offsetRef.current = targetOffsetRef.current;
            targetOffsetRef.current = null;
          } else {
            offsetRef.current += diff * (1 - Math.exp(-10 * dt));
          }
        } else {
          // Continuous smooth movement along the curved arch
          offsetRef.current += 0.24 * dt;
        }
        setOffset(offsetRef.current);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [count, prefersReducedMotion]);

  if (count === 0) return null;

  const moveToTarget = (nextTarget: number) => {
    if (prefersReducedMotion) {
      targetOffsetRef.current = null;
      offsetRef.current = nextTarget;
      setOffset(nextTarget);
    } else {
      targetOffsetRef.current = nextTarget;
    }
  };

  const handlePrev = () => {
    const base = targetOffsetRef.current ?? offsetRef.current;
    moveToTarget(Math.round(base) - 1);
  };

  const handleNext = () => {
    const base = targetOffsetRef.current ?? offsetRef.current;
    moveToTarget(Math.round(base) + 1);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const ratio = (e.clientX - rect.left) / rect.width; // 0..1
    const clamped = Math.max(-1, Math.min(1, (ratio - 0.5) * 2));
    setCursorNorm(clamped);
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setCursorNorm(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input')) return;
    targetOffsetRef.current = null;
    isDraggingRef.current = true;
    pointerDragRef.current = {
      startX: e.clientX,
      startOffset: offsetRef.current,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDragRef.current) return;
    const dx = e.clientX - pointerDragRef.current.startX;
    if (Math.abs(dx) > 6) {
      pointerDragRef.current.moved = true;
    }
    const deltaCards = -dx / Math.max(cardStepPx, 120);
    const nextOffset = pointerDragRef.current.startOffset + deltaCards;
    offsetRef.current = nextOffset;
    setOffset(nextOffset);
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    if (!pointerDragRef.current) return;
    const wasMoved = pointerDragRef.current.moved;
    pointerDragRef.current = null;
    if (wasMoved) {
      moveToTarget(Math.round(offsetRef.current));
    }
  };

  const baseIndex = Math.floor(offset);
  const visibleSlots =
    count === 1 ? [0] : [-3, -2, -1, 0, 1, 2, 3].map((slotShift) => baseIndex + slotShift);

  return (
    <div
      className="relative select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Arch Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative mx-auto flex h-[430px] w-full max-w-[1180px] cursor-grab items-center justify-center overflow-hidden px-4 py-6 active:cursor-grabbing sm:h-[455px]"
      >
        {/* Left & Right Arrow Controls */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous service"
              className="absolute left-2 top-1/2 z-40 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white/95 text-[#0F172A] shadow-md-soft backdrop-blur-md transition duration-200 hover:scale-105 hover:border-brand-500 hover:bg-brand-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 sm:left-4"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next service"
              className="absolute right-2 top-1/2 z-40 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white/95 text-[#0F172A] shadow-md-soft backdrop-blur-md transition duration-200 hover:scale-105 hover:border-brand-500 hover:bg-brand-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 sm:right-4"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Cards arranged along an upward curved arch with continuous glide */}
        {visibleSlots.map((slotId) => {
          const serviceIndex = ((slotId % count) + count) % count;
          const service = services[serviceIndex];
          const rel = count === 1 ? 0 : slotId - offset;
          const absRel = Math.abs(rel);
          const isVisible = absRel <= 2.55;

          // Normalize arch span [-1..1] across visible slots [-2..+2]
          const archNorm = Math.max(-1, Math.min(1, rel / 2));

          // Rotate smoothly from -24deg (far left) to +24deg (far right)
          const rotateDeg = prefersReducedMotion ? 0 : archNorm * 24;
          // Parabolic vertical drop: 0px at center peak, dropping cleanly toward outer edges
          const parabolicY = prefersReducedMotion ? 0 : archNorm * archNorm * 92;
          const xPx = rel * cardStepPx;

          // Cursor-driven white fade: compare card's normalized X position to cursorNorm
          const cardPosNorm = Math.max(-1, Math.min(1, rel / 2));
          const cursorDist = Math.abs(cardPosNorm - cursorNorm);
          const maxSpan = 1.65;
          const fadeRatio = Math.max(0, Math.min(1, cursorDist / maxSpan));

          // Closest card becomes sharp, vivid, and elevated; furthest fades toward pure white (up to 85% veil)
          const isClosestToCursor = isHovering ? cursorDist < 0.36 : absRel < 0.4;
          const edgeFadeOut = absRel > 2.0 ? Math.max(0, 1 - (absRel - 2.0) / 0.55) : 1;
          const cardOpacity = isVisible
            ? Math.max(0.42, 1 - fadeRatio * 0.56) * edgeFadeOut
            : 0;
          const whiteVeilOpacity = Math.min(0.85, Math.pow(fadeRatio, 1.15) * 0.85);
          const elevationLift = isClosestToCursor ? -12 : 0;
          const scale = 1 - Math.abs(archNorm) * 0.08 + (isClosestToCursor ? 0.03 : 0);
          const zIndex = isClosestToCursor ? 35 : Math.max(5, 30 - Math.round(absRel * 8));

          return (
            <div
              key={slotId}
              style={{
                zIndex,
                transform: `translate3d(${xPx}px, ${parabolicY - 14}px, 0) rotate(${rotateDeg}deg)`,
                transformOrigin: 'center bottom',
                pointerEvents: isVisible ? 'auto' : 'none',
              }}
              className="absolute w-[275px] will-change-transform sm:w-[310px]"
            >
              <motion.div
                initial={false}
                animate={{
                  y: elevationLift,
                  scale,
                  opacity: cardOpacity,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 26,
                  mass: 0.85,
                }}
                className={`relative overflow-hidden rounded-[14px] transition-shadow duration-300 ${isClosestToCursor
                  ? 'shadow-[0_24px_52px_-12px_rgba(15,23,42,0.22),0_0_0_1px_rgba(29,78,216,0.28)]'
                  : 'shadow-card'
                  }`}
              >
                <ServiceCard
                  service={service}
                  onViewDetails={absRel < 0.4 ? onViewDetails : undefined}
                  className={
                    isClosestToCursor
                      ? 'border-brand-300 hover:translate-y-0'
                      : 'pointer-events-none hover:translate-y-0'
                  }
                />

                {/* Cursor-driven Pure White Veil Overlay (0% closest -> up to 85% furthest) */}
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: whiteVeilOpacity }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-20 rounded-[14px] bg-white"
                />

                {absRel >= 0.4 && (
                  <button
                    type="button"
                    aria-label={`Focus ${service.name}`}
                    onClick={() => moveToTarget(slotId)}
                    className="absolute inset-0 z-30 cursor-pointer rounded-[14px]"
                  />
                )}
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── 9. ProjectCard & ProjectCoverflowCarousel ───────────────────────────────
export function ProjectCard({
  project,
  onViewDetails,
  isActive = false,
  className = '',
}: {
  project: Project;
  onViewDetails?: (project: Project) => void;
  isActive?: boolean;
  className?: string;
}) {
  return (
    <article
      className={`intam-card group flex flex-col overflow-hidden ${isActive
        ? 'border-brand-300/90 shadow-[0_26px_58px_rgba(15,27,51,0.18)] ring-1 ring-brand-500/15 before:scale-x-100'
        : ''
        } ${className}`}
    >
      {/* Thumbnail */}
      <div className="relative h-52 overflow-hidden bg-navy-deep">
        {resolveImageUrl(project.imageUrl) ? (
          <img
            src={resolveImageUrl(project.imageUrl)!}
            alt={project.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-[#0f1f3d] via-[#152c55] to-[#1d4ed8] text-white">
            <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-white/10 text-brand-200 backdrop-blur-sm">
              <FolderKanban size={26} />
            </span>
            <small className="text-[0.62rem] font-extrabold uppercase tracking-[0.14em] text-brand-200">
              INTEGRATED DEPLOYMENT
            </small>
          </div>
        )}
        {project.isFeatured && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1 text-[0.65rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
            <Sparkles size={11} /> Featured
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-6">
        {project.client && (
          <p className="mb-1.5 text-[0.68rem] font-extrabold uppercase tracking-[0.1em] text-brand-600">
            {project.client}
          </p>
        )}

        <h3
          className={`text-[1.12rem] font-extrabold tracking-[-0.015em] transition-colors group-hover:text-brand-600 ${isActive ? 'text-brand-600' : 'text-navy-ink'
            }`}
        >
          {project.title}
        </h3>

        {project.description && (
          <p className="mt-2 text-sm leading-relaxed text-[#44546d] line-clamp-3">
            {project.description}
          </p>
        )}

        {Array.isArray(project.technologies) && project.technologies.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {project.technologies.slice(0, 5).map((tech) => (
              <li
                key={tech}
                className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                {tech}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-slate-200/80 pt-4 mt-5">
          {onViewDetails ? (
            <button
              type="button"
              onClick={() => onViewDetails(project)}
              className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-brand-600 transition hover:text-brand-700"
            >
              Case Study Details <ArrowUpRight size={14} />
            </button>
          ) : (
            <Link
              href={`/projects/${encodeURIComponent(project.slug || project.id)}`}
              className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-brand-600 transition hover:text-brand-700"
            >
              View Case Study <ArrowRight size={13} />
            </Link>
          )}

          {project.startDate && (
            <span className="text-[0.72rem] font-medium text-slate-400">
              {String(project.startDate).slice(0, 4)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Overlapping Stacked Carousel (Coverflow / 3D Depth Slider) for Project Cards.
 *
 * - Center card sits at full scale & foreground z-index with elevated shadow.
 * - Neighboring left/right cards overlap behind the center card with 3D Y-axis
 *   perspective rotation, scale depth, and click-to-center navigation.
 * - Supports circular wrap-around, keyboard arrows, touch/pointer swipe, and
 *   hover-paused auto-rotation.
 */
export function ProjectCoverflowCarousel({
  projects,
  onViewDetails,
  autoPlayMs = 5500,
}: {
  projects: Project[];
  onViewDetails?: (project: Project) => void;
  autoPlayMs?: number;
}) {
  const count = projects.length;
  const [activeIndex, setActiveIndex] = React.useState<number>(() => (count >= 3 ? 1 : 0));
  const [isPaused, setIsPaused] = React.useState(false);
  const pointerStartX = React.useRef<number | null>(null);
  const didInitCenter = React.useRef(count >= 3);

  React.useEffect(() => {
    if (count >= 3 && !didInitCenter.current) {
      didInitCenter.current = true;
      setActiveIndex(1);
    } else if (count > 0 && activeIndex >= count) {
      setActiveIndex(0);
    }
  }, [count, activeIndex]);

  const safeActive = count > 0 ? ((activeIndex % count) + count) % count : 0;

  const goNext = React.useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = React.useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  React.useEffect(() => {
    if (count <= 1 || isPaused || autoPlayMs <= 0) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(goNext, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [count, isPaused, autoPlayMs, goNext]);

  if (count === 0) return null;

  const getCircularOffset = (index: number): number => {
    if (count === 1) return 0;
    if (count === 2) {
      if (index === safeActive) return 0;
      return index > safeActive ? 1 : -1;
    }
    let diff = (index - safeActive) % count;
    if (diff < 0) diff += count;
    if (diff > Math.floor(count / 2)) {
      diff -= count;
    }
    return diff;
  };

  const getSlideStyle = (offset: number): React.CSSProperties => {
    if (offset === 0) {
      return {
        transform: 'translate3d(0, 0, 0) scale(1) rotateY(0deg)',
        zIndex: 30,
        opacity: 1,
        filter: 'none',
      };
    }
    if (offset === -1) {
      return {
        transform:
          'translate3d(calc(var(--cf-offset-1) * -1), 10px, -95px) scale(0.87) rotateY(var(--cf-rot-1))',
        zIndex: 20,
        opacity: 0.84,
        filter: 'brightness(0.97)',
      };
    }
    if (offset === 1) {
      return {
        transform:
          'translate3d(var(--cf-offset-1), 10px, -95px) scale(0.87) rotateY(calc(var(--cf-rot-1) * -1))',
        zIndex: 20,
        opacity: 0.84,
        filter: 'brightness(0.97)',
      };
    }
    if (offset === -2) {
      return {
        transform:
          'translate3d(calc(var(--cf-offset-2) * -1), 20px, -190px) scale(0.75) rotateY(var(--cf-rot-2))',
        zIndex: 10,
        opacity: 0.45,
        filter: 'brightness(0.94)',
      };
    }
    if (offset === 2) {
      return {
        transform:
          'translate3d(var(--cf-offset-2), 20px, -190px) scale(0.75) rotateY(calc(var(--cf-rot-2) * -1))',
        zIndex: 10,
        opacity: 0.45,
        filter: 'brightness(0.94)',
      };
    }
    return {
      transform: `translate3d(${offset < 0 ? '-120%' : '120%'}, 24px, -260px) scale(0.66)`,
      zIndex: 1,
      opacity: 0,
      pointerEvents: 'none',
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const deltaX = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(deltaX) >= 42) {
      if (deltaX < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured Projects Coverflow Carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="relative select-none"
    >
      {/* 3D Overlapping Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="coverflow-stage relative overflow-hidden py-4 sm:py-6"
      >
        {/* Floating Side Arrow Controls (Desktop/Tablet) */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous project"
              className="absolute left-1 top-1/2 z-40 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-[#d6e3f5] bg-white/95 text-navy-ink shadow-[0_10px_28px_rgba(15,27,51,0.12)] backdrop-blur-md transition duration-200 hover:scale-105 hover:border-brand-400 hover:bg-brand-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 md:grid lg:left-3"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next project"
              className="absolute right-1 top-1/2 z-40 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-[#d6e3f5] bg-white/95 text-navy-ink shadow-[0_10px_28px_rgba(15,27,51,0.12)] backdrop-blur-md transition duration-200 hover:scale-105 hover:border-brand-400 hover:bg-brand-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 md:grid lg:right-3"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Stacked Single-Cell Grid Deck */}
        <div className="relative z-10 grid place-items-center">
          {projects.map((project, idx) => {
            const offset = getCircularOffset(idx);
            const isCenter = offset === 0;
            const isVisibleNeighbor = Math.abs(offset) <= 2;

            return (
              <div
                key={project.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${idx + 1} of ${count}: ${project.title}`}
                aria-hidden={!isVisibleNeighbor}
                style={getSlideStyle(offset)}
                className="coverflow-slide relative flex h-full w-[84vw] max-w-[380px] self-stretch sm:max-w-[410px] lg:max-w-[430px]"
              >
                {!isCenter && isVisibleNeighbor && (
                  <button
                    type="button"
                    aria-label={`Focus project ${project.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className="absolute inset-0 z-20 cursor-pointer rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  />
                )}
                <ProjectCard
                  project={project}
                  onViewDetails={onViewDetails}
                  isActive={isCenter}
                  className={`w-full ${!isCenter
                    ? 'pointer-events-none border-[#d8e3f2] shadow-[0_14px_34px_rgba(15,27,51,0.09)] hover:translate-y-0'
                    : ''
                    }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls: Prev / Pill Indicators / Counter / Next */}
      {count > 1 && (
        <div className="mt-5 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#d6e3f5] bg-white text-navy-ink shadow-sm transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 md:hidden"
          >
            <ChevronLeft size={17} />
          </button>

          <div className="flex items-center gap-2 rounded-full border border-[#dce6f5] bg-white/90 px-3.5 py-2 shadow-sm backdrop-blur-sm">
            {projects.map((p, idx) => {
              const active = idx === safeActive;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Show project: ${p.title}`}
                  aria-current={active ? 'true' : undefined}
                  className={`h-2.5 rounded-full transition-all duration-300 ${active
                    ? 'w-8 bg-brand-600 shadow-[0_0_0_3px_rgba(37,99,235,0.16)]'
                    : 'w-2.5 bg-[#c5d4ea] hover:bg-brand-400'
                    }`}
                />
              );
            })}
            <span className="ml-1.5 border-l border-[#e2eaf5] pl-2.5 text-[0.72rem] font-extrabold tabular-nums tracking-wider text-[#526078]">
              {String(safeActive + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#d6e3f5] bg-white text-navy-ink shadow-sm transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 md:hidden"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      )}
    </section>
  );
}

// ── 10. CareerCard ──────────────────────────────────────────────────────────
export function CareerCard({
  career,
  onViewDetails,
}: {
  career: CareerPost;
  onViewDetails?: (career: CareerPost) => void;
}) {
  const typeBadgeStyles: Record<string, string> = {
    'full-time': 'border-emerald-200 bg-emerald-50 text-emerald-800',
    'part-time': 'border-amber-200 bg-amber-50 text-amber-800',
    contract: 'border-brand-200 bg-brand-50 text-brand-700',
    remote: 'border-sky-200 bg-sky-50 text-sky-800',
  };

  return (
    <article className="intam-card w-full p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {career.department && (
              <span className="rounded-md bg-brand-50 px-2.5 py-0.5 text-[0.68rem] font-extrabold uppercase tracking-wider text-brand-700">
                {career.department}
              </span>
            )}
            <span
              className={`rounded-full border px-3 py-0.5 text-[0.68rem] font-extrabold uppercase tracking-wider ${typeBadgeStyles[career.type] ?? 'border-slate-200 bg-slate-100 text-slate-700'
                }`}
            >
              {career.type.replace('-', ' ')}
            </span>
            {career.isRemote && (
              <span className="rounded-full border border-brand-200 bg-[#f0f6ff] px-2.5 py-0.5 text-[0.68rem] font-bold text-brand-700">
                Remote Friendly
              </span>
            )}
          </div>

          <h3 className="text-xl font-extrabold tracking-[-0.015em] text-navy-ink">
            {career.title}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#526078]">
            {career.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={13} className="text-brand-600" />
                {career.location}
              </span>
            )}
            {career.salary && (
              <span className="inline-flex items-center gap-1 font-bold text-navy-ink">
                Compensation: {career.salary}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails(career)}
              className="inline-flex items-center justify-center rounded-lg border border-[#d5e0f2] bg-[#f7faff] px-4 py-2.5 text-xs font-extrabold text-navy-ink transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            >
              View Role
            </button>
          )}
          <Link
            href={`/contact?subject=${encodeURIComponent(`Job Application: ${career.title}`)}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:-translate-y-0.5 hover:bg-brand-700"
          >
            Apply Now <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {career.description && (
        <p className="mt-4 text-sm leading-relaxed text-[#44546d] line-clamp-3">
          {career.description}
        </p>
      )}

      {Array.isArray(career.requirements) && career.requirements.length > 0 && (
        <div className="mt-4 border-t border-[#eef2f8] pt-3.5">
          <p className="mb-2 text-[0.68rem] font-extrabold uppercase tracking-wider text-[#64748b]">
            Key Qualifications &amp; Skills
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {career.requirements.slice(0, 6).map((req, idx) => (
              <li
                key={idx}
                className="rounded-[6px] border border-[#e3eaf6] bg-[#f6f9fe] px-2.5 py-1 text-xs font-semibold text-[#35508a]"
              >
                {req}
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

// ── 11. BlogCard ────────────────────────────────────────────────────────────
export function BlogCard({ page }: { page: Page }) {
  const parsed = parsePublicBlogContent(page.content, page.metaDescription);
  const publishedDate = page.publishedAt
    ? new Date(page.publishedAt).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    : null;

  return (
    <article className="intam-card group flex h-full w-full flex-col overflow-hidden">
      {/* Thumbnail */}
      <Link
        href={`/blog/${page.slug}`}
        className="relative block h-52 overflow-hidden bg-navy-deep"
      >
        {resolveImageUrl(parsed.featuredImage) ? (
          <img
            src={resolveImageUrl(parsed.featuredImage)!}
            alt={page.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b1730] via-[#132a52] to-[#1e40af] text-white">
            <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-white/10 text-brand-200">
              <FileText size={26} />
            </span>
            <span className="text-[0.62rem] font-extrabold uppercase tracking-[0.14em] text-brand-200">
              INTAM TECHNICAL INSIGHTS
            </span>
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[0.65rem] font-extrabold uppercase tracking-wider text-brand-700 shadow-sm backdrop-blur-sm">
          {parsed.category}
        </span>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-2.5 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#64748b]">
          {publishedDate && (
            <time className="inline-flex items-center gap-1">
              <Calendar size={12} className="text-brand-600" />
              {publishedDate}
            </time>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock size={12} className="text-brand-600" />
            {parsed.readTime}
          </span>
        </div>

        <h2 className="mb-2 text-[1.14rem] font-extrabold leading-snug tracking-[-0.015em] text-navy-ink transition-colors group-hover:text-brand-600 line-clamp-2">
          <Link href={`/blog/${page.slug}`}>{page.title}</Link>
        </h2>

        {parsed.excerpt && (
          <p className="text-sm leading-relaxed text-[#44546d] line-clamp-3">{parsed.excerpt}</p>
        )}

        {parsed.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {parsed.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-md border border-[#e3eaf6] bg-[#f6f9fe] px-2 py-0.5 text-[0.68rem] font-semibold text-[#35508a]"
              >
                <Tag size={10} />
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-[#eef2f8] pt-4 mt-5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526078]">
            <UserIcon size={12} className="text-brand-600" />
            {parsed.author}
          </span>
          <Link
            href={`/blog/${page.slug}`}
            className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-brand-600 transition group-hover:text-brand-700"
          >
            Read More <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * Full-width continuous left-to-right Latest Insights & Blogs Marquee.
 * - Uses Framer Motion `x: ['-50%', '0%']` infinite linear loop.
 * - Pauses smoothly in-place on hover or keyboard focus.
 * - Renders subtle left/right edge fade masks and full-card Links to `/blog/[slug]`.
 */
export function BlogMarquee({
  pages,
  durationSeconds = 40,
}: {
  pages: Page[];
  durationSeconds?: number;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const controlsRef = React.useRef<AnimationPlaybackControls | null>(null);

  const trackItems = React.useMemo(() => {
    if (pages.length === 0) return [];
    const repeated: Page[] = [];
    const minCardsPerHalf = 4;
    while (repeated.length < minCardsPerHalf) {
      repeated.push(...pages);
    }
    return repeated;
  }, [pages]);

  React.useEffect(() => {
    if (trackItems.length === 0 || !scope.current) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const controls = animate(
      scope.current,
      { x: ['-50%', '0%'] },
      {
        duration: durationSeconds,
        ease: 'linear',
        repeat: Infinity,
        repeatType: 'loop',
      },
    );
    controlsRef.current = controls;

    return () => {
      controls.stop();
      controlsRef.current = null;
    };
  }, [animate, durationSeconds, scope, trackItems.length]);

  const handlePause = () => {
    controlsRef.current?.pause();
  };

  const handleResume = () => {
    controlsRef.current?.play();
  };

  if (pages.length === 0) return null;

  const renderCard = (page: Page, keyPrefix: string, idx: number) => {
    const parsed = parsePublicBlogContent(page.content, page.metaDescription);
    const publishedDate = page.publishedAt
      ? new Date(page.publishedAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
      : null;

    return (
      <Link
        key={`${keyPrefix}-${page.id}-${idx}`}
        href={`/blog/${page.slug}`}
        className="intam-card group flex w-[320px] shrink-0 flex-col overflow-hidden sm:w-[370px]"
      >
        {/* Thumbnail */}
        <div className="relative h-48 overflow-hidden bg-navy-deep">
          {resolveImageUrl(parsed.featuredImage) ? (
            <img
              src={resolveImageUrl(parsed.featuredImage)!}
              alt={page.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F172A] via-[#172554] to-[#1D4ED8] text-white">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/15 bg-white/10 text-brand-200">
                <FileText size={24} />
              </span>
              <span className="text-[0.6rem] font-extrabold uppercase tracking-[0.14em] text-brand-200">
                INTAM TECHNICAL INSIGHTS
              </span>
            </div>
          )}
          <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[0.64rem] font-extrabold uppercase tracking-wider text-brand-700 shadow-sm backdrop-blur-sm">
            {parsed.category}
          </span>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-5">
          <div className="mb-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500">
            {publishedDate && (
              <time className="inline-flex items-center gap-1">
                <Calendar size={12} className="text-brand-600" />
                {publishedDate}
              </time>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock size={12} className="text-brand-600" />
              {parsed.readTime}
            </span>
          </div>

          <h3 className="mb-2 text-[1.06rem] font-extrabold leading-snug tracking-[-0.015em] text-[#0F172A] transition-colors group-hover:text-brand-600 line-clamp-2">
            {page.title}
          </h3>

          {parsed.excerpt && (
            <p className="text-sm leading-relaxed text-slate-600 line-clamp-2">{parsed.excerpt}</p>
          )}

          <div className="mt-auto flex items-center justify-between border-t border-slate-200/80 pt-3.5 mt-4">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs font-semibold text-slate-500">
              <UserIcon size={12} className="shrink-0 text-brand-600" />
              <span className="truncate">{parsed.author}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-brand-600 transition group-hover:translate-x-0.5 group-hover:text-brand-700">
              Read More <ArrowRight size={13} />
            </span>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div
      className="relative w-full overflow-hidden py-2"
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      onFocusCapture={handlePause}
      onBlurCapture={handleResume}
      aria-label="Latest Insights and Blogs Carousel"
    >
      {/* Subtle Left & Right Edge Fade Masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-12 bg-gradient-to-r from-[#F8FAFC] via-[#F8FAFC]/80 to-transparent sm:w-24 lg:w-32"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-20 w-12 bg-gradient-to-l from-[#F8FAFC] via-[#F8FAFC]/80 to-transparent sm:w-24 lg:w-32"
      />

      {/* Seamless 2-Half Marquee Track */}
      <div ref={scope} className="flex w-max will-change-transform">
        <div className="flex shrink-0 items-stretch gap-6 pr-6">
          {trackItems.map((page, idx) => renderCard(page, 'half-a', idx))}
        </div>
        <div aria-hidden="true" className="flex shrink-0 items-stretch gap-6 pr-6">
          {trackItems.map((page, idx) => renderCard(page, 'half-b', idx))}
        </div>
      </div>
    </div>
  );
}

// ── 12. EmptyState, LoadingState & ErrorState ───────────────────────────────
export function PublicEmptyState({
  title,
  message,
  actionLabel,
  actionHref,
  onReset,
}: {
  title?: string;
  message: string;
  actionLabel?: string;
  actionHref?: string;
  onReset?: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center rounded-2xl border border-dashed border-[#c3d3ea] bg-white px-6 py-14 text-center shadow-card">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-brand-100 bg-surface-sky text-brand-600">
        <Search size={24} strokeWidth={1.6} />
      </span>
      {title && <h3 className="mb-1.5 text-lg font-extrabold text-navy-ink">{title}</h3>}
      <p className="max-w-md text-sm leading-relaxed text-[#44546d]">{message}</p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-4 py-2 text-xs font-extrabold text-brand-700 transition hover:bg-brand-100"
        >
          Reset Filters
        </button>
      )}
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
        >
          {actionLabel} <ArrowRight size={13} />
        </Link>
      )}
    </div>
  );
}

export function PublicLoadingGrid({
  count = 6,
  cols = 3,
}: {
  count?: number;
  cols?: 2 | 3 | 4;
}) {
  return (
    <ResponsiveGrid cols={cols}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="intam-card animate-pulse overflow-hidden">
          <div className="h-48 bg-slate-200/80" />
          <div className="space-y-3 p-6">
            <div className="h-4 w-24 rounded bg-slate-200" />
            <div className="h-5 w-3/4 rounded bg-slate-200" />
            <div className="h-3.5 w-full rounded bg-slate-100" />
            <div className="h-3.5 w-2/3 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </ResponsiveGrid>
  );
}

export function PublicErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-10 text-center shadow-card">
      <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <AlertCircle size={24} />
      </span>
      <h3 className="text-base font-extrabold text-navy-ink">Unable to load content</h3>
      <p className="mt-1.5 text-sm text-[#526078]">{message}</p>
      <button
        type="button"
        onClick={() => (onRetry ? onRetry() : window.location.reload())}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
      >
        <RefreshCw size={14} /> Retry
      </button>
    </div>
  );
}

// ── 13. PublicDetailModal ───────────────────────────────────────────────────
export function PublicDetailModal({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close modal backdrop"
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-[#0b1730]/65 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#dce6f5] bg-white shadow-panel"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#e8eef7] bg-white/95 px-6 py-4 backdrop-blur-md">
          <div>
            {subtitle && (
              <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.12em] text-brand-600">
                {subtitle}
              </p>
            )}
            <h3 className="mt-0.5 text-lg font-extrabold text-navy-ink">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-[#e2eaf5] bg-[#f8fafd] px-3 py-1.5 text-xs font-bold text-[#526078] transition hover:border-brand-300 hover:text-brand-600"
          >
            Close ✕
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
