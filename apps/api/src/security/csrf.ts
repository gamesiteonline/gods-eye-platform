import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { parseCookies } from "../supabase/supabase.service";

const protectedPrefixes = [
  "/api/v1/auth/",
  "/api/v1/organizations",
  "/api/v1/invitations/",
  "/api/v1/locations",
];

const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function enforceCsrf(request: Request, response: Response, next: NextFunction): void {
  const path = request.originalUrl.split("?", 1)[0] ?? "";
  const protectedPath = protectedPrefixes.some((prefix) => path.startsWith(prefix));
  if (!protectedPath || !unsafeMethods.has(request.method.toUpperCase())) {
    next();
    return;
  }

  const cookieToken = parseCookies(request.header("cookie"))
    .find((cookie) => cookie.name === "ge_csrf")?.value;
  const headerToken = request.header("x-gods-eye-csrf");
  const tokenPattern = /^[a-f0-9]{64}$/;

  if (!cookieToken || !headerToken || !tokenPattern.test(cookieToken) || !tokenPattern.test(headerToken)) {
    response.status(403).json({ message: "A valid CSRF token is required." });
    return;
  }

  const cookieBuffer = Buffer.from(cookieToken, "hex");
  const headerBuffer = Buffer.from(headerToken, "hex");
  if (cookieBuffer.length !== headerBuffer.length || !timingSafeEqual(cookieBuffer, headerBuffer)) {
    response.status(403).json({ message: "A valid CSRF token is required." });
    return;
  }

  next();
}
