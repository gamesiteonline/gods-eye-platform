import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Post, Req, Res } from "@nestjs/common";
import { randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { PasswordRecoveryDto, SignInDto, SignUpDto, UpdatePasswordDto, VerifyEmailDto } from "./auth.dto";
import { appendSetCookie, serializeCookie, SupabaseService } from "../supabase/supabase.service";
import { validatedBody } from "../security/validated-body.pipe";

@Controller("auth")
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(SupabaseService) private readonly supabase: SupabaseService,
  ) {}

  @Get("csrf")
  getCsrfToken(@Res({ passthrough: true }) response: Response) {
    const token = randomBytes(32).toString("hex");
    appendSetCookie(response, serializeCookie("ge_csrf", token, {
      path: "/",
      maxAge: 60 * 60,
      secure: this.supabase.secureCookies,
      sameSite: this.supabase.secureCookies ? "none" : "lax",
    }));
    return { token };
  }

  @Get("session")
  getSession(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.auth.session(request, response);
  }

  @Post("sign-up")
  @HttpCode(HttpStatus.OK)
  signUp(@Body(validatedBody(SignUpDto)) dto: SignUpDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.auth.signUp(dto, request, response);
  }

  @Post("sign-in")
  @HttpCode(HttpStatus.OK)
  signIn(@Body(validatedBody(SignInDto)) dto: SignInDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.auth.signIn(dto, request, response);
  }

  @Post("sign-out")
  @HttpCode(HttpStatus.OK)
  signOut(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.auth.signOut(request, response);
  }

  @Post("password/recovery")
  @HttpCode(HttpStatus.OK)
  requestPasswordRecovery(
    @Body(validatedBody(PasswordRecoveryDto)) dto: PasswordRecoveryDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.auth.requestPasswordRecovery(dto, request, response);
  }

  @Post("password/update")
  @HttpCode(HttpStatus.OK)
  updatePassword(
    @Body(validatedBody(UpdatePasswordDto)) dto: UpdatePasswordDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.auth.updatePassword(dto, request, response);
  }

  @Post("verify")
  @HttpCode(HttpStatus.OK)
  verifyEmail(
    @Body(validatedBody(VerifyEmailDto)) dto: VerifyEmailDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.auth.verifyEmail(dto, request, response);
  }
}
