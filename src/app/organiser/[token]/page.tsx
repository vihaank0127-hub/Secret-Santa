import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { InvalidLink } from "@/components/InvalidLink";
import { OrganiserDashboard } from "@/components/organiser/OrganiserDashboard";
import { ApiError } from "@/server/http";
import { getOrganiserView } from "@/server/services/group-service";

export const metadata: Metadata = {
  title: "Organiser dashboard",
  description: "Your private Secret Santa organiser dashboard.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OrganiserPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  try {
    const view = await getOrganiserView(token);
    return (
      <AppShell wide>
        <OrganiserDashboard token={token} initial={view} />
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell>
        <InvalidLink
          title="This organiser link isn't valid"
          message={
            error instanceof ApiError
              ? error.message
              : "We couldn't open that organiser dashboard. Check the link and try again."
          }
        />
      </AppShell>
    );
  }
}
