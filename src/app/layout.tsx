import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AmbientStage } from "@/components/fx/AmbientStage";
import { StorageBanner } from "@/components/StorageBanner";

export const metadata: Metadata = {
  title: {
    default: "Secret Santa — A little mystery. A lot of Christmas magic.",
    template: "%s · Secret Santa",
  },
  description:
    "Create a private Secret Santa group, invite friends with one link, draw names at random and reveal your gift recipient in a golden envelope. Wishlists and a live countdown included.",
  applicationName: "Secret Santa",
  keywords: ["secret santa", "christmas", "gift exchange", "wishlist", "name draw"],
};

export const viewport: Viewport = {
  themeColor: "#030a07",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=Jost:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          rel="icon"
          href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2305130c'/%3E%3Cpath d='M16 5l3.2 6.6 7.3 1-5.3 5.1 1.3 7.3L16 21.6 9.5 25l1.3-7.3L5.5 12.6l7.3-1z' fill='%23d8b878'/%3E%3C/svg%3E"
        />
      </head>
      <body className="stage-bg min-h-dvh antialiased">
        <AmbientStage />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-full focus:bg-gold-400 focus:px-4 focus:py-2 focus:text-night-950"
        >
          Skip to content
        </a>
        <StorageBanner />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
