'use client';
import { useEffect, useState } from 'react';
import { productsService } from '@/services/products.service';
import type { Product, PaginatedResponse } from '@/types';

/**
 * ProductsPage — Module 5: Products
 */
export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => {
    productsService.getAll(1, 20)
      .then((res: PaginatedResponse<Product>) => setProducts(res.data))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (error)   return <ErrorBanner message={error} />;

  return (
    <main className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-900 to-slate-700 py-20 text-white">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h1 className="text-4xl font-bold md:text-5xl">Our Products</h1>
          <p className="mt-4 text-lg text-slate-300">
            Purpose-built software solutions for modern enterprises.
          </p>
        </div>
      </section>

      {/* Products Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        {products.length === 0 ? (
          <div className="py-20 text-center text-gray-500">No products available yet.</div>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function ProductCard({ product }: { product: Product }) {
  return (
    <div className="flex flex-col rounded-2xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {product.imageUrl && (
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-48 w-full object-cover"
        />
      )}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-xl font-semibold text-gray-900">{product.name}</h3>
        {product.shortDescription && (
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">{product.shortDescription}</p>
        )}
        {product.features && product.features.length > 0 && (
          <ul className="mt-4 space-y-1 flex-1">
            {product.features.slice(0, 4).map((f, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                <span className="text-green-500">✓</span> {f}
              </li>
            ))}
          </ul>
        )}
        <a
          href={`/contact?product=${product.slug}`}
          className="mt-6 inline-block w-full rounded-lg bg-brand-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
        >
          Request Demo
        </a>
      </div>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-72 animate-pulse rounded-2xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-center">
      <p className="text-red-600">Failed to load products: {message}</p>
      <button onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-brand-600 px-6 py-2 text-white">Retry</button>
    </div>
  );
}
