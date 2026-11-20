import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Inject, Param, ParseUUIDPipe, Patch, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { CreateOrganizationDto, InviteOperatorDto, RedeemInvitationDto, UpdateMembershipDto } from "./organizations.dto";
import { CreateSavedLocationDto } from "./location.dto";
import { OrganizationsService } from "./organizations.service";
import { validatedBody } from "../security/validated-body.pipe";

@Controller()
export class OrganizationsController {
  constructor(@Inject(OrganizationsService) private readonly organizations: OrganizationsService) {}

  @Get("organizations")
  listOrganizations(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.organizations.listOrganizations(request, response);
  }

  @Post("organizations")
  @HttpCode(HttpStatus.CREATED)
  createOrganization(
    @Body(validatedBody(CreateOrganizationDto)) dto: CreateOrganizationDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.createOrganization(dto, request, response);
  }

  @Get("organizations/:organizationId/locations")
  listLocations(
    @Param("organizationId", ParseUUIDPipe) organizationId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.listLocations(organizationId, request, response);
  }

  @Post("organizations/:organizationId/locations")
  @HttpCode(HttpStatus.CREATED)
  createLocation(
    @Param("organizationId", ParseUUIDPipe) organizationId: string,
    @Body(validatedBody(CreateSavedLocationDto)) dto: CreateSavedLocationDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.createLocation(organizationId, dto, request, response);
  }

  @Get("organizations/:organizationId/members")
  listMembers(
    @Param("organizationId", ParseUUIDPipe) organizationId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.listMembers(organizationId, request, response);
  }

  @Patch("organizations/:organizationId/members/:membershipId")
  updateMember(
    @Param("organizationId", ParseUUIDPipe) organizationId: string,
    @Param("membershipId", ParseUUIDPipe) membershipId: string,
    @Body(validatedBody(UpdateMembershipDto)) dto: UpdateMembershipDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.updateMember(organizationId, membershipId, dto, request, response);
  }

  @Delete("organizations/:organizationId/members/:membershipId")
  removeMember(
    @Param("organizationId", ParseUUIDPipe) organizationId: string,
    @Param("membershipId", ParseUUIDPipe) membershipId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.removeMember(organizationId, membershipId, request, response);
  }

  @Get("organizations/:organizationId/invitations")
  listInvitations(
    @Param("organizationId", ParseUUIDPipe) organizationId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.listInvitations(organizationId, request, response);
  }

  @Post("organizations/:organizationId/invitations")
  @HttpCode(HttpStatus.CREATED)
  createInvitation(
    @Param("organizationId", ParseUUIDPipe) organizationId: string,
    @Body(validatedBody(InviteOperatorDto)) dto: InviteOperatorDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.createInvitation(organizationId, dto, request, response);
  }

  @Delete("organizations/:organizationId/invitations/:invitationId")
  revokeInvitation(
    @Param("organizationId", ParseUUIDPipe) organizationId: string,
    @Param("invitationId", ParseUUIDPipe) invitationId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.revokeInvitation(organizationId, invitationId, request, response);
  }

  @Post("invitations/redeem")
  @HttpCode(HttpStatus.OK)
  redeemInvitation(
    @Body(validatedBody(RedeemInvitationDto)) dto: RedeemInvitationDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.redeemInvitation(dto.token, request, response);
  }

  @Get("organizations/:organizationId/audit")
  listAudit(
    @Param("organizationId", ParseUUIDPipe) organizationId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.organizations.listAudit(organizationId, request, response);
  }
}
