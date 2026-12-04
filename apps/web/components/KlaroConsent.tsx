"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { googleAnalytics } from "@/lib/analytics/google";
import { loadConsent } from "@/lib/analytics/consent";
import "klaro/dist/klaro.css";

export default function KlaroConsent() {
  const pathname = usePathname();
  useEffect(() => {
    // Installed, lockfile-pinned CMP bundle; no external CDN request.
    void loadConsent().catch(() => {
      // Fail closed: Google is never loaded when the consent UI cannot start.
      console.error("Cookie settings could not be loaded.");
    });
  }, []);
  useEffect(() => {
    googleAnalytics()?.pageView();
  }, [pathname]);
  return null;
}
