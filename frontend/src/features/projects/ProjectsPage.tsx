'use client';
import { useEffect, useState } from 'react';
import { projectsService } from '@/services/projects.service';
import type { Project, PaginatedResponse } from '@/types';

/**
 * ProjectsPage — Module 6: Projects
 */
export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => {
    projectsService.getAll(1, 12)
      .then((res: PaginatedResponse<Project>) => setProjects(res.data))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (error)   return <ErrorBanner message={error} />;

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="bg-gradient-to-br from-indigo-900 to-indigo-700 py-20 text-white">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h1 className="text-4xl font-bold md:text-5xl">Our Work</h1>
          <p className="mt-4 text-lg text-indigo-200">
            Real projects. Real impact. Delivered for clients worldwide.
          </p>
        </div>
      </section>

      {/* Projects Masonry Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        {projects.length === 0 ? (
          <div className="py-20 text-center text-gray-500">No projects to display yet.</div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <div className="group flex flex-col rounded-2xl bg-white shadow-sm hover:shadow-lg transition-all overflow-hidden border border-gray-100">
      {project.imageUrl && (
        <div className="relative h-48 overflow-hidden">
          <img
            src={project.imageUrl}
            alt={project.title}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {project.isFeatured && (
            <span className="absolute top-3 left-3 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
              Featured
            </span>
          )}
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-semibold text-gray-900 text-lg">{project.title}</h3>
        {project.client && (
          <p className="mt-1 text-sm text-gray-500">Client: {project.client}</p>
        )}
        {project.description && (
          <p className="mt-2 text-sm text-gray-600 leading-relaxed line-clamp-3">
            {project.description}
          </p>
        )}
        {project.technologies && project.technologies.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {project.technologies.slice(0, 5).map((tech) => (
              <span
                key={tech}
                className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
              >
                {tech}
              </span>
            ))}
          </div>
        )}
        <div className="mt-auto pt-4 flex justify-between items-center text-xs text-gray-400">
          {project.startDate && <span>Since {project.startDate}</span>}
          {project.endDate && <span>→ {project.endDate}</span>}
        </div>
      </div>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-center">
      <p className="text-red-600">Failed to load projects: {message}</p>
      <button onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-indigo-600 px-6 py-2 text-white">Retry</button>
    </div>
  );
}
