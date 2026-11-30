'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  HeartHandshake,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  CareerCard,
  CTASection,
  HeroSection,
  PublicDetailModal,
  PublicEmptyState,
  PublicErrorState,
  PublicLoadingGrid,
  ResponsiveGrid,
  SectionHeader,
} from '@/components/public';
import { careersService } from '@/services/careers.service';
import type { CareerPost, PaginatedResponse } from '@/types';

const CULTURE_BENEFITS = [
  {
    icon: Compass,
    title: 'Real-World Engineering Impact',
    desc: 'Work across physical electronic security, IoT hardware, and modern cloud software that protects homes, campuses, and factories.',
  },
  {
    icon: BookOpen,
    title: 'Continuous Learning & Certifications',
    desc: 'Hands-on mentorship, OEM hardware training, and modern software architecture workshops to accelerate your career.',
  },
  {
    icon: Users,
    title: 'Collaborative, Low-Ego Culture',
    desc: 'Field engineers, system architects, and developers collaborate directly with clients to solve practical engineering problems.',
  },
  {
    icon: HeartHandshake,
    title: 'Growth & Ownership',
    desc: 'Clear growth pathways, competitive compensation, performance recognition, and ownership of high-impact customer deployments.',
  },
];

export default function CareersPage() {
  const [careers, setCareers]               = useState<CareerPost[]>([]);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState<string | null>(null);
  const [filter, setFilter]                 = useState<string>('all');
  const [searchTerm, setSearchTerm]         = useState<string>('');
  const [selectedCareer, setSelectedCareer] = useState<CareerPost | null>(null);

  const loadCareers = () => {
    setLoading(true);
    setError(null);
    careersService
      .getAll(1, 50)
      .then((res: PaginatedResponse<CareerPost>) => {
        const list = Array.isArray(res) ? res : res.data ?? [];
        setCareers(list.filter((c) => !c.status || c.status === 'active'));
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCareers();
  }, []);

  const departments = Array.from(
    new Set(careers.map((c) => c.department).filter(Boolean)),
  ) as string[];

  const filtered = careers.filter((c) => {
    if (filter !== 'all' && c.department !== filter && c.type !== filter) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.department?.toLowerCase().includes(q) ||
        c.location?.toLowerCase().includes(q) ||
        c.requirements?.some((r) => r.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-ink">
      <Navbar />

      <main className="min-h-[70vh] overflow-x-hidden">
        <HeroSection
          breadcrumbs={[{ label: 'Careers' }]}
          eyebrow="Careers at INTAM SOLUTIONS"
          title="Build the Future of"
          highlight="Security & Automation"
          description="Join an engineering-driven team designing and deploying intelligent surveillance, access control, smart automation, and enterprise software platforms."
          badgeText={`${careers.length} ${careers.length === 1 ? 'Open Position' : 'Open Positions'}`}
          primaryCta={{ label: 'View Open Roles', href: '#open-positions' }}
          secondaryCta={{ label: 'Learn About Us', href: '/about' }}
          asideSubtitle="Life at INTAM"
          asideTitle="Our Hiring Process"
          asideSteps={[
            { step: '1', label: 'Application & portfolio / experience review' },
            { step: '2', label: 'Technical & practical problem-solving conversation' },
            { step: '3', label: 'Team alignment, offer & onboarding' },
          ]}
        />

        {/* ── Company Culture & Benefits (Center-Outward Elastic Spring Bloom) ── */}
        <section className="overflow-x-hidden border-b border-slate-200 bg-white py-16">
          <div className="container-custom">
            <SectionHeader
              kicker="Culture & Benefits"
              title="Why Engineers & Specialists Thrive Here"
              description="We value craftsmanship, clear communication, safety on site, and pride in building systems that work reliably."
            />

            <ResponsiveGrid cols={4}>
              {CULTURE_BENEFITS.map(({ icon: BenefitIcon, title, desc }, idx) => {
                // Center-outward symmetric wave: inner cards [1, 2] bloom first, outer [0, 3] follow
                const centerDistance = Math.abs(idx - 1.5);
                return (
                  <motion.article
                    key={title}
                    initial={{ scale: 0.86, y: 34, opacity: 0 }}
                    whileInView={{ scale: 1, y: 0, opacity: 1 }}
                    whileHover={{ y: -5, transition: { duration: 0.2 } }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      type: 'spring',
                      stiffness: 260,
                      damping: 22,
                      delay: (centerDistance - 0.5) * 0.14,
                    }}
                    className="intam-card flex h-full flex-col items-start p-6"
                  >
                    <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl border border-brand-100 bg-surface-sky text-brand-600">
                      <BenefitIcon size={20} />
                    </span>
                    <h3 className="text-base font-extrabold text-[#0F172A]">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
                  </motion.article>
                );
              })}
            </ResponsiveGrid>
          </div>
        </section>

        {/* ── Open Positions (Horizontal Drawer Unfurl with Spring Physics) ── */}
        <section id="open-positions" className="overflow-x-hidden py-16">
          <div className="container-custom">
            <SectionHeader
              kicker="Current Opportunities"
              title="Open Positions"
              description="Explore active engineering, field operations, and software roles across INTAM SOLUTIONS."
            />

            {careers.length > 0 && (
              <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                      filter === 'all'
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700'
                    }`}
                  >
                    All Roles ({careers.length})
                  </button>
                  {departments.map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => setFilter(dept)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                        filter === dept
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700'
                      }`}
                    >
                      {dept}
                    </button>
                  ))}
                </div>

                <div className="flex min-h-[42px] w-full max-w-[320px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 shadow-sm focus-within:border-brand-500">
                  <Search size={15} className="text-slate-400" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search roles, skills, or location…"
                    aria-label="Search open positions"
                    className="w-full border-0 bg-transparent text-xs font-medium text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-0"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      aria-label="Clear search"
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            )}

            {loading ? (
              <PublicLoadingGrid count={3} cols={2} />
            ) : error ? (
              <PublicErrorState message={error} onRetry={loadCareers} />
            ) : filtered.length === 0 ? (
              <PublicEmptyState
                title={
                  careers.length === 0
                    ? 'No Open Positions Right Now'
                    : 'No Roles Match Your Filter'
                }
                message={
                  careers.length === 0
                    ? 'We do not have active vacancies listed at the moment, but we always welcome resumes from talented security technicians, automation specialists, and software engineers.'
                    : 'Try clearing your department filter or search term to view all open positions.'
                }
                onReset={
                  careers.length > 0 && (filter !== 'all' || searchTerm)
                    ? () => {
                        setFilter('all');
                        setSearchTerm('');
                      }
                    : undefined
                }
                actionLabel="Send General Application"
                actionHref="/contact?subject=General%20Career%20Inquiry"
              />
            ) : (
              <div className="space-y-4">
                {filtered.map((career, idx) => (
                  <motion.div
                    key={`${filter}-${career.id}`}
                    style={{ transformOrigin: 'left center' }}
                    initial={{ x: -46, scaleX: 0.96, opacity: 0 }}
                    whileInView={{ x: 0, scaleX: 1, opacity: 1 }}
                    whileHover={{ x: 5, transition: { duration: 0.2, ease: 'easeOut' } }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      type: 'spring',
                      stiffness: 230,
                      damping: 24,
                      delay: idx * 0.1,
                    }}
                  >
                    <CareerCard
                      career={career}
                      onViewDetails={setSelectedCareer}
                    />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </section>

        <CTASection
          eyebrow="Join Our Talent Network"
          title="Don’t See Your Exact Role Listed?"
          description="Introduce yourself and share your experience in electronic security, structured networking, or software development. We review every profile carefully."
          primaryLabel="Submit Your Profile"
          primaryHref="/contact?subject=Talent%20Network%20Introduction"
        />
      </main>

      {/* ── Career Role Detail Modal ─────────────────────────────────────── */}
      <PublicDetailModal
        open={Boolean(selectedCareer)}
        onClose={() => setSelectedCareer(null)}
        title={selectedCareer?.title ?? ''}
        subtitle={
          selectedCareer?.department
            ? `INTAM SOLUTIONS · ${selectedCareer.department}`
            : 'INTAM SOLUTIONS · Career Opportunity'
        }
      >
        {selectedCareer && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#526078]">
              {selectedCareer.location && (
                <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-3 py-1 text-brand-700">
                  <MapPin size={13} /> {selectedCareer.location}
                </span>
              )}
              <span className="rounded-md border border-[#dbe6f6] bg-[#f8fafd] px-3 py-1 uppercase text-navy-ink">
                {selectedCareer.type.replace('-', ' ')}
              </span>
              {selectedCareer.isRemote && (
                <span className="rounded-md bg-emerald-50 px-3 py-1 text-emerald-700">
                  Remote Friendly
                </span>
              )}
              {selectedCareer.salary && (
                <span className="inline-flex items-center gap-1 font-extrabold text-navy-ink">
                  <Award size={14} className="text-brand-600" /> {selectedCareer.salary}
                </span>
              )}
            </div>

            {selectedCareer.description && (
              <div>
                <h4 className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-700">
                  Role Overview
                </h4>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#44546d]">
                  {selectedCareer.description}
                </p>
              </div>
            )}

            {Array.isArray(selectedCareer.requirements) &&
              selectedCareer.requirements.length > 0 && (
                <div className="rounded-xl border border-[#e2eaf5] bg-[#f8fafd] p-4">
                  <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-brand-700">
                    Requirements &amp; Qualifications
                  </h4>
                  <ul className="space-y-2">
                    {selectedCareer.requirements.map((req, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs font-medium text-navy-ink"
                      >
                        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-600" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            <div className="flex justify-end border-t border-[#eef2f8] pt-4">
              <Link
                href={`/contact?subject=${encodeURIComponent(
                  `Job Application: ${selectedCareer.title}`,
                )}`}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
              >
                Apply for This Position <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}
      </PublicDetailModal>

      <Footer />
    </div>
  );
}
