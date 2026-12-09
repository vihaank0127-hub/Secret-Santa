import Link from "next/link";
import type { ReactNode } from "react";
import { Gift } from "lucide-react";
import { LightStrand } from "./LightStrand";

/** Shared chrome for every inner page (create, join, dashboards). */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <main id="main" className="relative flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-gold-400/12 bg-night-950/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5" aria-label="Secret Santa home">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold-400/45 bg-[radial-gradient(circle_at_32%_28%,#17603f,#050f0a)] transition-shadow duration-500 group-hover:shadow-[0_0_20px_-4px_rgba(216,184,120,0.8)]">
              <Gift className="h-3.5 w-3.5 text-gold-300" aria-hidden />
            </span>
            <span className="display text-lg text-ivory-50">
              Secret <span className="gold-text">Santa</span>
            </span>
          </Link>
          <Link href="/#how-it-works" className="btn btn-quiet px-4! py-2! text-[0.62rem]">
            How it works
          </Link>
        </div>
      </header>

      <div className={`mx-auto w-full flex-1 px-4 py-10 sm:px-6 sm:py-14 ${wide ? "max-w-6xl" : "max-w-3xl"}`}>
        {children}
      </div>

      <footer className="relative border-t border-gold-400/12 bg-night-950/50">
        <LightStrand count={16} className="px-6 pt-4 opacity-60" />
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 px-4 py-5 text-[0.62rem] uppercase tracking-[0.26em] text-ivory-500 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Secret Santa</p>
          <p className="text-gold-200/55">Gifts are exchanged in person</p>
        </div>
      </footer>
    </main>
  );
}
