'use client';
import React, { useContext, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { LayoutRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'framer-motion';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { ShellPresenceProvider } from './ShellContext';

const HIDE_CHROME_ROUTES = new Set(['/login', '/register']);

/**
 * Freezes Next.js App Router's LayoutRouterContext for exiting pages inside
 * AnimatePresence so the outgoing route renders its own content during exit
 * instead of flashing the incoming route.
 */
function FrozenRouter({
  routeKey,
  children,
}: {
  routeKey: string;
  children: React.ReactNode;
}) {
  const context = useContext(LayoutRouterContext);
  const livePathname = usePathname() ?? '/';
  const frozenRef = useRef(context);

  if (livePathname === routeKey && context) {
    frozenRef.current = context;
  }

  const value = livePathname === routeKey ? context : frozenRef.current;

  return (
    <LayoutRouterContext.Provider value={value}>
      {children}
    </LayoutRouterContext.Provider>
  );
}

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  enter: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.34,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: 0.18,
      ease: [0.4, 0, 1, 1] as const,
    },
  },
};

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '/';

  // Leave the Admin Panel completely untouched
  if (pathname.startsWith('/admin')) {
    return <>{children}</>;
  }

  const showChrome = !HIDE_CHROME_ROUTES.has(pathname);

  return (
    <MotionConfig reducedMotion="user">
      <ShellPresenceProvider value={showChrome}>
        <div className="flex min-h-screen flex-col bg-surface-canvas text-navy-ink">
          {showChrome && (
            <LayoutGroup id="public-navbar">
              <Navbar persistent />
            </LayoutGroup>
          )}

          <div className="flex-1 min-h-[75vh]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={pathname}
                variants={pageVariants}
                initial="initial"
                animate="enter"
                exit="exit"
                className="w-full"
              >
                <FrozenRouter routeKey={pathname}>{children}</FrozenRouter>
              </motion.div>
            </AnimatePresence>
          </div>

          {showChrome && <Footer persistent />}
        </div>
      </ShellPresenceProvider>
    </MotionConfig>
  );
}
