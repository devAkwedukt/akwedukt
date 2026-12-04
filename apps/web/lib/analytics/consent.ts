import type * as Klaro from "klaro";
import { klaroConfig } from "@/lib/klaro-config";

let loading: Promise<typeof Klaro> | undefined;

export function loadConsent() {
  if (!loading) {
    (window as Window & { klaroConfig?: typeof klaroConfig }).klaroConfig = klaroConfig;
    // Explicit setup is needed for a bundled module without a Klaro script tag.
    loading = import("klaro")
      .then((klaro) => {
        klaro.setup(klaroConfig);
        return klaro;
      })
      .catch((error: unknown) => {
        loading = undefined;
        throw error;
      });
  }
  return loading;
}

export async function showCookieSettings() {
  const klaro = await loadConsent();
  klaro.show(klaroConfig, true);
}
