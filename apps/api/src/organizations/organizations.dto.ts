import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class CreateOrganizationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;
}

export class InviteOperatorDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;
}

export class UpdateMembershipDto {
  @IsOptional()
  @IsIn(["admin", "operator"])
  role?: "admin" | "operator";

  @IsOptional()
  @IsIn(["active", "suspended"])
  status?: "active" | "suspended";
}

export class RedeemInvitationDto {
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  @Matches(/^[A-Za-z0-9_-]+$/)
  token!: string;
}
