import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import {
  createInvitationToken,
  hashInvitationToken,
  normalizeInvitationPermissions,
} from "@/lib/api/farm-invitations"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import { farmInvitationInputSchema } from "@/lib/schemas/agro"
import type { FarmInvitationInsert } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"

export async function GET(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const farmId = new URL(request.url).searchParams.get("farmId")

  if (!farmId) {
    return jsonError("Informe a fazenda para listar os convites.", 400)
  }

  const { data: farm, error: farmError } = await context.supabase
    .from("farms")
    .select("id,user_id")
    .eq("id", farmId)
    .eq("user_id", context.user.id)
    .maybeSingle()

  if (farmError || !farm) {
    return jsonError("Apenas o dono da fazenda pode gerenciar convites.", 403)
  }

  const [invitationsResult, membersResult] = await Promise.all([
    context.supabase
      .from("farm_invitations")
      .select("*")
      .eq("farm_id", farmId)
      .order("created_at", { ascending: false }),
    context.supabase
      .from("farm_members")
      .select("*")
      .eq("farm_id", farmId)
      .order("role", { ascending: false })
      .order("created_at", { ascending: true }),
  ])

  if (invitationsResult.error || membersResult.error) {
    return jsonError("Nao foi possivel carregar os convites da fazenda.", 500)
  }

  return NextResponse.json({
    invitations: invitationsResult.data ?? [],
    members: membersResult.data ?? [],
  })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = farmInvitationInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados do convite invalidos.", 422, zodIssues(parsed.error))
  }

  const { data: farm, error: farmError } = await context.supabase
    .from("farms")
    .select("id,name,user_id")
    .eq("id", parsed.data.farm_id)
    .eq("user_id", context.user.id)
    .maybeSingle()

  if (farmError || !farm) {
    return jsonError("Apenas o dono da fazenda pode convidar pessoas.", 403)
  }

  const permissions = normalizeInvitationPermissions(
    parsed.data.read_permissions,
    parsed.data.write_permissions
  )

  if (permissions.readPermissions.length === 0) {
    return jsonError("Selecione ao menos uma tela para o convite.", 422)
  }

  const token = createInvitationToken()
  const tokenHash = hashInvitationToken(token)
  const invitedEmail = parsed.data.email.toLowerCase()
  const inviterMetadata = context.user.user_metadata ?? {}
  const inviterName =
    typeof inviterMetadata.full_name === "string"
      ? inviterMetadata.full_name.trim()
      : typeof inviterMetadata.name === "string"
        ? inviterMetadata.name.trim()
        : ""
  const inviterEmail = context.user.email?.toLowerCase() ?? null

  const insertPayload: FarmInvitationInsert = {
    farm_id: farm.id,
    invited_by: context.user.id,
    invited_by_email: inviterEmail,
    invited_by_name: inviterName || null,
    invited_email: invitedEmail,
    owner_user_id: context.user.id,
    read_permissions: permissions.readPermissions,
    token_hash: tokenHash,
    write_permissions: permissions.writePermissions,
  }

  const { data: invitation, error } = await context.supabase
    .from("farm_invitations")
    .insert(insertPayload)
    .select("*")
    .single()

  if (error) {
    return jsonError("Nao foi possivel criar o convite.", 500)
  }

  const acceptUrl = new URL(`/convites/${token}`, request.url).toString()

  revalidatePath("/fazendas")
  writeLog({
    action: "create",
    farmId: farm.id,
    actorUserId: context.user.id,
    resourceId: invitation.id,
    resourceName: invitedEmail,
    resourceType: "farm_invitation",
    userId: context.user.id,
  })

  return NextResponse.json(
    { acceptUrl, invitation },
    { status: 201 }
  )
}
