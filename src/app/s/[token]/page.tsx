import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { InvalidLink } from "@/components/InvalidLink";
import { ParticipantDashboard } from "@/components/participant/ParticipantDashboard";
import { ApiError } from "@/server/http";
import { getParticipantView } from "@/server/services/participant-service";

export const metadata: Metadata = {
  title: "Your Secret Santa",
  description: "Your private Secret Santa reveal and wishlist.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ParticipantPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  try {
    const view = await getParticipantView(token);
    return (
      <AppShell wide>
        <ParticipantDashboard token={token} initial={view} />
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell>
        <InvalidLink
          title="This private link isn't valid"
          message={
            error instanceof ApiError
              ? error.message
              : "We couldn't open that page. Check the link and try again."
          }
        />
      </AppShell>
    );
  }
}
