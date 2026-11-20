import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class SignInDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}

export class SignUpDto extends SignInDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  displayName?: string;
}

export class PasswordRecoveryDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;
}

export class VerifyEmailDto {
  @IsString()
  @MinLength(16)
  @MaxLength(4096)
  tokenHash!: string;

  @IsString()
  @IsIn(["signup", "invite", "magiclink", "recovery", "email_change", "email"])
  type!: string;
}

export class UpdatePasswordDto {
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}
