'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { servicesService } from '@/services/services.service';
import { projectsService } from '@/services/projects.service';
import type { Service, Project } from '@/types';

// ── Skeleton loaders ────────────────────────────────────────────────────────
function ServiceSkeleton() {
  return (
    <div className="animate-pulse rounded-xl bg-white p-6 shadow-sm border border-gray-100">
      <div className="mb-3 h-10 w-10 rounded-lg bg-gray-200" />
      <div className="mb-2 h-4 w-32 rounded bg-gray-200" />
      <div className="h-3 w-full rounded bg-gray-100" />
      <div className="mt-1 h-3 w-3/4 rounded bg-gray-100" />
    </div>
  );
}

function ProjectSkeleton() {
  return (
    <div className="animate-pulse rounded-xl bg-white shadow-sm border border-gray-100 overflow-hidden">
      <div className="h-48 bg-gray-200" />
      <div className="p-5">
        <div className="mb-2 h-4 w-40 rounded bg-gray-200" />
        <div className="h-3 w-full rounded bg-gray-100" />
        <div className="mt-1 h-3 w-2/3 rounded bg-gray-100" />
      </div>
    </div>
  );
}

// ── Service card ────────────────────────────────────────────────────────────
function ServiceCard({ service }: { service: Service }) {
  return (
    <div className="group rounded-xl bg-white p-6 shadow-sm border border-gray-100 hover:shadow-md hover:border-brand-200 transition-all duration-200">
      {service.icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 text-2xl">
          {service.icon}
        </div>
      )}
      <h3 className="mb-2 text-lg font-semibold text-gray-900 group-hover:text-brand-600 transition-colors">
        {service.name}
      </h3>
      {service.description && (
        <p className="text-sm text-gray-600 leading-relaxed line-clamp-3">{service.description}</p>
      )}
    </div>
  );
}

// ── Project card ────────────────────────────────────────────────────────────
function ProjectCard({ project }: { project: Project }) {
  return (
    <div className="group rounded-xl bg-white shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200">
      {project.imageUrl ? (
        <img
          src={project.imageUrl}
          alt={project.title}
          className="h-48 w-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="flex h-48 items-center justify-center bg-gradient-to-br from-brand-50 to-blue-50">
          <span className="text-4xl opacity-40">🏗️</span>
        </div>
      )}
      <div className="p-5">
        <h3 className="mb-1 font-semibold text-gray-900 group-hover:text-brand-600 transition-colors">
          {project.title}
        </h3>
        {project.client && (
          <p className="mb-2 text-xs font-medium text-brand-600 uppercase tracking-wide">{project.client}</p>
        )}
        {project.description && (
          <p className="text-sm text-gray-600 leading-relaxed line-clamp-2">{project.description}</p>
        )}
        {Array.isArray(project.technologies) && project.technologies.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {project.technologies.slice(0, 4).map((tech) => (
              <span key={tech} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                {tech}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Stats counter ────────────────────────────────────────────────────────────
const STATS = [
  { label: 'Projects Delivered', value: '50+' },
  { label: 'Happy Clients', value: '30+' },
  { label: 'Years Experience', value: '5+' },
  { label: 'Team Members', value: '20+' },
];

// ── Main page ───────────────────────────────────────────────────────────────
export default function HomePage() {
  const [services, setServices]           = useState<Service[]>([]);
  const [projects, setProjects]           = useState<Project[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);

  useEffect(() => {
    // Fetch services and featured projects in parallel
    servicesService.getAll(1, 6)
      .then((res) => setServices(Array.isArray(res) ? res : (res as { data?: Service[] }).data ?? []))
      .catch(() => setServices([]))
      .finally(() => setServicesLoading(false));

    projectsService.getFeatured()
      .then((res) => setProjects(Array.isArray(res) ? res : (res as { data?: Project[] }).data ?? []))
      .catch(() => setProjects([]))
      .finally(() => setProjectsLoading(false));
  }, []);

  return (
    <>
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-blue-900 text-white">
        <div className="absolute inset-0 bg-grid-white/[0.03]" />
        <div className="container-custom relative py-24 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <span className="mb-4 inline-block rounded-full bg-brand-700/60 px-4 py-1.5 text-sm font-medium text-brand-200 ring-1 ring-brand-600/50">
              Enterprise Software Solutions
            </span>
            <h1 className="mb-6 text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              Building the Future of{' '}
              <span className="text-brand-300">Digital Innovation</span>
            </h1>
            <p className="mb-8 text-lg text-brand-100 leading-relaxed">
              INTAM SOLUTIONS delivers enterprise-grade software — from custom web applications
              to intelligent automation systems — that scale with your business.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/contact"
                className="rounded-xl bg-white px-8 py-3.5 text-sm font-semibold text-brand-900 hover:bg-brand-50 transition-colors shadow-lg shadow-black/20"
              >
                Start a Project
              </Link>
              <Link
                href="/projects"
                className="rounded-xl border border-white/30 bg-white/10 px-8 py-3.5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 transition-colors"
              >
                View Our Work
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ────────────────────────────────────────────────────────── */}
      <section className="border-b border-gray-100 bg-white">
        <div className="container-custom py-12">
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-3xl font-bold text-brand-600">{s.value}</div>
                <div className="mt-1 text-sm text-gray-500">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Services ─────────────────────────────────────────────────────── */}
      <section className="bg-gray-50 py-20">
        <div className="container-custom">
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-bold text-gray-900">What We Do</h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              End-to-end software services designed to accelerate your business goals.
            </p>
          </div>

          {servicesLoading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <ServiceSkeleton key={i} />)}
            </div>
          ) : services.length === 0 ? (
            <p className="text-center text-gray-500">No services listed yet.</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => <ServiceCard key={s.id} service={s} />)}
            </div>
          )}

          <div className="mt-10 text-center">
            <Link
              href="/services"
              className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-6 py-3 text-sm font-medium text-brand-700 hover:bg-brand-50 transition-colors"
            >
              View All Services →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Featured Projects ─────────────────────────────────────────────── */}
      <section className="bg-white py-20">
        <div className="container-custom">
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-bold text-gray-900">Featured Work</h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              A selection of projects we're proud to have delivered.
            </p>
          </div>

          {projectsLoading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => <ProjectSkeleton key={i} />)}
            </div>
          ) : projects.length === 0 ? (
            <p className="text-center text-gray-500">No featured projects yet.</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
            </div>
          )}

          <div className="mt-10 text-center">
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-6 py-3 text-sm font-medium text-brand-700 hover:bg-brand-50 transition-colors"
            >
              View All Projects →
            </Link>
          </div>
        </div>
      </section>

      {/* ── CTA Banner ───────────────────────────────────────────────────── */}
      <section className="bg-brand-800 py-16 text-white">
        <div className="container-custom text-center">
          <h2 className="mb-4 text-3xl font-bold">Ready to Build Something Great?</h2>
          <p className="mb-8 text-brand-200 max-w-xl mx-auto">
            Let's discuss your project requirements and find the right solution for your business.
          </p>
          <Link
            href="/contact"
            className="inline-block rounded-xl bg-white px-8 py-3.5 text-sm font-semibold text-brand-900 hover:bg-brand-50 transition-colors shadow-lg"
          >
            Get in Touch
          </Link>
        </div>
      </section>

      <Footer />
    </>
  );
}
