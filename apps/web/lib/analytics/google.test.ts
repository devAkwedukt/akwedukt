import { describe, expect, it, vi } from "vitest";
import {
  allowedMeasurementId,
  cleanUrl,
  createGoogleAnalytics,
  PRODUCTION_GA_ID,
  TEST_GA_ID,
} from "./google";

function fixture(hostname = "akwedukt-test.vercel.app", id = TEST_GA_ID) {
  const appended: unknown[] = [];
  const removed = vi.fn();
  const reload = vi.fn();
  const cookies: string[] = [];
  const browser = {
    location: {
      hostname,
      href: `https://${hostname}/pl?email=private#secret`,
      pathname: "/pl",
      reload,
    },
    dataLayer: [] as IArguments[],
  };
  const doc = {
    referrer: "https://example.com/start?token=private",
    head: { appendChild: (node: unknown) => appended.push(node) },
    createElement: () => ({}),
    getElementById: () => ({ remove: removed }),
    get cookie() {
      return "_ga=123; _ga_TEST=abc; klaro-ga4-v1=saved";
    },
    set cookie(value: string) {
      cookies.push(value);
    },
  };
  const analytics = createGoogleAnalytics(
    browser as unknown as Window,
    doc as unknown as Document,
    id
  );
  return {
    analytics,
    browser,
    appended,
    cookies,
    reload,
    removed,
    commands: () => browser.dataLayer.map((args) => Array.from(args)),
  };
}

describe("GA4 basic consent", () => {
  it("does not load or queue Google before consent, including explicit refusal", () => {
    const f = fixture();
    f.analytics.pageView();
    f.analytics.setConsent(false);
    expect(f.appended).toHaveLength(0);
    expect(f.commands()).toEqual([]);
  });
  it("fails closed with absent or mismatched environment identifiers", () => {
    expect(allowedMeasurementId(undefined, "localhost")).toBeNull();
    expect(allowedMeasurementId(PRODUCTION_GA_ID, "preview.vercel.app")).toBeNull();
    expect(allowedMeasurementId(TEST_GA_ID, "akwedukt.org.pl")).toBeNull();
    expect(allowedMeasurementId(TEST_GA_ID, "evilvercel.app")).toBeNull();
    expect(allowedMeasurementId(PRODUCTION_GA_ID, "akwedukt.org.pl")).toBe(PRODUCTION_GA_ID);
  });
  it("sets defaults before config and grants only analytics", () => {
    const f = fixture();
    f.analytics.setConsent(true);
    const c = f.commands();
    expect(c[0]).toEqual([
      "consent",
      "default",
      {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      },
    ]);
    expect(c[1]).toEqual([
      "consent",
      "update",
      {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      },
    ]);
    expect(c.find((cmd) => cmd[0] === "config")?.[2]).toMatchObject({
      send_page_view: false,
      debug_mode: true,
    });
    expect(f.appended).toHaveLength(1);
    expect(JSON.stringify(c)).not.toContain("private");
    expect(JSON.stringify(c)).not.toContain("secret");
  });
  it("reports once on consent and once per route, but not query or StrictMode repeats", () => {
    const f = fixture();
    f.analytics.setConsent(true);
    f.analytics.setConsent(true);
    f.analytics.pageView();
    f.browser.location.href = "https://akwedukt-test.vercel.app/pl?search=secret";
    f.analytics.pageView();
    f.browser.location.href = "https://akwedukt-test.vercel.app/pl/survival-guide";
    f.browser.location.pathname = "/pl/survival-guide";
    f.analytics.pageView();
    f.analytics.pageView();
    const events = f.commands().filter((c) => c[0] === "event");
    expect(events).toHaveLength(2);
    expect(events[1][2]).toMatchObject({
      content_group: "survival_guide",
      page_referrer: "https://akwedukt-test.vercel.app/pl",
    });
    expect(f.appended).toHaveLength(1);
  });
  it("disables immediately, removes GA cookies, unloads listeners on withdrawal and stops route events", () => {
    const f = fixture();
    f.analytics.setConsent(true);
    f.analytics.setConsent(false);
    expect((f.browser as unknown as Record<string, unknown>)[`ga-disable-${TEST_GA_ID}`]).toBe(
      true
    );
    expect(f.reload).toHaveBeenCalledOnce();
    expect(f.removed).toHaveBeenCalledOnce();
    expect(f.cookies.some((c) => c.startsWith("_ga=;"))).toBe(true);
    expect(f.cookies.some((c) => c.startsWith("_ga_TEST=;"))).toBe(true);
    expect(f.cookies.some((c) => c.startsWith("klaro"))).toBe(false);
    const before = f.commands().length;
    f.browser.location.href += "/article";
    f.analytics.pageView();
    expect(f.commands()).toHaveLength(before);
  });
  it("uses article content language independently of the route language", () => {
    const f = fixture();
    const doc = {
      referrer: "",
      querySelector: () => ({ getAttribute: () => "uk" }),
      createElement: () => ({}),
      head: { appendChild: vi.fn() },
    };
    const a = createGoogleAnalytics(
      f.browser as unknown as Window,
      doc as unknown as Document,
      TEST_GA_ID
    );
    a.setConsent(true);
    expect(f.commands().find((c) => c[0] === "event")?.[2]).toMatchObject({
      content_language: "uk",
      interface_language: "pl",
    });
  });
  it("does not start web analytics in Android WebViews", () => {
    const f = fixture();
    const browser = {
      ...f.browser,
      navigator: { userAgent: "Mozilla/5.0 (Linux; Android 17; wv)" },
    };
    const doc = { referrer: "", head: { appendChild: vi.fn() } };
    const a = createGoogleAnalytics(
      browser as unknown as Window,
      doc as unknown as Document,
      TEST_GA_ID
    );
    a.setConsent(true);
    a.pageView();
    expect(doc.head.appendChild).not.toHaveBeenCalled();
    expect(browser.dataLayer).toEqual([]);
  });
  it("sanitizes URLs", () => {
    expect(cleanUrl("https://example.com/page?q=secret#token")).toBe("https://example.com/page");
    expect(cleanUrl("invalid")).toBe("");
  });
});
