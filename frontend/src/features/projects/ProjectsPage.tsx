'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Layers } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  Breadcrumbs,
  CTASection,
  PublicEmptyState,
  PublicErrorState,
} from '@/components/public';
import { projectsService } from '@/services/projects.service';
import type { PaginatedResponse, Project } from '@/types';
import { ProjectCard, ProjectShowcaseSkeleton } from './ProjectCard';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function ProjectsPage() {
  const prefersReducedMotion = useReducedMotion();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>('all');

  const loadProjects = useCallback(() => {
    setLoading(true);
    setError(null);
    projectsService
      .getAll(1, 30)
      .then((res: PaginatedResponse<Project>) => {
        const list = Array.isArray(res) ? res : res?.data ?? [];
        setProjects(list.filter((p) => !p.status || p.status === 'published'));
      })
      .catch((e: Error) => setError(e.message || 'Unable to load projects.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const topTechs = useMemo(
    () =>
      Array.from(
        new Set(
          projects.flatMap((p) => (Array.isArray(p.technologies) ? p.technologies : [])),
        ),
      ).slice(0, 6),
    [projects],
  );

  const filteredProjects = useMemo(() => {
    if (activeFilter === 'all') return projects;
    if (activeFilter === 'featured') return projects.filter((p) => p.isFeatured);
    return projects.filter(
      (p) => Array.isArray(p.technologies) && p.technologies.includes(activeFilter),
    );
  }, [projects, activeFilter]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />

      <main className="min-h-[70vh] overflow-x-hidden">
        {/* ── Compact, Premium Enterprise Hero ─────────────────────────────── */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-[#102A43] text-white">
          {/* Subtle architectural grid & ambient #2563EB accent glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[#2563EB]/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-96 rounded-full bg-[#2563EB]/20 blur-3xl"
          />

          <div className="container-custom relative z-10 py-10 sm:py-12 lg:py-14">
            <Breadcrumbs items={[{ label: 'Projects' }]} variant="dark" />

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, ease: EASE_OUT_EXPO }}
              className="max-w-3xl"
            >
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-blue-200 backdrop-blur-sm">
                <Layers size={12} className="text-[#60A5FA]" />
                INTAM SOLUTIONS · Portfolio
              </span>

              <h1 className="text-3xl font-extrabold leading-[1.15] tracking-[-0.03em] text-white sm:text-4xl lg:text-[2.75rem]">
                Our Projects
              </h1>

              <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-[1.0625rem]">
                Transforming ideas into intelligent digital solutions through technology, innovation and engineering.
              </p>
            </motion.div>
          </div>
        </section>

        {/* ── Alternating Showcase Section ─────────────────────────────────── */}
        <section className="overflow-x-hidden py-10 sm:py-14 lg:py-16">
          <div className="container-custom">
            {/* Compact Filter Bar (shown only when real API projects exist) */}
            {!loading && !error && projects.length > 1 && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
                className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-5 sm:mb-10"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { label: 'All Projects', value: 'all' },
                    ...(projects.some((p) => p.isFeatured)
                      ? [{ label: 'Featured', value: 'featured' }]
                      : []),
                    ...topTechs.map((tech) => ({ label: tech, value: tech })),
                  ].map((pill) => {
                    const isActive = activeFilter === pill.value;
                    return (
                      <button
                        key={pill.value}
                        type="button"
                        onClick={() => setActiveFilter(pill.value)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                          isActive
                            ? 'bg-[#102A43] text-white shadow-sm'
                            : 'border border-slate-200 bg-[#FFFFFF] text-[#64748B] hover:border-[#2563EB]/40 hover:text-[#0F172A]'
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs font-medium text-[#64748B]">
                  Showing <span className="font-bold text-[#0F172A]">{filteredProjects.length}</span>{' '}
                  {filteredProjects.length === 1 ? 'case study' : 'case studies'}
                </p>
              </motion.div>
            )}

            {loading ? (
              <ProjectShowcaseSkeleton count={3} />
            ) : error ? (
              <PublicErrorState message={error} onRetry={loadProjects} />
            ) : filteredProjects.length === 0 ? (
              <PublicEmptyState
                title={
                  activeFilter !== 'all'
                    ? 'No matching projects'
                    : 'No projects published yet'
                }
                message={
                  activeFilter !== 'all'
                    ? 'Clear the selected technology filter to view all delivered case studies.'
                    : 'No published projects were returned by the server yet. Contact our engineering team to request sector-specific case references.'
                }
                onReset={activeFilter !== 'all' ? () => setActiveFilter('all') : undefined}
                actionLabel="Request Case References"
                actionHref="/contact"
              />
            ) : (
              <div className="space-y-8 md:space-y-12 lg:space-y-14">
                {filteredProjects.map((project, index) => (
                  <ProjectCard
                    key={`${activeFilter}-${project.id}`}
                    project={project}
                    index={index}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ── Enterprise Scoping CTA ───────────────────────────────────────── */}
        <CTASection
          eyebrow="Enterprise Engineering & Automation"
          title="Have a Complex System or Digital Platform to Build?"
          description="Share your operational goals and technical requirements. Our engineers will prepare a structured architecture and delivery roadmap."
          primaryLabel="Schedule a Consultation"
          primaryHref="/contact"
          secondaryLabel="Explore Services"
          secondaryHref="/services"
        />
      </main>

      <Footer />
    </div>
  );
}
