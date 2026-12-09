import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { CreateGroupForm } from "@/components/create/CreateGroupForm";

export const metadata: Metadata = {
  title: "Create a group",
  description: "Create a private Secret Santa group and get an invite link to share in seconds.",
};

export default function CreatePage() {
  return (
    <AppShell>
      <CreateGroupForm />
    </AppShell>
  );
}
