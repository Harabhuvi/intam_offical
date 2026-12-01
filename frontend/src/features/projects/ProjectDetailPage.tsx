'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  FolderKanban,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  Breadcrumbs,
  CTASection,
  PublicErrorState,
  resolveImageUrl,
} from '@/components/public';
import { projectsService } from '@/services/projects.service';
import type { PaginatedResponse, Project } from '@/types';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function ProjectDetailPage() {
  const params = useParams();
  const rawParam =
    typeof params?.slug === 'string'
      ? params.slug
      : typeof params?.id === 'string'
        ? params.id
        : '';
  const idOrSlug = rawParam ? decodeURIComponent(rawParam) : '';
  const prefersReducedMotion = useReducedMotion();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProject = useCallback(async () => {
    if (!idOrSlug) {
      setLoading(false);
      setError('Project identifier is missing.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (UUID_REGEX.test(idOrSlug)) {
        const found = await projectsService.getById(idOrSlug);
        setProject(found);
      } else {
        const res: PaginatedResponse<Project> = await projectsService.getAll(1, 100);
        const list = Array.isArray(res) ? res : res?.data ?? [];
        const match = list.find((p) => p.slug === idOrSlug || p.id === idOrSlug);
        if (!match) {
          throw new Error('Case study not found.');
        }
        if (UUID_REGEX.test(match.id)) {
          try {
            const full = await projectsService.getById(match.id);
            setProject(full);
          } catch {
            setProject(match);
          }
        } else {
          setProject(match);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load project details.');
    } finally {
      setLoading(false);
    }
  }, [idOrSlug]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  const resolvedImage = resolveImageUrl(project?.imageUrl);
  const technologies = Array.isArray(project?.technologies) ? project!.technologies : [];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />

      <main className="overflow-x-hidden">
        {/* ── Compact Case Study Hero ──────────────────────────────────────── */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-[#102A43] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#2563EB]/30 blur-3xl"
          />

          <div className="container-custom relative z-10 py-10 sm:py-12 lg:py-14">
            <Breadcrumbs
              items={[
                { label: 'Projects', href: '/projects' },
                { label: project?.title ?? 'Case Study' },
              ]}
              variant="dark"
            />

            <Link
              href="/projects"
              className="mb-5 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-blue-300 transition hover:text-white"
            >
              <ArrowLeft size={14} /> Back to All Projects
            </Link>

            {loading ? (
              <div className="max-w-3xl space-y-3 pt-1">
                <div className="h-4 w-36 animate-pulse rounded bg-white/15" />
                <div className="h-9 w-3/4 animate-pulse rounded-lg bg-white/20" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-white/10" />
              </div>
            ) : (
              project && (
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                  className="max-w-3xl"
                >
                  <div className="mb-3 flex flex-wrap items-center gap-2.5 text-xs font-semibold text-blue-200">
                    {project.client && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-white backdrop-blur-sm">
                        <Building2 size={13} className="text-blue-300" />
                        {project.client}
                      </span>
                    )}
                    {project.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#2563EB] px-3 py-1 text-[0.68rem] font-bold uppercase tracking-wider text-white">
                        <Sparkles size={11} /> Featured Case Study
                      </span>
                    )}
                    {project.startDate && (
                      <span className="inline-flex items-center gap-1.5 text-slate-300">
                        <Calendar size={13} className="text-blue-300" />
                        {String(project.startDate).slice(0, 10)}
                        {project.endDate ? ` — ${String(project.endDate).slice(0, 10)}` : ''}
                      </span>
                    )}
                  </div>

                  <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.025em] text-white sm:text-4xl lg:text-[2.6rem]">
                    {project.title}
                  </h1>
                </motion.div>
              )
            )}
          </div>
        </section>

        {/* ── Case Study Body ──────────────────────────────────────────────── */}
        <section className="py-12 sm:py-16">
          <div className="container-custom">
            {loading ? (
              <div className="grid gap-8 lg:grid-cols-[1.55fr_1fr]">
                <div className="space-y-6 rounded-2xl border border-slate-200 bg-[#FFFFFF] p-6 sm:p-8">
                  <div className="aspect-[16/9] w-full animate-pulse rounded-xl bg-slate-200/80" />
                  <div className="space-y-2.5">
                    <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                    <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100" />
                    <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
                <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-[#FFFFFF] p-6" />
              </div>
            ) : error || !project ? (
              <PublicErrorState
                message={error ?? 'Project could not be found.'}
                onRetry={loadProject}
              />
            ) : (
              <div className="grid items-start gap-8 lg:grid-cols-[1.55fr_1fr]">
                {/* Left Column: Visual & Narrative */}
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.52, ease: EASE_OUT_EXPO }}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-[#FFFFFF] p-5 shadow-[0_8px_30px_-8px_rgba(16,42,67,0.07)] sm:p-8"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200/70 bg-[#102A43]">
                    {resolvedImage ? (
                      <img
                        src={resolvedImage}
                        alt={project.title}
                        className="h-full w-full rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#102A43] via-[#163A5F] to-[#2563EB] text-white">
                        <FolderKanban size={38} className="text-blue-200" />
                        <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-100">
                          INTAM Engineering Case Study
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-8">
                    <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A] sm:text-xl">
                      Project Overview &amp; Engineering Scope
                    </h2>
                    <p className="mt-3.5 whitespace-pre-line text-base leading-[1.78] text-[#64748B]">
                      {project.description ||
                        'Delivered end-to-end architecture, system integration, testing, and operational handover tailored to enterprise reliability standards.'}
                    </p>
                  </div>
                </motion.div>

                {/* Right Column: Metadata & Tech Stack Card */}
                <motion.aside
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.52, delay: 0.1, ease: EASE_OUT_EXPO }}
                  className="space-y-6 rounded-2xl border border-slate-200/90 bg-[#FFFFFF] p-6 shadow-[0_8px_30px_-8px_rgba(16,42,67,0.07)] sm:p-8"
                >
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#2563EB]">
                      Deployment Summary
                    </p>
                    <dl className="mt-4 divide-y divide-slate-100 text-sm">
                      <div className="flex items-center justify-between py-3">
                        <dt className="font-medium text-[#64748B]">Client</dt>
                        <dd className="font-bold text-[#0F172A]">
                          {project.client || 'Enterprise Organization'}
                        </dd>
                      </div>
                      {project.startDate && (
                        <div className="flex items-center justify-between py-3">
                          <dt className="font-medium text-[#64748B]">Timeline</dt>
                          <dd className="font-semibold text-[#0F172A]">
                            {String(project.startDate).slice(0, 10)}
                            {project.endDate ? ` → ${String(project.endDate).slice(0, 10)}` : ''}
                          </dd>
                        </div>
                      )}
                      <div className="flex items-center justify-between py-3">
                        <dt className="font-medium text-[#64748B]">Status</dt>
                        <dd className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                          <CheckCircle2 size={14} /> Delivered
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {technologies.length > 0 && (
                    <div className="border-t border-slate-100 pt-6">
                      <p className="mb-3 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#102A43]">
                        <Layers size={14} className="text-[#2563EB]" />
                        Technology Stack
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {technologies.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#102A43]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-6">
                    <Link
                      href={`/contact?subject=${encodeURIComponent(
                        `Project Inquiry: ${project.title}`,
                      )}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-xs font-extrabold uppercase tracking-[0.1em] text-white shadow-sm transition hover:bg-[#102A43]"
                    >
                      Discuss a Similar Project <ArrowRight size={15} />
                    </Link>
                  </div>
                </motion.aside>
              </div>
            )}
          </div>
        </section>

        <CTASection
          eyebrow="Enterprise Engineering"
          title="Ready to Build or Modernize Your Next System?"
          description="Connect with INTAM SOLUTIONS engineers to scope your architecture, security infrastructure, or digital transformation roadmap."
          primaryLabel="Start a Conversation"
          primaryHref="/contact"
          secondaryLabel="Explore Services"
          secondaryHref="/services"
        />
      </main>

      <Footer />
    </div>
  );
}
