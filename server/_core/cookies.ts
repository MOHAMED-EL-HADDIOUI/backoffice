import type { CookieOptions, Request } from "express";

function isSecureRequest(req: Request) {
  // `app.set("trust proxy", 1)` makes Express resolve `req.secure` from the
  // single trusted platform proxy's X-Forwarded-Proto — parsing the header
  // here would re-trust a spoofable client-supplied value.
  return req.secure;
}

export function getSessionCookieOptions(
  req: Request
): Pick<CookieOptions, "domain" | "httpOnly" | "path" | "sameSite" | "secure"> {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    path: "/",
    // "lax" blocks cross-site request forgery; same-site app traffic (including
    // top-level navigation back from OAuth) keeps working. "none" would require
    // trusting every cross-origin embedder with the session cookie.
    sameSite: "lax",
    // In production the cookie is always Secure: the platform serves over
    // HTTPS, and this keeps it out of a plain-HTTP response even if the
    // forwarded proto header is missing.
    secure: isProd || isSecureRequest(req),
  };
}
