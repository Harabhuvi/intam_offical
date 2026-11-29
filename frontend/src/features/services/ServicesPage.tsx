'use client';
import { useEffect, useState } from 'react';
import { servicesService } from '@/services/services.service';
import type { Service, PaginatedResponse } from '@/types';

/**
 * ServicesPage — Module 4: Services
 * Fetches services from the backend and renders them in a grid.
 */
export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => {
    servicesService.getAll(1, 20)
      .then((res: PaginatedResponse<Service>) => setServices(res.data))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (error)   return <ErrorBanner message={error} />;

  return (
    <main className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-gradient-to-br from-brand-900 to-brand-700 py-20 text-white">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h1 className="text-4xl font-bold md:text-5xl">Our Services</h1>
          <p className="mt-4 text-lg text-brand-100">
            End-to-end technology solutions that drive your business forward.
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        {services.length === 0 ? (
          <EmptyState message="No services available yet. Check back soon." />
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="bg-brand-50 py-16">
        <div className="mx-auto max-w-2xl px-4 text-center">
          <h2 className="text-3xl font-bold text-brand-900">Ready to get started?</h2>
          <p className="mt-3 text-gray-600">
            Contact us today and let&apos;s discuss how we can help your business.
          </p>
          <a
            href="/contact"
            className="mt-6 inline-block rounded-lg bg-brand-600 px-8 py-3 font-semibold text-white hover:bg-brand-700 transition-colors"
          >
            Get in Touch
          </a>
        </div>
      </section>
    </main>
  );
}

function ServiceCard({ service }: { service: Service }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
      {service.icon && (
        <div className="mb-4 text-4xl">{service.icon}</div>
      )}
      <h3 className="text-xl font-semibold text-gray-900">{service.name}</h3>
      {service.description && (
        <p className="mt-2 text-gray-600 text-sm leading-relaxed line-clamp-4">
          {service.description}
        </p>
      )}
      <a
        href={`/contact?service=${service.slug}`}
        className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline"
      >
        Learn more →
      </a>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-48 animate-pulse rounded-2xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-center">
      <p className="text-red-600">Failed to load services: {message}</p>
      <button
        onClick={() => window.location.reload()}
        className="mt-4 rounded-lg bg-brand-600 px-6 py-2 text-white hover:bg-brand-700"
      >
        Retry
      </button>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-20 text-center text-gray-500">{message}</div>
  );
}
