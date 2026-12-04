# Akwedukt GA4 — implementation and handover

Updated: 2026-12-04. Status: implemented locally; preview deployment and real Google network verification PENDING. Production unchanged. Android analytics is phase two.

## Configuration

| Target                   | GA4 ID       |
| ------------------------ | ------------ |
| Production website       | G-1D58316L6W |
| Preview / localhost TEST | G-S8EE9Y25J3 |

Set NEXT_PUBLIC_GA_MEASUREMENT_ID in Vercel Preview to the TEST ID. TEST enables debug_mode for DebugView; production disables it. Production must remain unset until approval and all checks below pass. Rebuild after changing public build-time variables. Browser hostname guards prevent TEST on the public domain and production measurement on preview domains. Only akwedukt.org.pl, www.akwedukt.org.pl, \*.vercel.app, localhost and 127.0.0.1 are recognized. A custom preview hostname needs an explicit reviewed addition.

Existing Vercel Analytics stays enabled independently. This change does not add advertising measurement or change Firebase push delivery.

Firebase project: akwedukt-bf41c. Production Android package: pl.org.akwedukt. Android stream: 16471763800. Production web stream: 16472115188. TEST web stream: 16478003973. Existing production GA4 property is named akwedukt-bf41c; TEST is a separate property. Do not reconnect production Firebase to TEST.

## Consent

Basic Consent Mode v2. No Google script, config or event is queued before analytics acceptance. Defaults deny analytics_storage, ad_storage, ad_user_data and ad_personalization; only analytics_storage is granted after acceptance. Google Signals and advertising personalization remain off. A new consent cookie klaro-ga4-v1 deliberately asks existing visitors again; the old generic Klaro decision does not enable new Google measurement.

The installed Klaro 0.7.21 bundle is loaded from this website rather than an unpinned external CDN. One initialization promise prevents duplicate imports/setup. Its service callback controls GA4. A footer Ustawienia cookies button reopens settings. On withdrawal, the GA disable flag is set immediately, denied consent is queued, matching first-party GA cookies are expired and the page reloads to unload automatic tracking listeners. Klaro persists the decision before applying callbacks. On reload, refusal prevents Google from loading. Test withdrawal with actual Google loaded in preview; DOM mocks cannot prove network behavior.

Other existing embedded services remain as previously implemented. The presence of a consent toggle alone does not establish that every existing YouTube/Vimeo/Facebook embed is blocked. A wider embed audit and legal review are separate production gates where applicable.

## Measurement

GA config uses send_page_view:false; the client sends the first pageview only on acceptance and subsequent pageviews on Next pathname changes. GA enhanced measurement browser-history pageviews MUST remain disabled. Search and form interactions MUST remain disabled. Scroll, outgoing clicks, supported video events and document clicks can stay enabled. GA automatic video measurement does not imply support for Facebook reels.

Our manual pageviews and page defaults omit query strings/fragments; pathname is used as page_title so a search-sensitive document title is not sent. Do not put personal information into public URL paths. Automatic outgoing/download events may include destination URLs: audit actual payloads for query values/personal data in preview before enabling production.

interface_language comes from the route. Article content_language comes from the existing Sanity locale, restricted to pl/en/uk. SG has no content language field, so its content_language is unknown rather than assuming /pl means Polish; add editor language metadata later if needed. No free-text SG search is reported. content_group identifies survival_guide versus website. GA built-in language describes the browser/device and is distinct from content language. Register content_language and interface_language as event-scoped custom dimensions if needed for reports.

Android WebViews (wv user-agent marker) are excluded from this web integration to avoid counting embedded SG as ordinary browser traffic. Native Android analytics/consent/push-open measurement is not part of this patch. Test Samsung WebView identification before phase-two release.

Downloads measure clicks, not verified completed downloads. Engagement time measures active engagement, not total time a tab exists. Consent refusals, blockers and browser settings mean totals are not a census of all visitors. No historical Google data is created retroactively.

## Preview acceptance checklist

Use a new private browser session with extensions disabled, DevTools Network open, and the TEST property selected. Do not publish production yet.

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

## Privacy policy work — required before production

Policy is Sanity privacyPolicy content, not hardcoded here. Draft in PRIVACY-DRAFT-PL.md is not published. Resolve current KRS discrepancy (policy 0000535860 versus footer 0000969533) and current hosting/email provider. Website hosting is Vercel; policy currently mentions Netwave. Confirm email hosting rather than removing it by assumption. Review actual GA retention settings, data-processing terms and transfer safeguards; do not claim these console settings were already checked.

Secrets: Biztonságosan mentve a felhasználó által. Measurement IDs above are public configuration, not service-account credentials.

## Validation

40 Vitest tests passed (32 existing + 8 new analytics cases); typecheck and lint passed (two pre-existing img warnings). Final full workspace CI and Next production build passed, including the metadata annotation. Actual pinned Klaro UI exercised in a DOM harness: reject/accept, one loader/pageview, saved decisions, cookie removal and disable flag passed. The harness cannot execute navigation reload or actual Google requests. Real preview browser/network and phone report checks remain pending.
