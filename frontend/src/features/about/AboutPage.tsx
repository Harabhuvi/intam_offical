'use client';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

// ── Team values ─────────────────────────────────────────────────────────────
const VALUES = [
  {
    icon: '🎯',
    title: 'Mission-Driven',
    description:
      'Every line of code we write is in service of our clients\' goals — not our own technical preferences.',
  },
  {
    icon: '🏗️',
    title: 'Built to Scale',
    description:
      'We architect solutions that grow with your business, using proven enterprise patterns from day one.',
  },
  {
    icon: '🤝',
    title: 'Partnership Mindset',
    description:
      'We embed as an extension of your team — transparent, collaborative, and genuinely invested in outcomes.',
  },
  {
    icon: '🔬',
    title: 'Engineering Excellence',
    description:
      'Rigorous code review, automated testing, and clean architecture are non-negotiables on every project.',
  },
];

// ── Team members (static — can be fetched from CMS if needed) ───────────────
const TEAM = [
  { name: 'Mohammed Irfan', role: 'Founder & Lead Architect', initials: 'MI' },
  { name: 'Thouseef Ahmed', role: 'Full-Stack Engineer', initials: 'TA' },
  { name: 'Aneesa Fathima', role: 'UI/UX Designer', initials: 'AF' },
  { name: 'Nabil Rahman', role: 'DevOps Engineer', initials: 'NR' },
];

// ── Tech stack ───────────────────────────────────────────────────────────────
const TECH = [
  'Next.js', 'React', 'TypeScript', 'NestJS', 'Node.js',
  'PostgreSQL', 'Redis', 'Docker', 'AWS', 'Tailwind CSS',
];

export default function AboutPage() {
  return (
    <>
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-gray-900 to-brand-900 py-20 text-white">
        <div className="container-custom text-center">
          <span className="mb-4 inline-block rounded-full bg-brand-700/60 px-4 py-1.5 text-sm font-medium text-brand-200 ring-1 ring-brand-600/50">
            About INTAM SOLUTIONS
          </span>
          <h1 className="mb-4 text-4xl font-bold lg:text-5xl">
            Enterprise Software,{' '}
            <span className="text-brand-300">Human-Centred</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-gray-300 leading-relaxed">
            We are a team of engineers and designers who believe great software changes businesses.
            Since 2019, we have partnered with organisations across the GCC to build systems that last.
          </p>
        </div>
      </section>

      {/* ── Our Story ────────────────────────────────────────────────────── */}
      <section className="bg-white py-20">
        <div className="container-custom">
          <div className="mx-auto max-w-3xl">
            <h2 className="mb-6 text-3xl font-bold text-gray-900">Our Story</h2>
            <div className="space-y-4 text-gray-600 leading-relaxed">
              <p>
                INTAM SOLUTIONS was founded with a single belief: that high-quality software should not
                be the exclusive privilege of large corporations. We started as a small consulting team
                helping local businesses digitise their operations, and have since grown into a full-service
                software development house.
              </p>
              <p>
                Today our team of engineers, designers, and product strategists delivers everything from
                custom web applications and mobile platforms to AI-powered automation systems and
                enterprise integrations.
              </p>
              <p>
                We work with clients ranging from early-stage startups to established enterprises —
                always with the same commitment to quality, transparency, and long-term partnership.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Values ───────────────────────────────────────────────────────── */}
      <section className="bg-gray-50 py-20">
        <div className="container-custom">
          <h2 className="mb-12 text-center text-3xl font-bold text-gray-900">What We Stand For</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => (
              <div
                key={v.title}
                className="rounded-xl bg-white p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
              >
                <div className="mb-3 text-3xl">{v.icon}</div>
                <h3 className="mb-2 font-semibold text-gray-900">{v.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{v.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Team ─────────────────────────────────────────────────────────── */}
      <section className="bg-white py-20">
        <div className="container-custom">
          <h2 className="mb-12 text-center text-3xl font-bold text-gray-900">Meet the Team</h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map((member) => (
              <div key={member.name} className="text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-brand-700 text-xl font-bold shadow-sm">
                  {member.initials}
                </div>
                <h3 className="font-semibold text-gray-900">{member.name}</h3>
                <p className="text-sm text-gray-500 mt-0.5">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Tech Stack ───────────────────────────────────────────────────── */}
      <section className="bg-gray-50 py-16">
        <div className="container-custom text-center">
          <h2 className="mb-8 text-2xl font-bold text-gray-900">Our Technology Stack</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {TECH.map((t) => (
              <span
                key={t}
                className="rounded-full bg-white px-5 py-2 text-sm font-medium text-gray-700 shadow-sm border border-gray-200 hover:border-brand-300 transition-colors"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="bg-brand-800 py-16 text-white">
        <div className="container-custom text-center">
          <h2 className="mb-4 text-3xl font-bold">Work With Us</h2>
          <p className="mb-8 text-brand-200 max-w-xl mx-auto">
            Have a project in mind? We'd love to hear about it. Let's build something remarkable together.
          </p>
          <Link
            href="/contact"
            className="inline-block rounded-xl bg-white px-8 py-3.5 text-sm font-semibold text-brand-900 hover:bg-brand-50 transition-colors shadow-lg"
          >
            Start a Conversation
          </Link>
        </div>
      </section>

      <Footer />
    </>
  );
}
