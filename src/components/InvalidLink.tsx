import Link from "next/link";
import { KeyRound } from "lucide-react";

/** Shown when an organiser or participant link can't be resolved. */
export function InvalidLink({ title, message }: { title: string; message: string }) {
  return (
    <div className="panel panel-deep p-6 text-center sm:p-12">
      <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold-400/35 bg-pine-700/40">
        <KeyRound className="h-7 w-7 text-gold-300" aria-hidden />
      </span>
      <h1 className="display text-[1.9rem] leading-tight text-ivory-50 sm:text-4xl">{title}</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ivory-300/78">{message}</p>
      <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-ivory-500">
        Private links live with the group. If the server restarted while storage is still in-memory, the organiser will
        need to create the group again and re-send the invite.
      </p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/" className="btn btn-gold px-6 py-3.5">
          Back home
        </Link>
        <Link href="/create" className="btn btn-outline px-6 py-3.5">
          Create a new group
        </Link>
      </div>
    </div>
  );
}
