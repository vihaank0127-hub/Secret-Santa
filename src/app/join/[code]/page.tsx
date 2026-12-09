import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { JoinForm } from "@/components/join/JoinForm";
import { ApiError } from "@/server/http";
import { getPublicGroup } from "@/server/services/group-service";

export const metadata: Metadata = {
  title: "Join the group",
  description: "Enter your name to join this Secret Santa group.",
};

export const dynamic = "force-dynamic";

export default async function JoinGroupPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  try {
    const group = await getPublicGroup(code);
    return (
      <AppShell>
        <JoinForm group={group} code={group.code} />
      </AppShell>
    );
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "We couldn't open that invitation. Please try the link again.";

    return (
      <AppShell>
        <div className="panel panel-deep p-8 text-center sm:p-12">
          <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold-400/35 bg-pine-700/40">
            <Compass className="h-7 w-7 text-gold-300" aria-hidden />
          </span>
          <h1 className="display text-4xl text-ivory-50">No group by that code</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ivory-300/78">{message}</p>
          <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-ivory-500">
            Invitations only exist while their group lives in this server's memory — if the app restarted, ask the
            organiser to create the group again.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/join" className="btn btn-gold px-6 py-3.5">
              Try another code
            </Link>
            <Link href="/create" className="btn btn-outline px-6 py-3.5">
              Create a group instead
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }
}
