# Akwedukt GA4 — implementation and handover

Updated: 2026-12-05. Status: PRODUCTION LIVE at c5459ac66b2ed9832f7ba238e880a9724a0ef503. Vercel Production Ready and production Realtime confirmed by the user. Android analytics remains phase two.

## Configuration

| Target                   | GA4 ID       |
| ------------------------ | ------------ |
| Production website       | G-1D58316L6W |
| Preview / localhost TEST | G-S8EE9Y25J3 |

Set NEXT_PUBLIC_GA_MEASUREMENT_ID in Vercel Preview to the TEST ID. TEST enables debug_mode for DebugView; production disables it. Production is now set to G-1D58316L6W; Preview stays TEST. Do not copy TEST into production. Rebuild after changing public build-time variables. Browser hostname guards prevent TEST on the public domain and production measurement on preview domains. Only akwedukt.org.pl, www.akwedukt.org.pl, \*.vercel.app, localhost and 127.0.0.1 are recognized. A custom preview hostname needs an explicit reviewed addition.

Existing Vercel Analytics stays enabled independently. This change does not add advertising measurement or change Firebase push delivery.

Firebase project: akwedukt-bf41c. Production Android package: pl.org.akwedukt. Android stream: 16471763800. Production web stream: 16472115188. TEST web stream: 16478003973. Existing production GA4 property is named akwedukt-bf41c; TEST is a separate property. Do not reconnect production Firebase to TEST.

## Consent

Basic Consent Mode v2. No Google script, config or event is queued before analytics acceptance. Defaults deny analytics_storage, ad_storage, ad_user_data and ad_personalization; only analytics_storage is granted after acceptance. Google Signals and advertising personalization remain off. A new consent cookie klaro-ga4-v1 deliberately asks existing visitors again; the old generic Klaro decision does not enable new Google measurement.

The installed Klaro 0.7.21 bundle is loaded from this website rather than an unpinned external CDN. One initialization promise prevents duplicate imports/setup. Its service callback controls GA4. A footer Ustawienia cookies button reopens settings. On withdrawal, the GA disable flag is set immediately, denied consent is queued, matching first-party GA cookies are expired and the page reloads to unload automatic tracking listeners. Klaro persists the decision before applying callbacks. On reload, refusal prevents Google from loading. Actual preview withdrawal was tested: after saving refusal/reloading/navigating, no further collect requests appeared. DOM mocks alone would not have proved this.

Other existing embedded services remain as previously implemented. The presence of a consent toggle alone does not establish that every existing YouTube/Vimeo/Facebook embed is blocked. A wider embed audit and legal review remain follow-up items; the completed GA4 checks do not constitute a whole-site compliance certificate.

## Measurement

GA config uses send_page_view:false; the client sends the first pageview only on acceptance and subsequent pageviews on Next pathname changes. GA enhanced measurement browser-history pageviews MUST remain disabled. Search and form interactions MUST remain disabled. Scroll, outgoing clicks, supported video events and document clicks can stay enabled. GA automatic video measurement does not imply support for Facebook reels.

Our manual pageviews and page defaults omit query strings/fragments; pathname is used as page_title so a search-sensitive document title is not sent. Do not put personal information into public URL paths. Automatic outgoing/download events may include destination URLs: keep auditing actual payloads for query values/personal data. The sampled PDF request contained its public CDN URL; a comprehensive URL audit is not recorded.

interface_language comes from the route. Article content_language comes from the existing Sanity locale, restricted to pl/en/uk. SG has no content language field, so its content_language is unknown rather than assuming /pl means Polish; add editor language metadata later if needed. No free-text SG search is reported. content_group identifies survival_guide versus website. GA built-in language describes the browser/device and is distinct from content language. Register content_language and interface_language as event-scoped custom dimensions if needed for reports.

Android WebViews (wv user-agent marker) are excluded from this web integration to avoid counting embedded SG as ordinary browser traffic. Native Android analytics/consent/push-open measurement is not part of this patch. Test Samsung WebView identification before phase-two release.

