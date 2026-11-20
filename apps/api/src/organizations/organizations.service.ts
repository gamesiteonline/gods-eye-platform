import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, InternalServerErrorException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import { SupabaseService } from "../supabase/supabase.service";
import type { CreateOrganizationDto, InviteOperatorDto, UpdateMembershipDto } from "./organizations.dto";
import type { CreateSavedLocationDto } from "./location.dto";

@Injectable()
export class OrganizationsService {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  private async requireAdmin(request: Request, response: Response, organizationId: string) {
    const context = await this.supabase.requireUser(request, response);
    const { data, error } = await context.client
      .from("organization_memberships")
      .select("role, status")
      .eq("organization_id", organizationId)
      .eq("user_id", context.user.id)
      .eq("status", "active")
      .maybeSingle();
    if (error) throw new InternalServerErrorException("Organization authorization could not be checked.");
    if (data?.role !== "admin") throw new ForbiddenException("An active organization administrator is required.");
    return context;
  }

  async listOrganizations(request: Request, response: Response) {
    const { client, user } = await this.supabase.requireUser(request, response);
    const { data, error } = await client
      .from("organization_memberships")
      .select("id, organization_id, role, status, organization:organizations(id, name)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: true });
    if (error) throw new InternalServerErrorException("Organizations could not be loaded.");
    return { organizations: data ?? [] };
  }

  async listLocations(organizationId: string, request: Request, response: Response) {
    const { client } = await this.requireMember(request, response, organizationId);
    const { data, error } = await client.rpc("list_organization_locations", {
      p_organization_id: organizationId,
      p_limit: 100,
    });
    if (error) throw new InternalServerErrorException("Organization locations could not be loaded.");

    type LocationRow = {
      id: string;
      organization_id: string;
      name: string;
      description: string;
      geojson: { type?: unknown; coordinates?: unknown } | null;
      source_provider: string | null;
      source_mode: "user-created" | "geocoder" | "historical" | "demo" | "unknown";
      attribution: string | null;
      created_at: string;
      updated_at: string;
    };
    const rows = (data ?? []) as unknown as LocationRow[];
    const locations = rows.flatMap((row) => {
      const coordinates = row.geojson?.coordinates;
      if (row.geojson?.type !== "Point" || !Array.isArray(coordinates) || coordinates.length < 2) return [];
      const [longitude, latitude] = coordinates;
      if (typeof longitude !== "number" || typeof latitude !== "number" || !Number.isFinite(longitude) || !Number.isFinite(latitude)) return [];
      return [{
        id: row.id,
        organization_id: row.organization_id,
        name: row.name,
        description: row.description,
        longitude,
        latitude,
        source_provider: row.source_provider,
        source_mode: row.source_mode,
        attribution: row.attribution,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }];
    });
    return { locations };
  }

  async createLocation(organizationId: string, dto: CreateSavedLocationDto, request: Request, response: Response) {
    const { client } = await this.requireMember(request, response, organizationId);
    const { data, error } = await client.rpc("create_location", {
      p_organization_id: organizationId,
      p_name: dto.name.trim(),
      p_description: dto.description?.trim() ?? "",
      p_geojson: { type: "Point", coordinates: [dto.longitude, dto.latitude] },
      p_source_provider: dto.sourceProvider ?? null,
      p_source_mode: dto.sourceMode ?? "user-created",
      p_attribution: dto.attribution ?? null,
    });
    if (error?.code === "42501") throw new ForbiddenException("An active organization membership is required to save this location.");
    if (error || typeof data !== "string") throw new BadRequestException("The location could not be saved.");
    return { locationId: data };
  }

  private async requireMember(request: Request, response: Response, organizationId: string) {
    const context = await this.supabase.requireUser(request, response);
    const { data, error } = await context.client
      .from("organization_memberships")
      .select("status")
      .eq("organization_id", organizationId)
      .eq("user_id", context.user.id)
      .maybeSingle();
    if (error) throw new InternalServerErrorException("Organization authorization could not be checked.");
    if (data?.status !== "active") throw new ForbiddenException("An active organization membership is required.");
    return context;
  }

  async createOrganization(dto: CreateOrganizationDto, request: Request, response: Response) {
    const { client } = await this.supabase.requireUser(request, response);
    const { data, error } = await client.rpc("create_organization", { p_name: dto.name.trim() });
    if (error) {
      if (error.code === "42501") throw new ConflictException("This account already belongs to an organization.");
      throw new BadRequestException("The organization could not be created.");
    }
    return { organizationId: data };
  }

  async listMembers(organizationId: string, request: Request, response: Response) {
    const { client } = await this.requireAdmin(request, response, organizationId);
    const { data, error } = await client
      .from("organization_memberships")
      .select("id, user_id, role, status, created_at, profile:user_profiles(email, display_name)")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: true });
    if (error) throw new InternalServerErrorException("Organization members could not be loaded.");
    return { members: data ?? [] };
  }

  async updateMember(
    organizationId: string,
    membershipId: string,
    dto: UpdateMembershipDto,
    request: Request,
    response: Response,
  ) {
    if (dto.role === undefined && dto.status === undefined) {
      throw new BadRequestException("Provide a role or status to update.");
    }
    const { client } = await this.requireAdmin(request, response, organizationId);
    const changes: { role?: "admin" | "operator"; status?: "active" | "suspended" } = {};
    if (dto.role !== undefined) changes.role = dto.role;
    if (dto.status !== undefined) changes.status = dto.status;
    const { data, error } = await client
      .from("organization_memberships")
      .update(changes)
      .eq("id", membershipId)
      .eq("organization_id", organizationId)
      .select("id, role, status")
      .maybeSingle();
    if (error?.code === "23514") throw new ConflictException("An organization must keep at least one active administrator.");
    if (error) throw new BadRequestException("The member update was not accepted.");
    if (!data) throw new BadRequestException("The membership was not found in this organization.");
    return { membership: data };
  }

  async removeMember(organizationId: string, membershipId: string, request: Request, response: Response) {
    const { client } = await this.requireAdmin(request, response, organizationId);
    const { data, error } = await client
      .from("organization_memberships")
      .delete()
      .eq("id", membershipId)
      .eq("organization_id", organizationId)
      .select("id")
      .maybeSingle();
    if (error?.code === "23514") throw new ConflictException("An organization must keep at least one active administrator.");
    if (error) throw new BadRequestException("The member could not be removed.");
    if (!data) throw new BadRequestException("The membership was not found in this organization.");
    return { removed: true };
  }

  async listInvitations(organizationId: string, request: Request, response: Response) {
    const { client } = await this.requireAdmin(request, response, organizationId);
    const { data, error } = await client
      .from("organization_invitations")
      .select("id, invited_email, role, expires_at, accepted_at, accepted_by, revoked_at, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new InternalServerErrorException("Invitations could not be loaded.");
    return { invitations: data ?? [] };
  }

  async createInvitation(organizationId: string, dto: InviteOperatorDto, request: Request, response: Response) {
    const { client, user } = await this.requireAdmin(request, response, organizationId);
    const email = dto.email.trim().toLowerCase();
    const { data: active, error: lookupError } = await client
      .from("organization_invitations")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("invited_email", email)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .limit(1);
    if (lookupError) throw new InternalServerErrorException("Existing invitations could not be checked.");
    if (active?.length) throw new ConflictException("An active invitation already exists for this email.");

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await client
      .from("organization_invitations")
      .insert({
        organization_id: organizationId,
        invited_email: email,
        role: "operator",
        token_hash: tokenHash,
        expires_at: expiresAt,
        created_by: user.id,
      })
      .select("id, invited_email, role, expires_at, created_at")
      .single();
    if (error || !data) throw new BadRequestException("The invitation could not be created.");
    return { invitation: data, token, path: `/invite/${token}` };
  }

  async revokeInvitation(organizationId: string, invitationId: string, request: Request, response: Response) {
    const { client } = await this.requireAdmin(request, response, organizationId);
    const { data, error } = await client
      .from("organization_invitations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", invitationId)
      .eq("organization_id", organizationId)
      .is("revoked_at", null)
      .select("id")
      .maybeSingle();
    if (error) throw new BadRequestException("The invitation could not be revoked.");
    if (!data) throw new BadRequestException("The active invitation was not found.");
    return { revoked: true };
  }

  async redeemInvitation(token: string, request: Request, response: Response) {
    const { client } = await this.supabase.requireUser(request, response);
    if (token.length < 32 || token.length > 128 || !/^[A-Za-z0-9_-]+$/.test(token)) {
      throw new BadRequestException("The invitation link is invalid or expired.");
    }
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const { data, error } = await client.rpc("redeem_organization_invitation", { p_token_hash: tokenHash });
    if (error || !data) throw new BadRequestException("The invitation is invalid, expired, revoked, or assigned to another email.");
    return { organizationId: data };
  }

  async listAudit(organizationId: string, request: Request, response: Response) {
    const { client } = await this.requireAdmin(request, response, organizationId);
    const { data, error } = await client
      .from("audit_logs")
      .select("id, actor_user_id, action, resource_type, resource_id, details, occurred_at")
      .eq("organization_id", organizationId)
      .order("occurred_at", { ascending: false })
      .limit(50);
    if (error) throw new InternalServerErrorException("Audit history could not be loaded.");
    return { events: data ?? [] };
  }
}
