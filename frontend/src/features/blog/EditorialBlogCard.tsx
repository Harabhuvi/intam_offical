'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Tag,
} from 'lucide-react';
import {
  parsePublicBlogContent,
  resolveImageUrl,
  type PublicBlogContent,
} from '@/components/public';
import type { Page } from '@/types';

const EASE_EDITORIAL: [number, number, number, number] = [0.16, 1, 0.3, 1];

export interface EditorialBlogCardProps {
  page: Page;
  index: number;
  parsed?: PublicBlogContent;
}

function getAuthorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'IN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Alternating Split-Card Editorial Blog Component (TechnicalBlogShowcase):
 * Uses a distinct Framer Motion choreography from ProjectsPage:
 * 1. 3D Journal Spread Unfold + Optical Blur-to-Crisp Spring on card entrance
 *    (rotateX: 6 -> 0, scale: 0.965 -> 1, blur(5px) -> blur(0px)).
 * 2. Directional Shutter Clip-Path Wipe + Scale Settle on the featured image
 *    (unveiling outward from the center editorial spine), plus a hover sheen sweep.
 * 3. Spine-Outward Horizontal Text Cascade (staggerChildren) + Spring-Pop Topic Tags
 *    + Animated Divider Line Draw + Vertical Hover Accent Spine.
 */
