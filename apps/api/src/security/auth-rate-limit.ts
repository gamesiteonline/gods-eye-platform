import type { NextFunction, Request, Response } from "express";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();
const windowMs = 15 * 60 * 1000;
const limits = new Map<string, number>([
  ["/api/v1/auth/sign-in", 10],
  ["/api/v1/auth/sign-up", 6],
  ["/api/v1/auth/password/recovery", 4],
]);

export function limitAuthAttempts(request: Request, response: Response, next: NextFunction): void {
  const path = request.originalUrl.split("?", 1)[0] ?? "";
  const limit = limits.get(path);
  if (!limit) {
    next();
    return;
  }

  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }
  const key = `${request.ip ?? request.socket.remoteAddress ?? "unknown"}:${path}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    next();
    return;
  }
  if (bucket.count >= limit) {
    response.setHeader("Retry-After", Math.ceil((bucket.resetAt - now) / 1000));
    response.status(429).json({ message: "Too many attempts. Wait before trying again." });
    return;
  }
  bucket.count += 1;
  next();
}
