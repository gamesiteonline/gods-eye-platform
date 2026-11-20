import { BadRequestException, Inject, Injectable, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import type { Request, Response } from "express";
import type { EmailOtpType } from "@supabase/supabase-js";
import { SupabaseService } from "../supabase/supabase.service";
import type { PasswordRecoveryDto, SignInDto, SignUpDto, UpdatePasswordDto, VerifyEmailDto } from "./auth.dto";

@Injectable()
export class AuthService {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  async session(request: Request, response: Response) {
    if (!this.supabase.isConfigured) return { configured: false, user: null };
    const client = this.supabase.createRequestClient(request, response);
    const { data } = await client.auth.getUser();
    return { configured: true, user: data.user ? this.supabase.safeUser(data.user) : null };
  }

  async signUp(dto: SignUpDto, request: Request, response: Response) {
    const client = this.supabase.createRequestClient(request, response);
    const { data, error } = await client.auth.signUp({
      email: dto.email.trim().toLowerCase(),
      password: dto.password,
      options: { data: { display_name: dto.displayName?.trim() ?? "" } },
    });
    if (error) {
      throw new BadRequestException("Account creation failed. Check the email and password requirements and try again.");
    }
    return {
      user: data.user ? this.supabase.safeUser(data.user) : null,
      emailConfirmationRequired: !data.session,
      message: data.session ? "Account created and signed in." : "If registration is available, check your email to confirm the account.",
    };
  }

  async signIn(dto: SignInDto, request: Request, response: Response) {
    const client = this.supabase.createRequestClient(request, response);
    const { data, error } = await client.auth.signInWithPassword({
      email: dto.email.trim().toLowerCase(),
      password: dto.password,
    });
    if (error || !data.user) {
      throw new UnauthorizedException("Email or password is incorrect, or the account still needs email confirmation.");
    }
    return { user: this.supabase.safeUser(data.user) };
  }

  async signOut(request: Request, response: Response) {
    if (!this.supabase.isConfigured) return { signedOut: true };
    const client = this.supabase.createRequestClient(request, response);
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) throw new ServiceUnavailableException("Sign-out could not be completed. Try again.");
    return { signedOut: true };
  }

  async requestPasswordRecovery(dto: PasswordRecoveryDto, request: Request, response: Response) {
    const client = this.supabase.createRequestClient(request, response);
    const redirectTo = process.env.SUPABASE_AUTH_REDIRECT_URL;
    const options = redirectTo ? { redirectTo } : undefined;
    const { error } = await client.auth.resetPasswordForEmail(dto.email.trim().toLowerCase(), options);
    if (error) {
      // Keep the response indistinguishable for registered and unregistered email addresses.
      return { accepted: true, message: "If the account exists, recovery instructions will be sent." };
    }
    return { accepted: true, message: "If the account exists, recovery instructions will be sent." };
  }

  async verifyEmail(dto: VerifyEmailDto, request: Request, response: Response) {
    const client = this.supabase.createRequestClient(request, response);
    const { data, error } = await client.auth.verifyOtp({
      token_hash: dto.tokenHash,
      type: dto.type as EmailOtpType,
    });
    if (error || !data.user) throw new BadRequestException("The verification link is invalid or has expired.");
    return { verified: true, user: this.supabase.safeUser(data.user) };
  }

  async updatePassword(dto: UpdatePasswordDto, request: Request, response: Response) {
    const { client } = await this.supabase.requireUser(request, response);
    const { data, error } = await client.auth.updateUser({ password: dto.password });
    if (error || !data.user) throw new BadRequestException("Password update could not be completed.");
    return { updated: true };
  }
}
