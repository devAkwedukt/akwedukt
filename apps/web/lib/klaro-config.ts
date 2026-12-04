import type { KlaroConfig } from "klaro";
import { googleAnalytics } from "@/lib/analytics/google";

export const klaroConfig: KlaroConfig = {
  storageMethod: "cookie",
  storageName: "klaro-ga4-v1",
  cookieExpiresAfterDays: 365,
  privacyPolicy: "/pl/polityka-prywatnosci",
  mustConsent: false,
  acceptAll: true,
  hideDeclineAll: false,
  hideLearnMore: false,

  services: [
    {
      name: "google-analytics",
      callback: (consent) => googleAnalytics()?.setConsent(consent),
      default: false,
      purposes: ["analytics"],
      cookies: [
        [/^_ga/, "/", ""],
        [/^_gid/, "/", ""],
      ],
      translations: {
        zz: {
          title: "Google Analytics",
          description:
            "Optional audience measurement by Google Analytics. It starts only with your consent. You can withdraw consent at any time using Cookie settings. Advertising measurement stays disabled.",
        },
        pl: {
          title: "Google Analytics",
          description:
            "Opcjonalna analiza odwiedzin Google Analytics uruchamia się wyłącznie za Twoją zgodą. Zgodę możesz wycofać w Ustawieniach cookies. Pomiar reklam pozostaje wyłączony.",
        },
        en: {
          title: "Google Analytics",
          description:
            "Optional audience measurement by Google Analytics. It starts only with your consent. You can withdraw consent at any time using Cookie settings. Advertising measurement stays disabled.",
        },
      },
    },
    {
      name: "youtube",
      default: false,
      purposes: ["marketing"],
      cookies: [
        [/^VISITOR_INFO1_LIVE/, "/", ".youtube.com"],
        [/^YSC/, "/", ".youtube.com"],
        [/^PREF/, "/", ".youtube.com"],
        [/^CONSENT/, "/", ".youtube.com"],
      ],
      translations: {
        zz: {
          title: "YouTube",
          description:
            "YouTube is a video sharing platform that uses cookies for analytics and personalization.",
        },
        pl: {
          title: "YouTube",
          description:
            "YouTube to platforma udostępniania wideo, która używa plików cookies do analizy i personalizacji.",
        },
        en: {
          title: "YouTube",
          description:
            "YouTube is a video sharing platform that uses cookies for analytics and personalization.",
        },
      },
    },
    {
      name: "vimeo",
      default: false,
      purposes: ["marketing"],
      cookies: [
        [/^vuid/, "/", ".vimeo.com"],
        [/^__utma/, "/", ".vimeo.com"],
        [/^__utmb/, "/", ".vimeo.com"],
        [/^__utmc/, "/", ".vimeo.com"],
        [/^__utmz/, "/", ".vimeo.com"],
      ],
      translations: {
        zz: {
          title: "Vimeo",
          description:
            "Vimeo is a video hosting platform that uses cookies for analytics and performance.",
        },
        pl: {
          title: "Vimeo",
          description:
            "Vimeo to platforma hostingu wideo, która używa plików cookies do analizy i wydajności.",
        },
        en: {
          title: "Vimeo",
          description:
            "Vimeo is a video hosting platform that uses cookies for analytics and performance.",
        },
      },
    },
    {
      name: "sanity",
      default: true,
      purposes: ["functional"],
      cookies: [[/^sanitySession/, "/", ".sanity.io"]],
      translations: {
        zz: {
          title: "Sanity CMS",
          description:
            "Sanity CMS is required for content management and image delivery on our website.",
        },
        pl: {
          title: "Sanity CMS",
          description:
            "Sanity CMS jest wymagany do zarządzania treścią i dostarczania obrazów na naszej stronie.",
        },
        en: {
          title: "Sanity CMS",
          description:
            "Sanity CMS is required for content management and image delivery on our website.",
        },
      },
    },
  ],

  translations: {
    uk: {
      consentModal: {
        title: "Налаштування cookies",
        description:
          "Необов’язкові аналітичні cookies допомагають нам зрозуміти відвідування. Ви можете прийняти або відхилити їх без втрати доступу до сайту.",
      },
      consentNotice: {
        title: "Налаштування cookies",
        description: "Необов’язкові аналітичні cookies використовуються лише за вашою згодою.",
        learnMore: "Налаштування",
      },
      ok: "Прийняти всі",
      acceptSelected: "Прийняти вибрані",
      save: "Зберегти налаштування",
      accept: "Прийняти",
      acceptAll: "Прийняти всі",
      decline: "Відхилити",
      declineAll: "Відхилити всі",
      close: "Закрити",
      purposes: { analytics: "Аналітика", marketing: "Маркетинг", functional: "Функціональні" },
    },
    zz: {
      consentModal: {
        title: "Cookie Consent",
        description:
          "Optional analytics cookies help us understand visits. You may accept or reject them without losing access to the website.",
      },
      consentNotice: {
        title: "Cookie Consent",
        description:
          "Optional analytics cookies help us understand visits. You may accept or reject them without losing access to the website.",
        learnMore: "Learn more",
      },
      ok: "Accept all",
      acceptSelected: "Accept selected",
      save: "Save settings",
      accept: "Accept",
      acceptAll: "Accept all",
      decline: "Decline",
      declineAll: "Decline all",
      close: "Close",
      purposes: {
        analytics: "Analytics",
        marketing: "Marketing",
        functional: "Functional",
      },
    },
    pl: {
      consentModal: {
        title: "Zgoda na cookies",
        description:
          "Opcjonalne cookies analityczne pomagają nam zrozumieć odwiedziny. Możesz je zaakceptować lub odrzucić bez utraty dostępu do strony.",
      },
      consentNotice: {
        title: "Zgoda na cookies",
        description:
          "Opcjonalne cookies analityczne pomagają nam zrozumieć odwiedziny. Możesz je zaakceptować lub odrzucić bez utraty dostępu do strony.",
        learnMore: "Dowiedz się więcej",
      },
      ok: "Akceptuj wszystkie",
      acceptSelected: "Akceptuj wybrane",
      save: "Zapisz ustawienia",
      accept: "Akceptuj",
      acceptAll: "Akceptuj wszystkie",
      decline: "Odrzuć",
      declineAll: "Odrzuć wszystkie",
      close: "Zamknij",
      purposes: {
        analytics: "Analityka",
        marketing: "Marketing",
        functional: "Funkcjonalne",
      },
    },
    en: {
      consentModal: {
        title: "Cookie Consent",
        description:
          "Optional analytics cookies help us understand visits. You may accept or reject them without losing access to the website.",
      },
      consentNotice: {
        title: "Cookie Consent",
        description:
          "Optional analytics cookies help us understand visits. You may accept or reject them without losing access to the website.",
        learnMore: "Learn more",
      },
      ok: "Accept all",
      acceptSelected: "Accept selected",
      save: "Save settings",
      accept: "Accept",
      acceptAll: "Accept all",
      decline: "Decline",
      declineAll: "Decline all",
      close: "Close",
      purposes: {
        analytics: "Analytics",
        marketing: "Marketing",
        functional: "Functional",
      },
    },
  },
};