export function EditorialBlogCard({
  page,
  index,
  parsed: parsedProp,
}: EditorialBlogCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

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

  const parsed = parsedProp ?? parsePublicBlogContent(page.content, page.metaDescription);
  const resolvedImage = !imageFailed ? resolveImageUrl(parsed.featuredImage) : null;

  useEffect(() => {
    setImageFailed(false);
  }, [parsed.featuredImage]);

  const isImageLeft = index % 2 === 0;
  const articleHref = `/blog/${encodeURIComponent(page.slug)}`;

  const formattedDate = (page.publishedAt || page.createdAt)
    ? new Date(page.publishedAt || page.createdAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  // 1. Card Shell: 3D Editorial Spread Unfold + Optical Focus Spring
  const cardVariants: Variants = {
    hidden: prefersReducedMotion
      ? { opacity: 1, y: 0, scale: 1, rotateX: 0 }
      : {
          opacity: 0,
          y: 38,
          scale: 0.965,
          rotateX: isMobile ? 0 : 6,
          transformPerspective: 1200,
          filter: 'blur(5px)',
        },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      rotateX: 0,
      transformPerspective: 1200,
      filter: 'blur(0px)',
      transitionEnd: { filter: 'none' },
      transition: prefersReducedMotion
        ? { duration: 0 }
        : {
            type: 'spring',
            stiffness: 165,
            damping: 23,
            mass: 0.9,
          },
    },
  };

  // 2. Image Column: Directional Curtain Clip-Path Wipe + Scale Settle
  const imageRevealVariants: Variants = {
    hidden: prefersReducedMotion
      ? { opacity: 1, scale: 1 }
      : {
          opacity: 0,
          scale: 1.07,
          clipPath: isMobile
            ? 'inset(8% 0% 8% 0% round 12px)'
            : isImageLeft
              ? 'inset(0% 20% 0% 0% round 12px)'
              : 'inset(0% 0% 0% 20% round 12px)',
        },
    visible: {
      opacity: 1,
      scale: 1,
      clipPath: 'inset(0% 0% 0% 0% round 12px)',
      transitionEnd: { clipPath: 'none' },
      transition: prefersReducedMotion
        ? { duration: 0 }
        : {
            duration: 0.68,
            delay: 0.06,
            ease: EASE_EDITORIAL,
          },
    },
  };

  // 3. Content Column Orchestrator: Spine-Outward Horizontal Cascade
  const contentContainerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.075,
        delayChildren: prefersReducedMotion ? 0 : 0.12,
      },
    },
  };

  const spineSlideX = prefersReducedMotion || isMobile ? 0 : isImageLeft ? 20 : -20;

  const editorialLineVariants: Variants = {
    hidden: prefersReducedMotion
      ? { opacity: 1, x: 0, y: 0 }
      : {
          opacity: 0,
          x: spineSlideX,
          y: isMobile ? 12 : 0,
          filter: 'blur(3px)',
        },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      filter: 'blur(0px)',
      transitionEnd: { filter: 'none' },
      transition: prefersReducedMotion
        ? { duration: 0 }
        : {
            duration: 0.5,
            ease: EASE_EDITORIAL,
          },
    },
  };

  // 4. Tags Container & Bouncy Spring-Pop Tag Chips
  const tagsListVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.05,
      },
    },
  };

  const tagChipVariants: Variants = {
    hidden: prefersReducedMotion
      ? { opacity: 1, scale: 1, y: 0 }
      : { opacity: 0, scale: 0.85, y: 8 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : {
            type: 'spring',
            stiffness: 340,
            damping: 20,
          },
    },
  };

  return (
    <motion.article
      layout={!prefersReducedMotion}
      initial="hidden"
      whileInView="visible"
      exit={
        prefersReducedMotion
          ? { opacity: 0 }
          : {
              opacity: 0,
              scale: 0.96,
              filter: 'blur(4px)',
              transition: { duration: 0.25, ease: 'easeOut' },
            }
      }
      viewport={{ once: true, amount: 0.2 }}
      variants={cardVariants}
      whileHover={
        prefersReducedMotion
          ? undefined
          : {
              y: -5,
              scale: 1.004,
              transition: { type: 'spring', stiffness: 280, damping: 22 },
            }
      }
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      style={{ transformOrigin: 'center bottom' }}
      className={`group relative grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border p-4 shadow-[0_6px_28px_-8px_rgba(11,25,44,0.07)] transition-[border-color,box-shadow] duration-500 hover:border-[#2563EB]/40 hover:shadow-[0_24px_54px_-14px_rgba(11,25,44,0.15)] sm:p-6 md:gap-7 lg:gap-10 lg:p-8 ${
        isImageLeft
          ? 'border-slate-200/90 bg-[#FFFFFF] md:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)]'
          : 'border-[#DCE8FA] bg-[#F3F8FF] md:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]'
      }`}
    >
      {/* Animated Vertical Editorial Accent Spine on Hover */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          scaleY: !prefersReducedMotion && isHovered ? 1 : 0,
          opacity: !prefersReducedMotion && isHovered ? 1 : 0,
        }}
        transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
        style={{ transformOrigin: 'center' }}
        className={`pointer-events-none absolute bottom-5 top-5 w-1 rounded-full bg-gradient-to-b from-[#60A5FA] via-[#2563EB] to-[#0B192C] ${
          isImageLeft ? 'right-0' : 'left-0'
        }`}
      />

      {/* ── Featured Image Column (~42% on Desktop, Top on Mobile) ─────────── */}
      <motion.div
        variants={imageRevealVariants}
        className={`w-full ${isImageLeft ? 'md:order-1' : 'md:order-2'}`}
      >
        <Link
          href={articleHref}
          aria-label={`Read article: ${page.title}`}
          className="relative block h-full min-h-[220px] w-full overflow-hidden rounded-xl border border-slate-200/70 bg-[#0B192C] sm:min-h-[260px] md:min-h-[290px]"
        >
          {resolvedImage ? (
            <motion.img
              src={resolvedImage}
              alt={page.title}
              loading="lazy"
              decoding="async"
              onError={() => setImageFailed(true)}
              animate={{
                scale: !prefersReducedMotion && isHovered ? 1.05 : 1,
                y: !prefersReducedMotion && isHovered ? -2 : 0,
              }}
              transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
              className="h-full w-full rounded-xl object-cover will-change-transform"
            />
          ) : (
            <motion.div
              animate={{
                scale: !prefersReducedMotion && isHovered ? 1.05 : 1,
              }}
              transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
              className="relative flex h-full min-h-[220px] w-full flex-col items-center justify-center gap-3 overflow-hidden bg-gradient-to-br from-[#0B192C] via-[#132C4E] to-[#1D4ED8] p-6 text-white sm:min-h-[260px] md:min-h-[290px]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)',
                  backgroundSize: '20px 20px',
                }}
              />
              <span className="relative grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10 text-[#60A5FA] backdrop-blur-sm">
                <BookOpen size={25} />
              </span>
              <span className="relative text-[0.66rem] font-bold uppercase tracking-[0.16em] text-blue-100/90">
                INTAM Technical Journal
              </span>
            </motion.div>
          )}

          {/* Diagonal Light Sheen Sweep on Hover */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                x: isHovered ? '140%' : '-120%',
                opacity: isHovered ? 0.55 : 0,
              }}
              transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            />
          )}

          {/* Subtle vignette & corner category badge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-t from-[#0B192C]/35 via-transparent to-transparent"
          />
          <span className="absolute left-3.5 top-3.5 inline-flex items-center rounded-full bg-[#0B192C]/85 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.09em] text-[#60A5FA] shadow-sm backdrop-blur-md">
            {parsed.category}
          </span>
        </Link>
      </motion.div>

      {/* ── Editorial Content Column (~58% on Desktop, Below on Mobile) ────── */}
      <motion.div
        variants={contentContainerVariants}
        className={`mt-5 flex flex-col justify-between md:mt-0 ${
          isImageLeft ? 'md:order-2' : 'md:order-1'
        }`}
      >
        <div>
          {/* 1. Category Pill, Published Date & Reading Time */}
          <motion.div
            variants={editorialLineVariants}
            className="mb-3 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs font-semibold text-[#64748B]"
          >
            <span className="inline-flex items-center rounded-full border border-blue-200/80 bg-[#EFF6FF] px-3 py-0.5 text-[0.7rem] font-bold uppercase tracking-[0.08em] text-[#2563EB]">
              {parsed.category}
            </span>

            {formattedDate && (
              <time
                dateTime={page.publishedAt || page.createdAt}
                className="inline-flex items-center gap-1.5"
              >
                <Calendar size={13} className="text-[#2563EB]" aria-hidden="true" />
                {formattedDate}
              </time>
            )}

            <span className="inline-flex items-center gap-1.5">
              <Clock size={13} className="text-[#2563EB]" aria-hidden="true" />
              {parsed.readTime}
            </span>
          </motion.div>

          {/* 2. Blog Title */}
          <motion.h2
            variants={editorialLineVariants}
            className="text-xl font-extrabold leading-[1.25] tracking-[-0.02em] text-[#0F172A] transition-colors duration-300 group-hover:text-[#1D4ED8] sm:text-2xl lg:text-[1.65rem]"
          >
            <Link href={articleHref} className="focus:outline-none focus-visible:underline">
              {page.title}
            </Link>
          </motion.h2>

          {/* 3. Short Excerpt */}
          {parsed.excerpt && (
            <motion.p
              variants={editorialLineVariants}
              className="mt-3 text-sm leading-[1.72] text-[#475569] line-clamp-3 sm:text-[0.95rem]"
            >
              {parsed.excerpt}
            </motion.p>
          )}

          {/* 4. Topic / Technology Tags (Spring-Pop Stagger + Magnetic Hover) */}
          {parsed.tags.length > 0 && (
            <motion.ul
              aria-label="Article topics"
              variants={tagsListVariants}
              className="mt-4 flex flex-wrap gap-2"
            >
              {parsed.tags.slice(0, 5).map((tag) => (
                <motion.li
                  key={`${page.id}-${tag}`}
                  variants={tagChipVariants}
                  whileHover={
                    prefersReducedMotion
                      ? undefined
                      : {
                          scale: 1.06,
                          x: 2,
                          transition: { type: 'spring', stiffness: 400, damping: 18 },
                        }
                  }
                  className={`inline-flex cursor-default items-center gap-1 rounded-md border px-2.5 py-1 text-[0.72rem] font-semibold transition-colors duration-200 ${
                    isImageLeft
                      ? 'border-slate-200 bg-[#F8FAFC] text-[#1E293B] hover:border-[#2563EB]/40 hover:bg-[#EFF6FF] hover:text-[#2563EB]'
                      : 'border-[#D4E3FA] bg-white text-[#1E293B] hover:border-[#2563EB]/40 hover:text-[#2563EB]'
                  }`}
                >
                  <Tag size={10} className="text-[#2563EB]" aria-hidden="true" />
                  {tag}
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>

        {/* 5. Animated Drawing Divider + Author Details & Read Full Article Button */}
        <div className="mt-6 pt-4">
          <motion.div
            aria-hidden="true"
            variants={{
              hidden: { scaleX: prefersReducedMotion ? 1 : 0, opacity: prefersReducedMotion ? 1 : 0 },
              visible: {
                scaleX: 1,
                opacity: 1,
                transition: prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.55, ease: EASE_EDITORIAL },
              },
            }}
            style={{ transformOrigin: isImageLeft ? 'left center' : 'right center' }}
            className={`mb-4 h-px w-full ${
              isImageLeft ? 'bg-slate-200/80' : 'bg-[#CFE0FA]'
            }`}
          />

          <motion.div
            variants={editorialLineVariants}
            className="flex flex-wrap items-center justify-between gap-4"
          >
            {/* Author Name & Role */}
            <div className="flex items-center gap-3">
              <motion.span
                aria-hidden="true"
                whileHover={
                  prefersReducedMotion
                    ? undefined
                    : { rotate: -6, scale: 1.08, transition: { type: 'spring', stiffness: 350 } }
                }
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0B192C] text-xs font-extrabold tracking-wide text-[#60A5FA] shadow-sm"
              >
                {getAuthorInitials(parsed.authorName)}
              </motion.span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#0F172A] sm:text-[0.82rem]">
                  {parsed.authorName}
                </p>
                {parsed.authorRole && (
                  <p className="truncate text-[0.72rem] font-medium text-[#64748B]">
                    {parsed.authorRole}
                  </p>
                )}
              </div>
            </div>

            {/* Read Full Article Button with Spring Hover & Tap Motion */}
            <motion.div
              whileHover={
                prefersReducedMotion
                  ? undefined
                  : {
                      scale: 1.03,
                      x: 2,
                      transition: { type: 'spring', stiffness: 360, damping: 20 },
                    }
              }
              whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            >
              <Link
                href={articleHref}
                className="group/btn inline-flex items-center gap-2 rounded-xl bg-[#0B192C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.09em] text-white shadow-sm transition-colors duration-200 hover:bg-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 sm:px-5"
              >
                <span>Read Full Article</span>
                <motion.span
                  aria-hidden="true"
                  animate={{ x: !prefersReducedMotion && isHovered ? 3 : 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                  className="inline-flex items-center transition-transform duration-200 group-hover/btn:translate-x-1"
                >
                  <ArrowRight size={14} />
                </motion.span>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>
    </motion.article>
  );
}

/**
 * Loading skeletons matching the alternating 42% / 58% split-card editorial layout.
 */
export function EditorialBlogSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-7 md:space-y-9" aria-busy="true" aria-label="Loading blog articles">
      {Array.from({ length: count }).map((_, index) => {
        const isImageLeft = index % 2 === 0;
        return (
          <div
            key={index}
            className={`grid grid-cols-1 items-stretch gap-6 rounded-2xl border p-4 shadow-sm sm:p-6 md:gap-7 lg:gap-10 lg:p-8 ${
              isImageLeft
                ? 'border-slate-200/80 bg-[#FFFFFF] md:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)]'
                : 'border-[#DCE8FA] bg-[#F3F8FF] md:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]'
            }`}
          >
            <div className={isImageLeft ? 'md:order-1' : 'md:order-2'}>
              <div className="min-h-[220px] w-full animate-pulse rounded-xl bg-slate-200/80 sm:min-h-[260px] md:min-h-[280px]" />
            </div>

            <div
              className={`flex flex-col justify-between space-y-4 ${
                isImageLeft ? 'md:order-2' : 'md:order-1'
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="h-5 w-28 animate-pulse rounded-full bg-slate-200" />
                  <div className="h-4 w-24 animate-pulse rounded bg-slate-200/70" />
                  <div className="h-4 w-20 animate-pulse rounded bg-slate-200/70" />
                </div>
                <div className="space-y-2">
                  <div className="h-7 w-11/12 animate-pulse rounded-lg bg-slate-200" />
                  <div className="h-7 w-3/5 animate-pulse rounded-lg bg-slate-200/80" />
                </div>
                <div className="space-y-2 pt-1">
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <div className="h-6 w-20 animate-pulse rounded-md bg-slate-200/60" />
                  <div className="h-6 w-24 animate-pulse rounded-md bg-slate-200/60" />
                  <div className="h-6 w-16 animate-pulse rounded-md bg-slate-200/60" />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200/60 pt-4">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-slate-200" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-28 animate-pulse rounded bg-slate-200" />
                    <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
                <div className="h-10 w-36 animate-pulse rounded-xl bg-slate-200" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
