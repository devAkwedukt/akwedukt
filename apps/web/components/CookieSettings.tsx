"use client";

import { useState } from "react";
import { showCookieSettings } from "@/lib/analytics/consent";

export default function CookieSettings() {
  const [failed, setFailed] = useState(false);
  return (
    <span>
      <button
        type="button"
        className="text-deep-navy-blue-200 font-semibold py-2 md:p-2 cursor-pointer underline focus-visible:outline-2"
        onClick={() => {
          setFailed(false);
          void showCookieSettings().catch(() => setFailed(true));
        }}
      >
        Ustawienia cookies
      </button>
      {failed && <span role="alert">Odśwież stronę, aby otworzyć ustawienia cookies.</span>}
    </span>
  );
}
