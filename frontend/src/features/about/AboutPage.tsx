'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, Eye, ShieldCheck } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  CTASection,
  HeroSection,
  ResponsiveGrid,
  SectionHeader,
  StatsSection,
} from '@/components/public';
import { pagesService } from '@/services/pages.service';
import {
  DEFAULT_ABOUT_CONTENT,
  parseAboutContent,
  type AboutContentData,
} from '@/features/admin/AdminAboutPage';

export default function AboutPage() {
  const [content, setContent] = useState<AboutContentData>(DEFAULT_ABOUT_CONTENT);

  useEffect(() => {
    pagesService
      .getAll(1, 50)
      .then(async (res) => {
        const list = Array.isArray(res) ? res : res?.data ?? [];
        const aboutMeta = list.find((p) => p.slug === 'about' && p.status === 'published');
        if (!aboutMeta) return;
        const fullPage = await pagesService.getById(aboutMeta.id);
        if (fullPage?.content) {
          setContent(parseAboutContent(fullPage.content));
        }
      })
      .catch(() => {
        // Fallback to default About Us content when not yet edited in /admin/about
      });
  }, []);

  return (
    <div className="min-h-screen bg-surface-canvas text-navy-ink">
      <Navbar />

      <main className="min-h-[70vh] overflow-x-hidden">
        {/* ── 1. Enterprise Company Hero ─────────────────────────────────── */}
        <HeroSection
          breadcrumbs={[{ label: 'About' }]}
          eyebrow={content.eyebrow}
          title={content.heading}
          highlight={content.highlight}
          description={content.introduction}
          primaryCta={{ label: 'Talk to Our Team', href: '/contact' }}
          secondaryCta={{ label: 'Explore Products', href: '/products' }}
          asideSubtitle="How We Work"
          asideTitle="Plan for the Whole Site"
          asideSteps={[
            { step: '1', label: 'Understand the space & security risks' },
            { step: '2', label: 'Match & integrate dependable systems' },
            { step: '3', label: 'Support performance through the lifecycle' },
          ]}
        />

        {/* ── 2. Company Highlights Strip ────────────────────────────────── */}
        <StatsSection
          stats={[
            { label: 'Core Engineering Domains', value: `${Math.max(content.values.length, 4)}` },
            { label: 'Integrated Technologies', value: `${Math.max(content.techStack.length, 6)}+` },
            { label: 'Leadership & Specialists', value: `${Math.max(content.team.length, 4)}+` },
            { label: 'Lifecycle AMC Coverage', value: '24/7' },
          ]}
        />

        {/* ── 3. Company Story, Mission & Vision (Opposing Split-Pane Converge) ── */}
        <section className="overflow-x-hidden border-b border-slate-200 bg-white py-16">
          <div className="container-custom grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            <motion.div
              initial={{ x: -45, opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="section-kicker mb-2">Company Overview</p>
              <h2 className="mb-4 text-[clamp(1.65rem,3.1vw,2.25rem)] font-extrabold leading-[1.16] tracking-[-0.03em] text-[#0F172A]">
                {content.storyTitle}
              </h2>
              <div className="space-y-4 text-[0.98rem] leading-[1.78] text-slate-600">
                <p>{content.storyParagraph1}</p>
                <p>{content.storyParagraph2}</p>
              </div>
            </motion.div>

            <div className="grid grid-cols-1 gap-4">
              {content.mission && (
                <motion.article
                  initial={{ x: 45, opacity: 0 }}
                  whileInView={{ x: 0, opacity: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.58, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-card"
                >
                  <div className="mb-3 flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white">
                      <Compass size={19} />
                    </span>
                    <h3 className="text-base font-extrabold uppercase tracking-wider text-[#0F172A]">
                      Our Mission
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600">{content.mission}</p>
                </motion.article>
              )}

              {content.vision && (
                <motion.article
                  initial={{ x: 45, opacity: 0 }}
                  whileInView={{ x: 0, opacity: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.58, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-card"
                >
                  <div className="mb-3 flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy-mid text-brand-300">
                      <Eye size={19} />
                    </span>
                    <h3 className="text-base font-extrabold uppercase tracking-wider text-[#0F172A]">
                      Our Vision
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600">{content.vision}</p>
                </motion.article>
              )}
            </div>
          </div>
        </section>

        {/* ── 4. Core Values & Guiding Principles (3D Y-Axis Hinge Reveal) ── */}
        <section className="overflow-x-hidden py-16">
          <div className="container-custom">
            <SectionHeader
              kicker="Core Values"
              title="Clear Planning. Dependable Systems."
              description="From the first site conversation to ongoing maintenance and software scaling, these principles guide how we engineer every solution."
            />

            <div className="[perspective:1200px]">
              <ResponsiveGrid cols={4}>
                {content.values.map((v, idx) => (
                  <motion.article
                    key={v.title}
                    style={{
                      transformPerspective: 1100,
                      transformOrigin: 'left center',
                    }}
                    initial={{ rotateY: -18, x: -22, opacity: 0 }}
                    whileInView={{ rotateY: 0, x: 0, opacity: 1 }}
                    whileHover={{ y: -5, transition: { duration: 0.2 } }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.6,
                      delay: idx * 0.12,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="intam-card min-h-[250px] p-6"
                  >
                    <span
                      aria-hidden="true"
                      className="mb-4 grid h-12 w-12 place-items-center rounded-xl border border-brand-100 bg-surface-sky text-xl font-bold text-brand-700"
                    >
                      {v.icon || <ShieldCheck size={20} />}
                    </span>
                    <h3 className="text-[1.12rem] font-extrabold tracking-[-0.012em] text-[#0F172A]">
                      {v.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-[1.7] text-slate-600">{v.description}</p>
                    {v.tags && v.tags.length > 0 && (
                      <ul className="mt-auto flex flex-wrap gap-1.5 pt-5">
                        {v.tags.map((tag) => (
                          <li
                            key={tag}
                            className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-slate-700"
                          >
                            {tag}
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.article>
                ))}
              </ResponsiveGrid>
            </div>
          </div>
        </section>

        {/* ── 5. Capabilities & Leadership Team (Tag Pop & Alternating Step-Up) ── */}
        <section className="overflow-x-hidden border-t border-slate-200 bg-white py-16">
          <div className="container-custom grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-start">
            <div>
              <p className="section-kicker mb-2">Technical Capabilities</p>
              <h2 className="mb-3 text-[clamp(1.5rem,2.8vw,2rem)] font-extrabold tracking-[-0.025em] text-[#0F172A]">
                Domains &amp; Technologies We Deliver
              </h2>
              <p className="mb-5 text-sm leading-relaxed text-slate-600">
                Our multidisciplinary team combines field electronic security engineering with
                full-stack cloud and IoT software development:
              </p>
              <div className="flex flex-wrap gap-2">
                {content.techStack.map((t, idx) => (
                  <motion.span
                    key={t}
                    initial={{ scale: 0.82, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 20,
                      delay: idx * 0.035,
                    }}
                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-slate-700"
                  >
                    {t}
                  </motion.span>
                ))}
              </div>
            </div>

            {Array.isArray(content.team) && content.team.length > 0 && (
              <div>
                <p className="section-kicker mb-2">Leadership &amp; Specialists</p>
                <h2 className="mb-4 text-[clamp(1.5rem,2.8vw,2rem)] font-extrabold tracking-[-0.025em] text-[#0F172A]">
                  The Team Behind INTAM SOLUTIONS
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {content.team.map((member, idx) => (
                    <motion.div
                      key={member.name}
                      initial={{ y: idx % 2 === 0 ? 24 : 42, opacity: 0 }}
                      whileInView={{ y: 0, opacity: 1 }}
                      whileHover={{ y: -3, scale: 1.015, transition: { duration: 0.18 } }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: 0.52,
                        delay: idx * 0.08,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 transition-[border-color,background-color,box-shadow] hover:border-brand-200 hover:bg-white hover:shadow-card"
                    >
                      <span className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-700 to-brand-500 text-base font-extrabold text-white shadow-sm">
                        {member.initials}
                      </span>
                      <div className="min-w-0">
                        <strong className="block truncate text-sm font-extrabold text-[#0F172A]">
                          {member.name}
                        </strong>
                        <small className="text-xs font-medium text-slate-500">{member.role}</small>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── 6. Contact CTA ─────────────────────────────────────────────── */}
        <CTASection
          eyebrow="Let’s Talk About Your Site"
          title="Start With an Engineering Conversation"
          description="Tell us about your security, automation, or software goals and our team will recommend a clear, practical path forward."
          primaryLabel="Contact Our Team"
          primaryHref="/contact"
          secondaryLabel="View Open Careers"
          secondaryHref="/careers"
        />
      </main>

      <Footer />
    </div>
  );
}
