'use client';
import { useEffect, useState } from 'react';
import { careersService } from '@/services/careers.service';
import type { CareerPost, PaginatedResponse } from '@/types';

/**
 * CareersPage — Module 8: Careers
 */
export default function CareersPage() {
  const [careers, setCareers] = useState<CareerPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [filter, setFilter]   = useState<string>('all');

  useEffect(() => {
    careersService.getAll(1, 50)
      .then((res: PaginatedResponse<CareerPost>) => setCareers(res.data))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all'
    ? careers
    : careers.filter((c) => c.type === filter || c.department === filter);

  const departments = Array.from(new Set(careers.map((c) => c.department)));

  if (loading) return <PageSkeleton />;
  if (error)   return <ErrorBanner message={error} />;

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="bg-gradient-to-br from-purple-900 to-purple-700 py-20 text-white">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h1 className="text-4xl font-bold md:text-5xl">Join Our Team</h1>
          <p className="mt-4 text-purple-200 text-lg">
            Build the future with us. We&apos;re hiring talented people who love great work.
          </p>
          <p className="mt-2 text-purple-300">
            {careers.filter((c) => c.status === 'active').length} open positions
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-16">
        {/* Department Filter */}
        {departments.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-2">
            <FilterPill label="All Roles" value="all" active={filter === 'all'} onClick={setFilter} />
            {departments.map((dept) => (
              <FilterPill key={dept} label={dept} value={dept} active={filter === dept} onClick={setFilter} />
            ))}
          </div>
        )}

        {/* Job Listings */}
        {filtered.length === 0 ? (
          <div className="py-20 text-center text-gray-500">
            No open positions in this category right now. Check back soon!
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((career) => (
              <CareerCard key={career.id} career={career} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function FilterPill({
  label, value, active, onClick,
}: {
  label: string; value: string; active: boolean; onClick: (v: string) => void;
}) {
  return (
    <button
      onClick={() => onClick(value)}
      className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? 'bg-purple-600 text-white'
          : 'bg-white text-gray-600 border border-gray-200 hover:border-purple-300'
      }`}
    >
      {label}
    </button>
  );
}

function CareerCard({ career }: { career: CareerPost }) {
  const typeColors: Record<string, string> = {
    'full-time': 'bg-green-100 text-green-700',
    'part-time': 'bg-yellow-100 text-yellow-700',
    'contract':  'bg-blue-100 text-blue-700',
    'remote':    'bg-purple-100 text-purple-700',
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-100 hover:border-purple-200 hover:shadow-md transition-all">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">{career.title}</h3>
          <p className="mt-1 text-sm text-gray-500">
            {career.department} · {career.location}
            {career.isRemote && ' · 🌍 Remote OK'}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${typeColors[career.type] ?? 'bg-gray-100 text-gray-600'}`}>
          {career.type.replace('-', ' ')}
        </span>
      </div>

      {career.description && (
        <p className="mt-3 text-sm text-gray-600 leading-relaxed line-clamp-3">
          {career.description}
        </p>
      )}

      {career.requirements && career.requirements.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Requirements</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {career.requirements.slice(0, 5).map((req, i) => (
              <li key={i} className="rounded-md bg-gray-50 px-2 py-0.5 text-xs text-gray-600">
                {req}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        {career.salary && (
          <p className="text-sm font-medium text-gray-700">💰 {career.salary}</p>
        )}
        <a
          href={`/contact?subject=Job Application: ${encodeURIComponent(career.title)}`}
          className="ml-auto rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700 transition-colors"
        >
          Apply Now
        </a>
      </div>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-36 animate-pulse rounded-xl bg-gray-100" />
      ))}
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 text-center">
      <p className="text-red-600">Failed to load careers: {message}</p>
      <button onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-purple-600 px-6 py-2 text-white">Retry</button>
    </div>
  );
}
