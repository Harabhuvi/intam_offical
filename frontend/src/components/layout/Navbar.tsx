'use client';
import Link from 'next/link';
import * as NextNavigation from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Search, ChevronDown, ArrowRight, Box, Wrench } from 'lucide-react';
import { productsService } from '@/services/products.service';
import { servicesService } from '@/services/services.service';
import { useHasPersistentShell } from './ShellContext';
import type { Product, Service } from '@/types';

interface NavChild {
  label: string;
  href: string;
  desc?: string;
}

interface NavItem {
  label: string;
  href: string;
  menuKind?: 'products' | 'services';
  children?: NavChild[];
}

const useSafePathname: () => string =
  typeof NextNavigation.usePathname === 'function'
    ? NextNavigation.usePathname
    : () => '';

const useSafeRouter: () => ReturnType<typeof NextNavigation.useRouter> | null =
  typeof NextNavigation.useRouter === 'function'
    ? NextNavigation.useRouter
    : () => null;

function mapProductsToNavChildren(items: Product[]): NavChild[] {
  return items
    .filter((p) => !p.status || p.status === 'published' || p.status === 'active')
    .slice(0, 8)
    .map((p) => ({
      label: p.name,
      href: `/products?product=${encodeURIComponent(p.slug || p.id)}`,
      desc: p.shortDescription || p.description?.slice(0, 72) || undefined,
    }));
}

function mapServicesToNavChildren(items: Service[]): NavChild[] {
  return items
    .filter((s) => !s.status || s.status === 'active' || s.status === 'published')
    .slice(0, 8)
    .map((s) => ({
      label: s.name,
      href: `/services?service=${encodeURIComponent(s.slug || s.id)}`,
      desc: s.description?.slice(0, 72) || undefined,
    }));
}

