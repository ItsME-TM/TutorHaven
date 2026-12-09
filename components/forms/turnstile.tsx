import Script from "next/script";
import { turnstileSiteKey } from "@/lib/spam";

/**
 * Cloudflare Turnstile check for the public forms. Renders nothing (and loads
 * no script) unless NEXT_PUBLIC_TURNSTILE_SITE_KEY is set, so pages stay free
 * of client JavaScript by default. Only used on noindex form pages.
 */
export function Turnstile() {
  if (!turnstileSiteKey) {
    return null;
  }
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
      />
      <div className="cf-turnstile min-h-16" data-sitekey={turnstileSiteKey} />
    </>
  );
}

/** Hidden field that bots fill and people never see. */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px]">
      <label>
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}
