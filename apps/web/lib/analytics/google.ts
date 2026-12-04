export const PRODUCTION_GA_ID = "G-1D58316L6W";
export const TEST_GA_ID = "G-S8EE9Y25J3";

const denied = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

export function allowedMeasurementId(id: string | undefined, hostname: string) {
  const production = ["akwedukt.org.pl", "www.akwedukt.org.pl"].includes(hostname);
  const preview = hostname.endsWith(".vercel.app") || ["localhost", "127.0.0.1"].includes(hostname);
  if (production && id === PRODUCTION_GA_ID) return id;
  if (preview && id === TEST_GA_ID) return id;
  return null;
}

// Never report query strings (searches, tokens, form values) or URL fragments.
export function cleanUrl(value: string) {
  try {
    const url = new URL(value);
    return url.origin + url.pathname;
  } catch {
    return "";
  }
}

type AnalyticsWindow = Window & {
  dataLayer?: IArguments[];
  gtag?: (...args: unknown[]) => void;
  [key: `ga-disable-${string}`]: boolean;
};

export function createGoogleAnalytics(win: Window, doc: Document, id: string | undefined) {
  // Native Android analytics will have its own stream in phase two.
  const embeddedApp = /\bwv\b/.test(win.navigator?.userAgent || "");
  const measurementId = embeddedApp ? null : allowedMeasurementId(id, win.location.hostname);
  const browser = win as AnalyticsWindow;
  let consent = false;
  let initialized = false;
  let lastPage = "";
  let previousPage = cleanUrl(doc.referrer);

  function pageView() {
    if (!consent || !initialized || !measurementId) return;
    const page = cleanUrl(win.location.href);
    if (page === lastPage) return;
    browser.gtag?.("set", {
      page_location: page,
      page_referrer: previousPage,
      page_title: win.location.pathname,
    });
    const declaredLanguage = doc
      .querySelector?.("[data-content-language]")
      ?.getAttribute("data-content-language");
    const contentLanguage = ["pl", "en", "uk"].includes(declaredLanguage || "")
      ? declaredLanguage
      : win.location.pathname.includes("/survival-guide")
        ? "unknown"
        : win.location.pathname.split("/")[1] || "pl";
    browser.gtag?.("event", "page_view", {
      send_to: measurementId,
      page_location: page,
      page_referrer: previousPage,
      // Avoid recording document titles, which may contain a search term.
      page_title: win.location.pathname,
      content_language: contentLanguage,
      interface_language: win.location.pathname.split("/")[1] || "pl",
      content_group: win.location.pathname.includes("/survival-guide")
        ? "survival_guide"
        : "website",
    });
    previousPage = page;
    lastPage = page;
  }

  function clearCookies() {
    const parts = win.location.hostname.split(".");
    const domains = ["", ...parts.map((_, i) => parts.slice(i).join("."))];
    const paths = [
      "/",
      ...win.location.pathname.split("/").map((_, i, all) => all.slice(0, i + 1).join("/") || "/"),
    ];
    for (const cookie of doc.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();
      if (!/^(_ga(?:_|$)|_gid$|_gat(?:_|$))/.test(name)) continue;
      for (const domain of domains)
        for (const path of paths) {
          doc.cookie = `${name}=; Max-Age=0; Path=${path};${domain ? ` Domain=${domain};` : ""} SameSite=Lax`;
        }
    }
  }

  function setConsent(granted: boolean) {
    if (!measurementId || granted === consent) return;
    consent = granted;
    if (!granted) {
      // Disable collection before the consent update; reload unloads automatic
      // listeners too, keeping basic mode free of subsequent denied-state pings.
      browser[`ga-disable-${measurementId}`] = true;
      browser.gtag?.("consent", "update", denied);
      clearCookies();
      doc.getElementById("akwedukt-ga4")?.remove();
      if (initialized) win.location.reload();
      return;
    }
    browser[`ga-disable-${measurementId}`] = false;
    if (!initialized) {
      browser.dataLayer = browser.dataLayer || [];
      browser.gtag = function () {
        browser.dataLayer!.push(arguments);
      };
      browser.gtag("consent", "default", denied);
      browser.gtag("consent", "update", { ...denied, analytics_storage: "granted" });
      browser.gtag("js", new Date());
      browser.gtag("config", measurementId, {
        send_page_view: false,
        debug_mode: measurementId === TEST_GA_ID,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: cleanUrl(win.location.href),
        page_referrer: previousPage,
        page_title: win.location.pathname,
        cookie_expires: 60 * 60 * 24 * 365,
      });
      initialized = true;
      const script = doc.createElement("script");
      script.id = "akwedukt-ga4";
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      doc.head.appendChild(script);
    }
    pageView();
  }

  return { setConsent, pageView };
}

let analytics: ReturnType<typeof createGoogleAnalytics> | undefined;
export function googleAnalytics() {
  if (typeof window === "undefined") return undefined;
  analytics ??= createGoogleAnalytics(window, document, process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
  return analytics;
}
