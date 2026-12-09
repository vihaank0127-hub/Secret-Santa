import Link from "next/link";
import { Snowflake } from "lucide-react";

export default function NotFound() {
  return (
    <main id="main" className="relative flex min-h-dvh items-center justify-center px-4 py-20">
      <div className="panel panel-deep max-w-lg p-6 text-center sm:p-12">
        <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold-400/35 bg-pine-700/40">
          <Snowflake className="h-7 w-7 text-gold-300" aria-hidden />
        </span>
        <p className="eyebrow mb-3">404</p>
        <h1 className="display text-[1.9rem] leading-tight text-ivory-50 sm:text-5xl">This page drifted off in the snow</h1>
        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-ivory-300/78">
          Whatever you were looking for isn't here. If you followed a private link, check that it was copied in full.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn btn-gold px-6 py-3.5">
            Back home
          </Link>
          <Link href="/create" className="btn btn-outline px-6 py-3.5">
            Create a group
          </Link>
        </div>
      </div>
    </main>
  );
}
