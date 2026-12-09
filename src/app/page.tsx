"use client";

import { useState } from "react";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { JoinDialog } from "@/components/landing/JoinDialog";
import { SiteNav } from "@/components/landing/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { SavedPasses } from "@/components/SavedPasses";

export default function HomePage() {
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <main id="main">
      <SiteNav onJoin={() => setJoinOpen(true)} />
      <Hero onJoin={() => setJoinOpen(true)} />
      <SavedPasses />
      <HowItWorks />
      <SiteFooter />
      <JoinDialog open={joinOpen} onClose={() => setJoinOpen(false)} />
    </main>
  );
}
