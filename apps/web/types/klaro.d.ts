declare module "klaro" {
  export interface KlaroConfig {
    storageMethod?: "cookie" | "localStorage";
    storageName?: string;
    cookieExpiresAfterDays?: number;
    privacyPolicy?: string;
    mustConsent?: boolean;
    acceptAll?: boolean;
    hideDeclineAll?: boolean;
    hideLearnMore?: boolean;
    lang?: string;
    noticeAsModal?: boolean;
    services: Service[];
    translations: Translations;
  }

  export interface Service {
    name: string;
    default?: boolean;
    callback?: (consent: boolean, service: Service) => void;
    purposes: string[];
    cookies?: (string | RegExp | [string | RegExp, string, string])[];
    translations?: {
      zz: { title: string; description: string };
      [lang: string]: { title: string; description: string };
    };
  }

  export interface Translations {
    zz: Translation;
    [lang: string]: Translation;
  }

  export interface Translation {
    consentModal: {
      title: string;
      description: string;
    };
    consentNotice: {
      title: string;
      description: string;
      learnMore: string;
    };
    ok?: string;
    acceptSelected?: string;
    save?: string;
    accept: string;
    acceptAll: string;
    decline: string;
    declineAll: string;
    close: string;
    purposes: {
      [key: string]: string;
    };
  }

  export function setup(config: KlaroConfig): void;
  export function show(config: KlaroConfig, modal?: boolean | { modal?: boolean }): void;
  export function render(config: KlaroConfig, opts?: { show?: boolean; modal?: boolean }): void;
}