export function Navbar({
  overlay = false,
  persistent = false,
}: {
  overlay?: boolean;
  persistent?: boolean;
}) {
  const hasShell = useHasPersistentShell();
  const shouldSkipRender = hasShell && !persistent;

  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [productNavItems, setProductNavItems] = useState<NavChild[]>([]);
  const [serviceNavItems, setServiceNavItems] = useState<NavChild[]>([]);
  const lastScrollY = useRef(0);

  const pathname = useSafePathname();
  const router = useSafeRouter();

  useEffect(() => {
    if (shouldSkipRender) return;
    if (typeof window !== 'undefined') {
      try {
        const cachedProducts = sessionStorage.getItem('intam_nav_products_cache');
        if (cachedProducts) {
          const parsed = JSON.parse(cachedProducts) as NavChild[];
          if (Array.isArray(parsed)) {
            setProductNavItems(parsed);
          }
        }
        const cachedServices = sessionStorage.getItem('intam_nav_services_cache');
        if (cachedServices) {
          const parsed = JSON.parse(cachedServices) as NavChild[];
          if (Array.isArray(parsed)) {
            setServiceNavItems(parsed);
          }
        }
      } catch {
        // ignore cache parse errors
      }
    }

    if (productsService && typeof productsService.getAll === 'function') {
      Promise.resolve(productsService.getAll(1, 10))
        .then((res) => {
          const list = Array.isArray(res) ? res : res?.data ?? [];
          const mapped = mapProductsToNavChildren(list);
          setProductNavItems(mapped);
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('intam_nav_products_cache', JSON.stringify(mapped));
          }
        })
        .catch(() => {
          // Leave empty if API is unreachable
        });
    }

    if (servicesService && typeof servicesService.getAll === 'function') {
      Promise.resolve(servicesService.getAll(1, 10))
        .then((res) => {
          const list = Array.isArray(res) ? res : res?.data ?? [];
          const mapped = mapServicesToNavChildren(list);
          setServiceNavItems(mapped);
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('intam_nav_services_cache', JSON.stringify(mapped));
          }
        })
        .catch(() => {
          // Leave empty if API is unreachable
        });
    }
  }, [shouldSkipRender]);

  const navLinks: NavItem[] = useMemo(
    () => [
      { label: 'Home', href: '/' },
      {
        label: 'Products',
        href: '/products',
        menuKind: 'products',
        children: productNavItems.length > 0 ? productNavItems : undefined,
      },
      {
        label: 'Services',
        href: '/services',
        menuKind: 'services',
        children: serviceNavItems.length > 0 ? serviceNavItems : undefined,
      },
      { label: 'Projects', href: '/projects' },
      { label: 'Careers', href: '/careers' },
      { label: 'Blogs', href: '/blog' },
      { label: 'About', href: '/about' },
    ],
    [productNavItems, serviceNavItems],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastScrollY.current = window.scrollY;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY.current;

      if (currentY <= 36) {
        setHiddenOnScroll(false);
      } else if (delta > 6 && !menuOpen) {
        setHiddenOnScroll(true);
        setOpenDropdown(null);
      } else if (delta < -6) {
        setHiddenOnScroll(false);
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [menuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed && router) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => window.dispatchEvent(new Event('intam:url-sync')), 30);
      }
      setSearchQuery('');
      setMenuOpen(false);
    }
  };

  const isActive = (href: string) => {
    if (!pathname) return false;
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  if (shouldSkipRender) {
    return null;
  }

  return (
    <header
      className={`${
        overlay
          ? 'fixed inset-x-0 top-0 z-50 bg-transparent pt-2'
          : 'sticky top-0 z-50 bg-transparent pt-2 pb-1'
      } transition-all duration-300 ease-out ${
        hiddenOnScroll ? '-translate-y-[120%] opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="mx-auto w-full max-w-7xl px-6">
        <div className="flex w-full flex-col rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-2.5 shadow-shell backdrop-blur-xl md:px-5">
          <div className="flex w-full min-w-0 items-center justify-between gap-2 xl:gap-3">
            {/* ── Brand Logo & Tagline ────────────────────────────────────── */}
            <Link href="/" className="group flex shrink-0 items-center gap-2.5">
              <svg
                className="h-[40px] w-[40px] shrink-0 transition-transform duration-200 group-hover:scale-[1.03] md:h-[44px] md:w-[44px]"
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect width="48" height="48" rx="11" fill="#0f172a" />
                <path
                  d="M24 8L10 14v10c0 8.4 5.9 16.3 14 18 8.1-1.7 14-9.6 14-18V14L24 8z"
                  fill="#1d4ed8"
                />
                <path
                  d="M20 24l3 3 6-6"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="flex flex-col leading-[1.08]">
                <span className="text-[1.08rem] font-extrabold tracking-[2.2px] text-[#0F172A] md:text-[1.18rem]">
                  INTAM
                </span>
                <span className="text-[0.58rem] font-extrabold uppercase tracking-[1.2px] text-brand-600">
                  SOLUTIONS
                </span>
                <span className="mt-[2px] hidden text-[0.55rem] font-medium text-slate-500 sm:block nav:hidden xl:block">
                  Smart Security. Intelligent Automation.
                </span>
              </div>
            </Link>

            {/* ── Desktop Navigation Links ────────────────────────────────── */}
            <nav
              className="hidden min-w-0 flex-1 items-center justify-center nav:flex"
              aria-label="Main navigation"
            >
              <ul className="flex items-center gap-0.5 xl:gap-1">
                {navLinks.map((link) => {
                  const active = isActive(link.href);
                  return (
                    <li
                      key={link.href}
                      className="relative"
                      onMouseEnter={() => link.children && setOpenDropdown(link.label)}
                      onMouseLeave={() => setOpenDropdown(null)}
                    >
                      <Link
                        href={link.href}
                        aria-current={active ? 'page' : undefined}
                        className={`relative inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[0.79rem] font-bold tracking-[0.01em] transition-colors duration-150 whitespace-nowrap xl:px-3.5 ${
                          active
                            ? 'text-white'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-brand-600'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="navbar-active-indicator"
                            transition={{
                              type: 'spring',
                              stiffness: 380,
                              damping: 32,
                              mass: 0.8,
                            }}
                            className="absolute inset-0 z-0 rounded-lg bg-brand-600 shadow-sm"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1">
                          {link.label}
                          {link.children && (
                            <ChevronDown
                              size={13}
                              className={`ml-0.5 transition-transform duration-150 ${
                                openDropdown === link.label ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </Link>

                      <AnimatePresence>
                        {link.children && openDropdown === link.label && (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute left-0 top-full z-[200] pt-2"
                          >
                            <div className="w-[350px] rounded-xl border border-slate-200 bg-white p-2 shadow-lg-soft">
                              <div className="mb-1 flex items-center justify-between border-b border-slate-100 px-3 py-1.5">
                                <span className="text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-slate-500">
                                  {link.menuKind === 'products'
                                    ? 'Catalog Products'
                                    : 'Engineering Services'}
                                </span>
                                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[0.62rem] font-bold text-brand-700">
                                  {link.children.length}{' '}
                                  {link.menuKind === 'products' ? 'Systems' : 'Services'}
                                </span>
                              </div>

                              <ul className="max-h-[340px] space-y-0.5 overflow-y-auto">
                                {link.children.map((child) => (
                                  <li key={child.href + child.label}>
                                    <Link
                                      href={child.href}
                                      onClick={() => {
                                        setOpenDropdown(null);
                                        if (typeof window !== 'undefined') {
                                          window.setTimeout(
                                            () => window.dispatchEvent(new Event('intam:url-sync')),
                                            30,
                                          );
                                        }
                                      }}
                                      className="group/item flex items-start gap-2.5 rounded-lg px-3 py-2.5 transition-colors hover:bg-[#F8FAFC]"
                                    >
                                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-slate-200 bg-white text-brand-600 transition-colors group-hover/item:border-brand-200 group-hover/item:bg-brand-50">
                                        {link.menuKind === 'products' ? (
                                          <Box size={14} />
                                        ) : (
                                          <Wrench size={14} />
                                        )}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <span className="block truncate text-[0.81rem] font-bold text-[#0F172A] group-hover/item:text-brand-600">
                                          {child.label}
                                        </span>
                                        {child.desc && (
                                          <span className="mt-0.5 block line-clamp-1 text-[0.7rem] text-slate-500">
                                            {child.desc}
                                          </span>
                                        )}
                                      </div>
                                    </Link>
                                  </li>
                                ))}
                              </ul>

                              <div className="mt-1.5 border-t border-slate-100 pt-1.5">
                                <Link
                                  href={link.href}
                                  onClick={() => setOpenDropdown(null)}
                                  className="flex items-center justify-between rounded-lg bg-[#F8FAFC] px-3 py-2 text-[0.75rem] font-extrabold text-brand-600 transition hover:bg-brand-50 hover:text-brand-700"
                                >
                                  <span>
                                    {link.menuKind === 'products'
                                      ? 'Browse Full Product Catalog'
                                      : 'View All Engineering Services'}
                                  </span>
                                  <ArrowRight size={13} />
                                </Link>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* ── Right Actions (Search, Primary CTA, Mobile Toggle) ──────── */}
            <div className="flex shrink-0 items-center gap-2 xl:gap-2.5">
              {/* Desktop Product Search */}
              <div className="hidden shrink-0 sm:block">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex w-[156px] items-center overflow-hidden rounded-lg border border-slate-200 bg-[#F8FAFC] transition focus-within:border-brand-600 focus-within:bg-white focus-within:ring-[3px] focus-within:ring-brand-600/10 xl:w-[178px]"
                >
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products…"
                    aria-label="Search products"
                    className="min-w-0 flex-1 border-none bg-transparent pl-3 pr-1 py-1.5 text-[0.78rem] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
                  />
                  <button
                    type="submit"
                    aria-label="Search"
                    className="flex shrink-0 items-center justify-center pr-3 pl-2 py-1.5 text-slate-500 transition hover:text-brand-600"
                  >
                    <Search size={15} strokeWidth={2.1} />
                  </button>
                </form>
              </div>

              {/* Desktop Get in Touch CTA */}
              <Link
                href="/contact"
                className="hidden shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-[0.76rem] font-bold text-white shadow-sm transition hover:bg-brand-700 whitespace-nowrap nav:inline-flex xl:px-4"
              >
                Get in Touch <ArrowRight size={13} />
              </Link>

              {/* Mobile Hamburger Toggle */}
              <button
                type="button"
                aria-label="Toggle menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(!menuOpen)}
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[#0F172A] transition hover:bg-slate-50 hover:text-brand-600 nav:hidden"
              >
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

        {/* ── Mobile Menu Drawer ────────────────────────────────────────── */}
        {menuOpen && (
          <nav
            className="mt-3 border-t border-[#e5edf8] bg-white/95 pt-3 pb-3 nav:hidden"
            aria-label="Mobile navigation"
          >
            {/* Mobile Search */}
            <div className="pb-3 sm:hidden">
              <form
                onSubmit={handleSearchSubmit}
                className="flex w-full items-center overflow-hidden rounded-full border border-[#dfe8f5] bg-[#f7faff] focus-within:border-brand-600 focus-within:bg-white"
              >
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products…"
                  aria-label="Search products mobile"
                  className="min-w-0 flex-1 border-none bg-transparent px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0"
                />
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="shrink-0 px-3 py-2 text-gray-500 hover:text-brand-600"
                >
                  <Search size={17} strokeWidth={2} />
                </button>
              </form>
            </div>

            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[0.88rem] font-bold transition-colors ${
                        active
                          ? 'bg-brand-600 text-white'
                          : 'text-navy-ink hover:bg-brand-50 hover:text-brand-600'
                      }`}
                    >
                      <span>{link.label}</span>
                      <ArrowRight size={14} className={active ? 'text-white' : 'text-slate-400'} />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-3 pt-2 border-t border-[#eef2f8]">
              <Link
                href="/contact"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm-soft transition hover:bg-brand-700"
              >
                Get in Touch <ArrowRight size={15} />
              </Link>
            </div>
          </nav>
        )}
        </div>
      </div>
    </header>
  );
}
