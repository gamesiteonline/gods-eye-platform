import { Injectable, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import type { Request, Response } from "express";

interface CookieOptions {
  domain?: string;
  expires?: Date;
  httpOnly?: boolean;
  maxAge?: number;
  path?: string;
  sameSite?: boolean | "lax" | "strict" | "none";
  secure?: boolean;
}

export interface AuthenticatedSupabaseRequest {
  client: SupabaseClient;
  user: User;
}

const AUTH_COOKIE_NAME = "gods-eye-session";
const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

function decodeCookieValue(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parseCookies(header = ""): Array<{ name: string; value: string }> {
  return header.split(";").flatMap((part) => {
    const separator = part.indexOf("=");
    if (separator < 1) return [];
    const name = decodeCookieValue(part.slice(0, separator).trim());
    const value = decodeCookieValue(part.slice(separator + 1).trim());
    return name ? [{ name, value }] : [];
  });
}

export function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
  const pieces = [`${name}=${encodeURIComponent(value)}`];
  if (options.maxAge !== undefined) pieces.push(`Max-Age=${Math.floor(options.maxAge)}`);
  if (options.domain) pieces.push(`Domain=${options.domain}`);
  pieces.push(`Path=${options.path ?? "/"}`);
  if (options.expires) pieces.push(`Expires=${options.expires.toUTCString()}`);
  if (options.httpOnly) pieces.push("HttpOnly");
  if (options.secure) pieces.push("Secure");
  if (options.sameSite) {
    const sameSite = options.sameSite === true ? "Strict" : String(options.sameSite);
    pieces.push(`SameSite=${sameSite.charAt(0).toUpperCase()}${sameSite.slice(1)}`);
  }
  return pieces.join("; ");
}

export function appendSetCookie(response: Response, cookie: string): void {
  const existing = response.getHeader("Set-Cookie");
  const headers = Array.isArray(existing) ? existing.map(String) : typeof existing === "string" ? [existing] : [];
  const name = cookie.slice(0, cookie.indexOf("="));
  response.setHeader("Set-Cookie", [...headers.filter((item) => item.slice(0, item.indexOf("=")) !== name), cookie]);
}

@Injectable()
export class SupabaseService {
  get isConfigured(): boolean {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_KEY;
    if (!url || !key) return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" || parsed.hostname === "localhost";
    } catch {
      return false;
    }
  }

  get secureCookies(): boolean {
    return process.env.AUTH_COOKIE_SECURE?.toLowerCase() !== "false";
  }

  createRequestClient(request: Request, response: Response): SupabaseClient {
    if (!this.isConfigured) {
      throw new ServiceUnavailableException("Supabase authentication is not configured for this server.");
    }

    const secure = this.secureCookies;
    return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: false,
        flowType: "pkce",
        persistSession: true,
      },
      cookieOptions: {
        name: AUTH_COOKIE_NAME,
        path: "/",
        maxAge: AUTH_COOKIE_MAX_AGE,
        httpOnly: true,
        secure,
        sameSite: secure ? "none" : "lax",
      },
      cookies: {
        getAll: () => parseCookies(request.header("cookie")),
        setAll: (cookiesToSet) => {
          for (const cookie of cookiesToSet) {
            appendSetCookie(response, serializeCookie(cookie.name, cookie.value, cookie.options));
          }
        },
      },
    });
  }

  async requireUser(request: Request, response: Response): Promise<AuthenticatedSupabaseRequest> {
    const client = this.createRequestClient(request, response);
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) {
      throw new UnauthorizedException("A valid GOD'S EYE sign-in is required for this operation.");
    }
    return { client, user: data.user };
  }

  async persistenceStatus(): Promise<"connected" | "unavailable" | "awaiting configuration"> {
    if (!this.isConfigured) return "awaiting configuration";
    try {
      const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!, {
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      });
      const { data, error } = await client.rpc("gods_eye_health_check");
      return !error && data === true ? "connected" : "unavailable";
    } catch {
      return "unavailable";
    }
  }

  safeUser(user: User) {
    const metadata = user.user_metadata as Record<string, unknown> | undefined;
    const displayName = metadata?.display_name ?? metadata?.full_name;
    return {
      id: user.id,
      email: user.email ?? "",
      displayName: typeof displayName === "string" ? displayName : "",
      createdAt: user.created_at,
    };
  }
}
