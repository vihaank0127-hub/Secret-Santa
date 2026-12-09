import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { JoinByCode } from "@/components/join/JoinByCode";

export const metadata: Metadata = {
  title: "Join a group",
  description: "Enter your Secret Santa invite code to join a group.",
};

export default function JoinIndexPage() {
  return (
    <AppShell>
      <JoinByCode />
    </AppShell>
  );
}