Downloads measure clicks, not verified completed downloads. Engagement time measures active engagement, not total time a tab exists. Consent refusals, blockers and browser settings mean totals are not a census of all visitors. No historical Google data is created retroactively.

## Preview acceptance checklist

This is a regression checklist, not a claim that every case below passed. Production is already live. For future changes use a new private session, DevTools Network, and TEST. Pause blockers only on the test site when needed; do not bypass visitors’ tracking protection.

1. Before consent: no googletagmanager.com/gtag, Google Analytics collect request or \_ga cookies. Existing Vercel remains independent.
2. Reject: navigate through several pages, reload: still no Google requests/cookies.
3. Accept analytics only: loader requests TEST ID, ad consent remains denied. One page_view on current page, one on every actual Next route change, including back/forward. Query-only SG filtering must not produce pageviews or search terms.
4. Visit an article, SG list and SG detail. Verify paths/content_group and language metadata. Check all event payloads for names, email, query strings, tokens and form/search text.
5. Click one PDF and one external link, scroll to the bottom. Inspect file_download/click/scroll without duplication. Don't claim unsupported embedded videos are tracked.
6. Reload accepted session: exactly one initial pageview. Cookie settings reopens after both reject and accept.
7. Withdraw analytics and save: page reloads; GA cookies removed, no further collect requests after withdrawal/reload. Repeat navigation and close/reopen browser. Verify no queued pageviews leak during a slow loader/withdrawal race.
8. Check consent banner/button at mobile width, keyboard navigation, Polish and supported translations. Test TEST ID on a production hostname and production ID on preview: both blocked.
9. Confirm DebugView/Realtime in TEST; ordinary reports can take 24–48 hours. Verify official Google Analytics Android app shows the correct property.
10. Only after privacy policy text, consent and payload checks pass: merge reviewed code, set production variable to production ID, rebuild, and repeat consent/network smoke tests. Keep TEST ID only in Preview.

## Confirmed console and Sanity state — 2026-12-05

User confirmed production event and user retention at 14 months, reset on new activity OFF. TEST uses 2 months for both and reset OFF. Google Signals was shown disabled in production. Advertising personalization was disabled in all 307 regions in both properties by the user.

User confirmed policy changes published in Sanity privacyPolicy: corrected recipients/providers and added Statystyki odwiedzin i pliki cookies. Website hosting: Vercel. Email: Netwave. Content/images/documents: Sanity. Correct KRS: 0000535860; the user also reported the footer correction complete. No new code commit is required for these CMS changes.

The published analytics description covers consent and withdrawal, 14-month detailed GA retention without reset, up to 12-month GA/decision cookies, file clicks versus completed downloads, and Vercel Analytics operating independently of GA consent. PRIVACY-DRAFT-PL.md is retained only as an archived planning draft, not the current published policy. Verify the actual Sanity document before future edits.

Provider-specific agreements, transfer safeguards and a complete embedded-media/URL audit have not been independently documented as checked. Do not label the whole site legally certified based on GA4 tests.

Secrets: Biztonságosan mentve a felhasználó által. Measurement IDs above are public configuration, not service-account credentials.

## Validation

40 Vitest tests passed (32 existing + 8 new analytics cases); typecheck and lint passed (two pre-existing img warnings). Final full workspace CI and Next production build passed, including the metadata annotation. Actual pinned Klaro UI exercised in a DOM harness: reject/accept, one loader/pageview, saved decisions, cookie removal and disable flag passed. The harness cannot execute navigation reload or actual Google requests. Real preview checks confirmed collect 204 with TEST ID, Realtime, saved consent/refusal, withdrawal stopping requests, a sampled single page_view, PDF file_download plus outbound click, and SG content_group=survival_guide. Google Analytics Android app showed TEST reports. Production Ready and production Realtime were confirmed on 2026-12-05. Full cookie-storage, race/back-forward, all-language and media audits are not claimed complete.
