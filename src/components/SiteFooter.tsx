import Link from "next/link";
import { Gift } from "lucide-react";
import { LightStrand } from "./LightStrand";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-8 border-t border-gold-400/15 bg-[linear-gradient(180deg,rgba(3,10,7,0.2),rgba(3,10,7,0.86))]">
      <LightStrand count={18} className="px-6 pt-5 opacity-70" />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-2.5" aria-label="Secret Santa home">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold-400/45 bg-[radial-gradient(circle_at_32%_28%,#17603f,#050f0a)]">
              <Gift className="h-4 w-4 text-gold-300" aria-hidden />
            </span>
            <span className="display text-xl text-ivory-50">
              Secret <span className="gold-text">Santa</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ivory-300/70">
            A small, beautiful machine for one very old tradition: draw a name, keep it secret, show up with something
            wonderful.
          </p>
        </div>

        <div>
          <p className="eyebrow mb-4">Begin</p>
          <ul className="space-y-2.5 text-sm text-ivory-300/80">
            <li>
              <Link href="/create" className="transition hover:text-gold-200">
                Create a group
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="transition hover:text-gold-200">
                How it works
              </Link>
            </li>
            <li>
              <Link href="/join" className="transition hover:text-gold-200">
                Join with an invite code
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-4">The small print</p>
          <ul className="space-y-2.5 text-sm leading-relaxed text-ivory-500">
            <li>No accounts, passwords or emails — your private link is your key.</li>
            <li>The organiser never sees the pairs. Only you see your name.</li>
            <li>Gifts are exchanged in person, offline, on the night.</li>
          </ul>
        </div>
      </div>

      <div className="hairline mx-auto max-w-6xl opacity-60" />
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-[0.68rem] uppercase tracking-[0.24em] text-ivory-500 sm:flex-row sm:px-6">
        <p>© {year} Secret Santa</p>
        <p className="text-gold-200/60">A little mystery. A lot of Christmas magic.</p>
      </div>
    </footer>
  );
}
