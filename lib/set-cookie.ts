/**
 * Minimal Set-Cookie parser, used to copy Neon Auth's cookies from a proxied
 * response onto the Server Action's own response.
 */
export type ParsedCookie = {
  name: string;
  value: string;
  path?: string;
  domain?: string;
  maxAge?: number;
  expires?: Date;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "lax" | "strict" | "none";
};

function decode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parseSetCookie(header: string): ParsedCookie | null {
  const [pair, ...attributes] = header.split(";");
  const eq = pair.indexOf("=");
  if (eq <= 0) {
    return null;
  }
  const cookie: ParsedCookie = {
    name: pair.slice(0, eq).trim(),
    value: decode(pair.slice(eq + 1).trim()),
  };
  for (const attribute of attributes) {
    const [rawKey, ...rest] = attribute.split("=");
    const key = rawKey.trim().toLowerCase();
    const value = rest.join("=").trim();
    if (key === "path" && value) {
      cookie.path = value;
    } else if (key === "domain" && value) {
      cookie.domain = value;
    } else if (key === "max-age" && value && Number.isFinite(Number(value))) {
      cookie.maxAge = Number(value);
    } else if (key === "expires" && value) {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) {
        cookie.expires = date;
      }
    } else if (key === "httponly") {
      cookie.httpOnly = true;
    } else if (key === "secure") {
      cookie.secure = true;
    } else if (key === "samesite") {
      const mode = value.toLowerCase();
      if (mode === "lax" || mode === "strict" || mode === "none") {
        cookie.sameSite = mode;
      }
    }
  }
  return cookie;
}
