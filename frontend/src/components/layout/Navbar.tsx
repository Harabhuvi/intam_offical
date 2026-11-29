'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui';

const navLinks = [
  { label: 'Home',     href: '/' },
  { label: 'About',    href: '/about' },
  { label: 'Services', href: '/services' },
  { label: 'Products', href: '/products' },
  { label: 'Projects', href: '/projects' },
  { label: 'Careers',  href: '/careers' },
  { label: 'Contact',  href: '/contact' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur border-b border-gray-200">
      <nav className="container-custom flex h-16 items-center justify-between">
        <Link href="/" className="text-xl font-bold text-brand-700">
          INTAM<span className="text-brand-500">SOLUTIONS</span>
        </Link>

        {/* Desktop */}
        <ul className="hidden md:flex gap-6">
          {navLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="text-sm font-medium text-gray-600 hover:text-brand-600 transition">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <Button size="sm" className="hidden md:inline-flex" asChild>
          <Link href="/contact">Get in Touch</Link>
        </Button>

        {/* Mobile toggle */}
        <button className="md:hidden" onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden bg-white border-t border-gray-200 px-4 pb-4">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block py-2 text-sm font-medium text-gray-700 hover:text-brand-600"
            >
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
