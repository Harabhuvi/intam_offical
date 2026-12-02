'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cpu,
  Headset,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  AnimatedVideoBanner,
  CTASection,
  PublicDetailModal,
  PublicEmptyState,
  PublicErrorState,
  PublicLoadingGrid,
  RenderServiceIcon,
  ResponsiveGrid,
  SectionHeader,
  ServiceCard,
} from '@/components/public';
import { servicesService } from '@/services/services.service';
import type { Service, PaginatedResponse } from '@/types';

const DELIVERY_BENEFITS = [
  {
    icon: ClipboardCheck,
    title: 'Site Survey & System Architecture',
    desc: 'Every engagement begins with an on-site or blueprint evaluation of camera angles, entry choke points, cable pathways, and power budgets.',
  },
  {
    icon: Wrench,
    title: 'Certified Turnkey Installation',
    desc: 'Neat conduit work, labeled Cat6/fiber terminations, rack dressing, NVR storage tuning, and rigorous acceptance testing.',
  },
  {
    icon: Cpu,
    title: 'Software & Cloud Integration',
    desc: 'Mobile alerting, centralized multi-site dashboards, attendance ERP sync, and custom web portals engineered in-house.',
  },
  {
    icon: Headset,
    title: 'Preventive AMC & Rapid SLA',
    desc: 'Scheduled health audits, firmware hardening, lens cleaning, and priority technician dispatch to keep uptime high.',
  },
];

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [requestedSlug, setRequestedSlug] = useState<string | null>(null);

  const loadServices = () => {
    setLoading(true);
    setError(null);
    servicesService
      .getAll(1, 30)
      .then((res: PaginatedResponse<Service>) => {
        setServices(Array.isArray(res) ? res : res.data ?? []);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  const handleViewDetails = async (service: Service) => {
    setSelectedService(service);
    setDetailLoading(true);
    try {
      const full = await servicesService.getById(service.id);
      setSelectedService(full);
    } catch {
      // keep list projection fallback
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    const syncParamsFromUrl = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      setRequestedSlug(params.get('service'));
    };

    syncParamsFromUrl();
    loadServices();

    window.addEventListener('popstate', syncParamsFromUrl);
    window.addEventListener('intam:url-sync', syncParamsFromUrl);
    return () => {
      window.removeEventListener('popstate', syncParamsFromUrl);
      window.removeEventListener('intam:url-sync', syncParamsFromUrl);
    };
  }, []);

  useEffect(() => {
    if (!requestedSlug || services.length === 0) return;
    const match = services.find(
      (s) => s.slug === requestedSlug || s.id === requestedSlug,
    );
    if (match) {
      void handleViewDetails(match);
      setRequestedSlug(null);
    }
  }, [requestedSlug, services]);

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-ink">
      <Navbar />

      <main className="min-h-[70vh] overflow-x-hidden">
        <AnimatedVideoBanner
          breadcrumbs={[{ label: 'Services' }]}
          eyebrow="Services & Annual Maintenance"
          title="End-to-End Engineering"
          highlight="& Lifecycle Support"
          subtitle="Site architecture, certified turnkey installation, custom enterprise software, and 24/7 preventive AMC support."
          videoSrc="https://assets.mixkit.co/videos/preview/mixkit-network-connection-lines-background-31377-large.mp4"
        />

        {/* ── Dynamic Services Grid ──────────────────────────────────────── */}
        <section id="consultation" className="overflow-x-hidden py-16">
          <div className="container-custom">
            <SectionHeader
              kicker="Our Service Portfolio"
              title="Specialized Services for Every Stage"
              description="Service scope, engineering deliverables, and maintenance schedules are tailored around your building infrastructure and operational priorities."
            />

            {loading ? (
              <PublicLoadingGrid count={6} cols={3} />
            ) : error ? (
              <PublicErrorState message={error} onRetry={loadServices} />
            ) : services.length === 0 ? (
              <PublicEmptyState
                title="No services published yet"
                message="Our engineering service catalog is being updated. Contact us directly to discuss security installation, automation, or custom software."
                actionLabel="Speak With Our Team"
                actionHref="/contact"
              />
            ) : (
              <div className="[perspective:1200px]">
                <ResponsiveGrid cols={3}>
                  {services.map((service, index) => (
                    <motion.div
                      key={service.id}
                      style={{
                        transformPerspective: 1100,
                        transformOrigin: 'bottom center',
                      }}
                      initial={{
                        y: 50,
                        rotateX: 12,
                        scale: 0.95,
                        opacity: 0,
                      }}
                      whileInView={{
                        y: 0,
                        rotateX: 0,
                        scale: 1,
                        opacity: 1,
                      }}
                      whileHover={{
                        y: -6,
                        transition: { duration: 0.22, ease: 'easeOut' },
                      }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: 0.6,
                        delay: index * 0.12,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="flex h-full rounded-[14px] transition-shadow duration-300 hover:shadow-[0_0_0_1px_rgba(29,78,216,0.38),0_18px_38px_-10px_rgba(29,78,216,0.20)]"
                    >
                      <ServiceCard
                        service={service}
                        onViewDetails={handleViewDetails}
                        className="hover:translate-y-0 hover:border-brand-300"
                      />
                    </motion.div>
                  ))}
                </ResponsiveGrid>
              </div>
            )}
          </div>
        </section>

        {/* ── Service Capabilities & Benefits ────────────────────────────── */}
        <section className="overflow-x-hidden border-t border-slate-200 bg-white py-16">
          <div className="container-custom">
            <SectionHeader
              kicker="Why Clients Partner With Us"
              title="Disciplined Delivery & Measurable Reliability"
              description="Every deployment follows structured engineering standards so your security and automation systems remain dependable years after handover."
            />

            <div className="[perspective:1200px]">
              <ResponsiveGrid cols={2}>
                {DELIVERY_BENEFITS.map(({ icon: BenefitIcon, title, desc }, index) => (
                  <motion.article
                    key={title}
                    style={{
                      transformPerspective: 1100,
                      transformOrigin: 'bottom center',
                    }}
                    initial={{
                      y: 50,
                      rotateX: 12,
                      scale: 0.95,
                      opacity: 0,
                    }}
                    whileInView={{
                      y: 0,
                      rotateX: 0,
                      scale: 1,
                      opacity: 1,
                    }}
                    whileHover={{
                      y: -5,
                      transition: { duration: 0.22, ease: 'easeOut' },
                    }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.58,
                      delay: index * 0.12,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 transition-[border-color,background-color,box-shadow] duration-300 hover:border-brand-300 hover:bg-white hover:shadow-[0_0_0_1px_rgba(29,78,216,0.32),0_16px_34px_-10px_rgba(29,78,216,0.16)]"
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-brand-100 bg-surface-sky text-brand-600">
                      <BenefitIcon size={22} />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#0F172A]">{title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
                    </div>
                  </motion.article>
                ))}
              </ResponsiveGrid>
            </div>

            {/* SLA Highlight Bar */}
            <div className="mt-10 grid gap-4 rounded-2xl border border-[#d6e4f7] bg-gradient-to-r from-[#eff5ff] to-white p-6 sm:grid-cols-3">
              {[
                { icon: ShieldCheck, label: 'OEM-Certified Hardware & Tooling' },
                { icon: Clock, label: 'Scheduled Preventive Health Audits' },
                { icon: CheckCircle2, label: 'Transparent Documentation & Handover' },
              ].map(({ icon: ItemIcon, label }) => (
                <div key={label} className="flex items-center gap-3 text-sm font-bold text-navy-ink">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-brand-600 shadow-sm">
                    <ItemIcon size={18} />
                  </span>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── AMC & Consultation CTA ─────────────────────────────────────── */}
        <CTASection
          id="amc"
          eyebrow="Annual Maintenance & Turnkey Support"
          title="Need Installation or an Annual Maintenance Contract (AMC)?"
          description="Ask about a tailored plan for quarterly inspections, preventive health checks, and priority support for existing or new security infrastructure."
          primaryLabel="Request Service Proposal"
          primaryHref="/contact"
          secondaryLabel="View Past Projects"
          secondaryHref="/projects"
        />
      </main>

      {/* ── Service Detail Modal ─────────────────────────────────────────── */}
      <PublicDetailModal
        open={Boolean(selectedService)}
        onClose={() => setSelectedService(null)}
        title={selectedService?.name ?? ''}
        subtitle="INTAM SOLUTIONS · Engineering Service Scope"
      >
        {selectedService && (
          <div className="space-y-5">
            <div className="flex items-center gap-3.5 rounded-xl border border-[#e3ecf8] bg-[#f7faff] p-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">
                <RenderServiceIcon icon={selectedService.icon} />
              </span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-brand-600">
                  Turnkey Engineering Service
                </p>
                <p className="text-sm font-bold text-navy-ink">{selectedService.name}</p>
              </div>
            </div>

            {detailLoading ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-3.5 w-full rounded bg-slate-200" />
                <div className="h-3.5 w-4/5 rounded bg-slate-200" />
              </div>
            ) : (
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#44546d]">
                {selectedService.description ||
                  'Contact our engineering team for a customized scope of work, site assessment schedule, and SLA options.'}
              </p>
            )}

            <div className="flex justify-end border-t border-[#eef2f8] pt-4">
              <Link
                href={`/contact?service=${encodeURIComponent(
                  selectedService.slug || selectedService.name,
                )}`}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-700"
              >
                Schedule Consultation <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}
      </PublicDetailModal>

      <Footer />
    </div>
  );
}
