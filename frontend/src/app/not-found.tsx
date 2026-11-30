'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas text-navy-ink">
      <Navbar />
      <main className="container-custom flex flex-1 flex-col items-center justify-center py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center"
        >
          <span className="eyebrow-pill mb-4">404 · NOT FOUND</span>
          <h1 className="text-5xl font-extrabold tracking-tight text-navy-heading sm:text-6xl">
            Page not found
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#44546d]">
            The page you are looking for does not exist or has been moved.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-DEFAULT bg-brand-600 px-6 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-brand-700"
            >
              Go Home
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-DEFAULT border border-surface-line bg-white px-6 py-3 text-sm font-bold text-navy-dark transition hover:border-brand-300 hover:bg-brand-50"
            >
              Contact Support
            </Link>
          </div>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
}
