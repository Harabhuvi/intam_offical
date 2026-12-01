'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowRight, Calendar, FolderKanban, Sparkles } from 'lucide-react';
import { resolveImageUrl } from '@/components/public';
import type { Project } from '@/types';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface ProjectShowcaseCardProps {
  project: Project;
  index: number;
  detailHref?: string;
  onSelect?: (project: Project) => void;
}

/**
 * Enterprise alternating horizontal showcase card (Stripe / Vercel / Linear inspired).
 * - Even index (0, 2, 4...): Image LEFT, Content RIGHT on tablet/desktop.
 * - Odd index  (1, 3, 5...): Content LEFT, Image RIGHT on tablet/desktop.
 * - Mobile (< 768px): Image stacks cleanly above content with horizontal offset disabled.
 */
export function ProjectCard({
  project,
  index,
  detailHref,
  onSelect,
}: ProjectShowcaseCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);
  const [isCardHovered, setIsCardHovered] = useState(false);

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

  const isImageLeft = index % 2 === 0;
  const resolvedImage = resolveImageUrl(project.imageUrl);
  const technologies = Array.isArray(project.technologies) ? project.technologies : [];
  const href = detailHref ?? `/projects/${encodeURIComponent(project.slug || project.id)}`;

  const horizontalOffset = prefersReducedMotion || isMobile ? 0 : isImageLeft ? -36 : 36;
  const verticalEntrance = prefersReducedMotion ? 0 : isMobile ? 20 : 12;

  const cardVariants: Variants = {
    hidden: {
      opacity: prefersReducedMotion ? 1 : 0,
      x: horizontalOffset,
      y: verticalEntrance,
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: {
        duration: prefersReducedMotion ? 0 : 0.62,
        ease: EASE_OUT_EXPO,
      },
    },
  };

  const getContentItemTransition = (stepDelay: number) => ({
    duration: prefersReducedMotion ? 0 : 0.5,
    delay: prefersReducedMotion ? 0 : stepDelay,
    ease: EASE_OUT_EXPO,
  });

  const itemInitial = prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 };
  const itemVisible = { opacity: 1, y: 0 };

  const linkDelay = Math.min(0.54, 0.34 + technologies.length * 0.035);

  return (
    <motion.article
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      variants={cardVariants}
      whileHover={prefersReducedMotion ? undefined : { y: -4 }}
      transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
      onHoverStart={() => setIsCardHovered(true)}
      onHoverEnd={() => setIsCardHovered(false)}
      className="group relative grid grid-cols-1 items-center gap-6 rounded-2xl border border-slate-200/90 bg-[#FFFFFF] p-5 shadow-[0_6px_28px_-8px_rgba(16,42,67,0.07)] transition-[border-color,box-shadow] duration-500 hover:border-[#2563EB]/35 hover:shadow-[0_24px_54px_-14px_rgba(16,42,67,0.14)] sm:p-7 md:grid-cols-2 md:gap-8 lg:gap-12 lg:p-10"
    >
      {/* ── Image Section (50% on Desktop/Tablet, Top on Mobile) ───────────── */}
      <div
        className={`w-full ${
          isImageLeft ? 'md:order-1' : 'md:order-2'
        }`}
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200/70 bg-[#102A43]">
          {resolvedImage ? (
            <motion.img
              src={resolvedImage}
              alt={project.title}
              animate={{
                scale: !prefersReducedMotion && isCardHovered ? 1.04 : 1,
              }}
              transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
              className="h-full w-full rounded-xl object-cover will-change-transform"
            />
          ) : (
            <motion.div
              animate={{
                scale: !prefersReducedMotion && isCardHovered ? 1.04 : 1,
              }}
              transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
              className="relative flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden bg-gradient-to-br from-[#102A43] via-[#163A5F] to-[#2563EB] p-6 text-white"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)',
                  backgroundSize: '22px 22px',
                }}
              />
              <span className="relative grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10 text-blue-100 backdrop-blur-sm">
                <FolderKanban size={26} />
              </span>
              <span className="relative text-[0.68rem] font-bold uppercase tracking-[0.16em] text-blue-100/90">
                INTAM Engineering Case Study
              </span>
            </motion.div>
          )}

          {/* Subtle gradient sheen & featured badge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-slate-900/5"
          />

          {project.isFeatured && (
            <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#102A43]/90 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-white shadow-sm backdrop-blur-md">
              <Sparkles size={11} className="text-[#60A5FA]" />
              Featured
            </span>
          )}
        </div>
      </div>

      {/* ── Content Section (50% on Desktop/Tablet, Stacked Below on Mobile) ── */}
      <div
        className={`flex flex-col justify-center ${
          isImageLeft ? 'md:order-2' : 'md:order-1'
        }`}
      >
        {/* 1. Client / Organization Name (appears first) */}
        <motion.div
          variants={{
            hidden: itemInitial,
            visible: {
              ...itemVisible,
              transition: getContentItemTransition(0.08),
            },
          }}
          className="mb-2.5 flex flex-wrap items-center gap-2.5"
        >
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#2563EB]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
            {project.client || 'Enterprise Solution'}
          </span>

          {project.startDate && (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[0.7rem] font-medium text-[#64748B]">
              <Calendar size={11} />
              {String(project.startDate).slice(0, 4)}
            </span>
          )}
        </motion.div>

        {/* 2. Project Title (appears second) */}
        <motion.h2
          variants={{
            hidden: itemInitial,
            visible: {
              ...itemVisible,
              transition: getContentItemTransition(0.16),
            },
          }}
          className="text-2xl font-extrabold leading-[1.2] tracking-[-0.025em] text-[#0F172A] transition-colors duration-300 group-hover:text-[#102A43] sm:text-[1.75rem] lg:text-[2rem]"
        >
          {project.title}
        </motion.h2>

        {/* 3. Short Project Description (appears third) */}
        {project.description && (
          <motion.p
            variants={{
              hidden: itemInitial,
              visible: {
                ...itemVisible,
                transition: getContentItemTransition(0.24),
              },
            }}
            className="mt-3.5 text-[0.95rem] leading-[1.7] text-[#64748B] line-clamp-4 sm:text-base"
          >
            {project.description}
          </motion.p>
        )}

        {/* 4. Technology Stack Tags (appear sequentially) */}
        {technologies.length > 0 && (
          <ul
            aria-label="Technologies used"
            className="mt-5 flex flex-wrap gap-2"
          >
            {technologies.map((tech, techIdx) => (
              <motion.li
                key={`${project.id}-${tech}`}
                variants={{
                  hidden: prefersReducedMotion
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0, y: 10, scale: 0.96 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: {
                      duration: prefersReducedMotion ? 0 : 0.42,
                      delay: prefersReducedMotion ? 0 : 0.3 + techIdx * 0.045,
                      ease: EASE_OUT_EXPO,
                    },
                  },
                }}
                whileHover={
                  prefersReducedMotion
                    ? undefined
                    : { y: -2, transition: { duration: 0.18, ease: 'easeOut' } }
                }
                className="cursor-default rounded-lg border border-slate-200/90 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#102A43] transition-colors duration-200 hover:border-[#2563EB]/40 hover:bg-[#EFF6FF] hover:text-[#2563EB]"
              >
                {tech}
              </motion.li>
            ))}
          </ul>
        )}

        {/* 5. CASE STUDY DETAILS Link with Animated Arrow (appears last) */}
        <motion.div
          variants={{
            hidden: itemInitial,
            visible: {
              ...itemVisible,
              transition: getContentItemTransition(linkDelay),
            },
          }}
          className="mt-7 border-t border-slate-100 pt-5"
        >
          {onSelect ? (
            <button
              type="button"
              onClick={() => onSelect(project)}
              className="group/cta inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.12em] text-[#2563EB] transition-colors duration-200 hover:text-[#102A43] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
            >
              <span>CASE STUDY DETAILS</span>
              <motion.span
                aria-hidden="true"
                animate={{ x: !prefersReducedMotion && isCardHovered ? 4 : 0 }}
                transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                className="inline-flex items-center transition-transform duration-200 group-hover/cta:translate-x-1"
              >
                <ArrowRight size={15} strokeWidth={2.4} />
              </motion.span>
            </button>
          ) : (
            <Link
              href={href}
              className="group/cta inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.12em] text-[#2563EB] transition-colors duration-200 hover:text-[#102A43] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
            >
              <span>CASE STUDY DETAILS</span>
              <motion.span
                aria-hidden="true"
                animate={{ x: !prefersReducedMotion && isCardHovered ? 4 : 0 }}
                transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                className="inline-flex items-center transition-transform duration-200 group-hover/cta:translate-x-1"
              >
                <ArrowRight size={15} strokeWidth={2.4} />
              </motion.span>
            </Link>
          )}
        </motion.div>
      </div>
    </motion.article>
  );
}

/**
 * Loading skeleton matching the alternating horizontal showcase layout.
 */
export function ProjectShowcaseSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-8 lg:space-y-12" aria-busy="true" aria-label="Loading projects">
      {Array.from({ length: count }).map((_, index) => {
        const isImageLeft = index % 2 === 0;
        return (
          <div
            key={index}
            className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-slate-200/80 bg-[#FFFFFF] p-5 shadow-sm sm:p-7 md:grid-cols-2 md:gap-8 lg:gap-12 lg:p-10"
          >
            <div className={isImageLeft ? 'md:order-1' : 'md:order-2'}>
              <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-slate-200/80" />
            </div>

            <div className={`space-y-4 ${isImageLeft ? 'md:order-2' : 'md:order-1'}`}>
              <div className="h-3.5 w-32 animate-pulse rounded bg-slate-200" />
              <div className="space-y-2">
                <div className="h-7 w-4/5 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-7 w-3/5 animate-pulse rounded-lg bg-slate-200/80" />
              </div>
              <div className="space-y-2 pt-1">
                <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <div className="h-6 w-20 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-6 w-24 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-6 w-16 animate-pulse rounded-lg bg-slate-100" />
              </div>
              <div className="border-t border-slate-100 pt-5">
                <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
