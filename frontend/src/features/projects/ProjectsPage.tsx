'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Calendar,
  FolderKanban,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  AnimatedVideoBanner,
  CTASection,
  ProjectCard,
  PublicDetailModal,
  PublicEmptyState,
  PublicErrorState,
  PublicLoadingGrid,
  resolveImageUrl,
  ResponsiveGrid,
  SectionHeader,
} from '@/components/public';
import { projectsService } from '@/services/projects.service';
import type { Project, PaginatedResponse } from '@/types';

export default function ProjectsPage() {
  const [projects, setProjects]               = useState<Project[]>([]);
  const [loading, setLoading]                 = useState(true);
  const [error, setError]                     = useState<string | null>(null);
  const [filterMode, setFilterMode]           = useState<string>('all');
  const [searchTerm, setSearchTerm]           = useState<string>('');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [detailLoading, setDetailLoading]     = useState(false);

  const loadProjects = () => {
    setLoading(true);
    setError(null);
    projectsService
      .getAll(1, 30)
      .then((res: PaginatedResponse<Project>) => {
        const list = Array.isArray(res) ? res : res.data ?? [];
        setProjects(list.filter((p) => !p.status || p.status === 'published'));
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleViewDetails = async (project: Project) => {
    setSelectedProject(project);
    setDetailLoading(true);
    try {
      const full = await projectsService.getById(project.id);
      setSelectedProject(full);
    } catch {
      // keep list projection fallback
    } finally {
      setDetailLoading(false);
    }
  };

  // Extract top technologies across projects for quick filter tabs
  const topTechs = Array.from(
    new Set(projects.flatMap((p) => (Array.isArray(p.technologies) ? p.technologies : []))),
  ).slice(0, 5);

  const featuredSpotlight = projects.find((p) => p.isFeatured);

  const filteredProjects = projects.filter((project) => {
    if (filterMode === 'featured' && !project.isFeatured) return false;
    if (
      filterMode !== 'all' &&
      filterMode !== 'featured' &&
      !(Array.isArray(project.technologies) && project.technologies.includes(filterMode))
    ) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        project.title.toLowerCase().includes(q) ||
        project.client?.toLowerCase().includes(q) ||
        project.description?.toLowerCase().includes(q) ||
        project.technologies?.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-ink">
      <Navbar />

      <main className="min-h-[70vh] overflow-x-hidden">
        <AnimatedVideoBanner
          breadcrumbs={[{ label: 'Projects' }]}
          eyebrow="Delivered Portfolio"
          title="Proven Field Deployments"
          highlight="& Case Studies"
          subtitle="Integrated electronic security, building automation, and enterprise software systems delivered across industrial, commercial, and residential sites."
          videoSrc="https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-city-traffic-at-night-11-large.mp4"
        />

        {/* ── Featured Project Spotlight ─────────────────────────────────── */}
        {!loading && !error && featuredSpotlight && filterMode === 'all' && !searchTerm && (
          <section className="overflow-x-hidden border-b border-slate-200 bg-white py-12">
            <div className="container-custom">
              <motion.div
                initial={{
                  y: 40,
                  scale: 0.96,
                  opacity: 0,
                  clipPath: 'inset(8% 4% 8% 4% round 16px)',
                }}
                whileInView={{
                  y: 0,
                  scale: 1,
                  opacity: 1,
                  clipPath: 'inset(0% 0% 0% 0% round 16px)',
                  transitionEnd: { clipPath: 'none' },
                }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                className="grid items-center gap-8 overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-card lg:grid-cols-[1.05fr_1fr] lg:p-8"
              >
                <div className="relative h-64 overflow-hidden rounded-xl bg-navy-deep sm:h-72">
                  {resolveImageUrl(featuredSpotlight.imageUrl) ? (
                    <img
                      src={resolveImageUrl(featuredSpotlight.imageUrl)!}
                      alt={featuredSpotlight.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b1730] via-[#132a52] to-[#1d4ed8] text-white">
                      <FolderKanban size={38} className="text-brand-300" />
                      <span className="text-xs font-extrabold uppercase tracking-widest text-brand-200">
                        Featured Deployment
                      </span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">
                    <Sparkles size={12} /> Featured Case Study
                  </span>
                </div>

                <div>
                  {featuredSpotlight.client && (
                    <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-brand-600">
                      Client: {featuredSpotlight.client}
                    </p>
                  )}
                  <h2 className="mt-1.5 text-[clamp(1.5rem,2.8vw,2rem)] font-extrabold leading-tight text-navy-ink">
                    {featuredSpotlight.title}
                  </h2>
                  {featuredSpotlight.description && (
                    <p className="mt-3 text-sm leading-relaxed text-[#44546d] line-clamp-4">
                      {featuredSpotlight.description}
                    </p>
                  )}
                  {Array.isArray(featuredSpotlight.technologies) &&
                    featuredSpotlight.technologies.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {featuredSpotlight.technologies.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-[#dbe6f6] bg-white px-2.5 py-1 text-xs font-bold text-[#35508a]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleViewDetails(featuredSpotlight)}
                      className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
                    >
                      Read Full Case Study <ArrowRight size={14} />
                    </button>
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#0F172A] transition hover:border-brand-300 hover:text-brand-700"
                    >
                      Plan Similar System
                    </Link>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>
        )}

        {/* ── Portfolio Grid & Filters ───────────────────────────────────── */}
        <section className="overflow-x-hidden py-14 pb-16">
          <div className="container-custom">
            <SectionHeader
              kicker="Portfolio Showcase"
              title="Delivered Projects & System Scopes"
              description="Every engagement is engineered around site geometry, coverage objectives, and operational workflows."
            />

            {/* Filter Pills */}
            {projects.length > 0 && (
              <div className="mb-8 flex flex-wrap items-center gap-2">
                {[
                  { label: 'All Projects', value: 'all' },
                  ...(projects.some((p) => p.isFeatured)
                    ? [{ label: 'Featured', value: 'featured' }]
                    : []),
                  ...topTechs.map((t) => ({ label: t, value: t })),
                ].map((pill) => {
                  const active = filterMode === pill.value;
                  return (
                    <button
                      key={pill.value}
                      type="button"
                      onClick={() => setFilterMode(pill.value)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700'
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>
            )}

            {loading ? (
              <PublicLoadingGrid count={6} cols={3} />
            ) : error ? (
              <PublicErrorState message={error} onRetry={loadProjects} />
            ) : filteredProjects.length === 0 ? (
              <PublicEmptyState
                title={searchTerm || filterMode !== 'all' ? 'No matching projects' : 'No projects to display yet'}
                message={
                  searchTerm || filterMode !== 'all'
                    ? 'Try clearing your active technology filter or search query to view all delivered deployments.'
                    : 'We are currently documenting recent installations and software case studies. Contact us to request sector references.'
                }
                onReset={
                  searchTerm || filterMode !== 'all'
                    ? () => {
                        setSearchTerm('');
                        setFilterMode('all');
                      }
                    : undefined
                }
                actionLabel="Request References"
                actionHref="/contact"
              />
            ) : (
              <ResponsiveGrid cols={3}>
                {filteredProjects.map((project, index) => {
                  const colIndex = index % 3;
                  const cornerInitial =
                    colIndex === 0
                      ? {
                          x: -50,
                          y: 50,
                          scale: 0.92,
                          opacity: 0,
                          clipPath: 'inset(10% 8% 10% 8% round 14px)',
                        }
                      : colIndex === 1
                        ? {
                            x: 0,
                            y: 60,
                            scale: 0.92,
                            opacity: 0,
                            clipPath: 'inset(12% 6% 8% 6% round 14px)',
                          }
                        : {
                            x: 50,
                            y: 50,
                            scale: 0.92,
                            opacity: 0,
                            clipPath: 'inset(10% 8% 10% 8% round 14px)',
                          };

                  return (
                    <motion.div
                      key={`${filterMode}-${project.id}`}
                      initial={cornerInitial}
                      whileInView={{
                        x: 0,
                        y: 0,
                        scale: 1,
                        opacity: 1,
                        clipPath: 'inset(0% 0% 0% 0% round 14px)',
                        transitionEnd: { clipPath: 'none' },
                      }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: 0.6,
                        delay: colIndex * 0.11,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="flex h-full"
                    >
                      <ProjectCard
                        project={project}
                        onViewDetails={handleViewDetails}
                        className="h-full w-full"
                      />
                    </motion.div>
                  );
                })}
              </ResponsiveGrid>
            )}
          </div>
        </section>

        {/* ── Site Assessment Callout ────────────────────────────────────── */}
        <CTASection
          eyebrow="Site Assessment & Scoping"
          title="Have a Facility or Custom Software Requirement?"
          description="Share your site location, building type, and security or automation goals. Our engineers will prepare a practical roadmap and site assessment."
          primaryLabel="Schedule Site Assessment"
          primaryHref="/contact"
          secondaryLabel="Explore Services"
          secondaryHref="/services"
        />
      </main>

      {/* ── Project Case Study Modal ─────────────────────────────────────── */}
      <PublicDetailModal
        open={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.title ?? ''}
        subtitle="INTAM SOLUTIONS · Project Case Study"
      >
        {selectedProject && (
          <div className="space-y-5">
            {resolveImageUrl(selectedProject.imageUrl) && (
              <div className="overflow-hidden rounded-xl border border-[#e5edf8] bg-navy-deep">
                <img
                  src={resolveImageUrl(selectedProject.imageUrl)!}
                  alt={selectedProject.title}
                  className="max-h-72 w-full object-cover"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#526078]">
              {selectedProject.client && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-brand-50 px-3 py-1 text-brand-700">
                  <Building2 size={13} /> Client: {selectedProject.client}
                </span>
              )}
              {selectedProject.startDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={13} className="text-brand-600" />
                  {String(selectedProject.startDate).slice(0, 10)}
                  {selectedProject.endDate
                    ? ` → ${String(selectedProject.endDate).slice(0, 10)}`
                    : ''}
                </span>
              )}
            </div>

            {detailLoading ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-3.5 w-full rounded bg-slate-200" />
                <div className="h-3.5 w-5/6 rounded bg-slate-200" />
              </div>
            ) : (
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#44546d]">
                {selectedProject.description ||
                  'Delivered turnkey engineering, hardware integration, testing, and handover tailored to client operational requirements.'}
              </p>
            )}

            {Array.isArray(selectedProject.technologies) &&
              selectedProject.technologies.length > 0 && (
                <div className="rounded-xl border border-[#e2eaf5] bg-[#f8fafd] p-4">
                  <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-brand-700">
                    Systems &amp; Technologies Deployed
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedProject.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-[#dbe6f6] bg-white px-2.5 py-1 text-xs font-bold text-[#35508a]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            <div className="flex justify-end border-t border-[#eef2f8] pt-4">
              <Link
                href={`/contact?subject=${encodeURIComponent(
                  `Project Inquiry: ${selectedProject.title}`,
                )}`}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
              >
                Discuss a Similar Project <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}
      </PublicDetailModal>

      <Footer />
    </div>
  );
}
