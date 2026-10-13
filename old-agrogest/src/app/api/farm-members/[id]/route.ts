import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { z } from "zod"

import {
  type AuthenticatedApiContext,
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { normalizeInvitationPermissions } from "@/lib/api/farm-invitations"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import { farmMemberUpdateSchema } from "@/lib/schemas/agro"
import { writeLog } from "@/lib/supabase/logger"

const idSchema = z.string().uuid()

type RouteContext = {
  params: Promise<{ id: string }>
}

async function getManagedMember(
  auth: AuthenticatedApiContext,
  memberId: string
) {
  const { data, error } = await auth.supabase
    .from("farm_members")
    .select("*")
    .eq("id", memberId)
    .eq("owner_user_id", auth.user.id)
    .maybeSingle()

  if (error || !data || data.role === "owner") {
    return null
  }

  return data
}

export async function PATCH(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de membro invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const member = await getManagedMember(auth, id.data)

  if (!member) {
    return jsonError("Membro nao encontrado.", 404)
  }

  const body = await readJson(request)
  const parsed = farmMemberUpdateSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Permissoes invalidas.", 422, zodIssues(parsed.error))
  }

  const permissions = normalizeInvitationPermissions(
    parsed.data.read_permissions,
    parsed.data.write_permissions
  )

  if (permissions.readPermissions.length === 0) {
    return jsonError("Selecione ao menos uma tela para o membro.", 422)
  }

  const { data, error } = await auth.supabase
    .from("farm_members")
    .update({
      read_permissions: permissions.readPermissions,
      write_permissions: permissions.writePermissions,
    })
    .eq("id", member.id)
    .eq("owner_user_id", auth.user.id)
    .select("*")
    .single()

  if (error) {
    return jsonError("Nao foi possivel atualizar o membro.", 500)
  }

  revalidatePath("/fazendas")
  writeLog({
    action: "update",
    actorUserId: auth.user.id,
    farmId: member.farm_id,
    resourceId: member.id,
    resourceName: member.email ?? undefined,
    resourceType: "farm_member",
    userId: auth.user.id,
  })

  return NextResponse.json({ member: data })
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de membro invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const member = await getManagedMember(auth, id.data)

  if (!member) {
    return jsonError("Membro nao encontrado.", 404)
  }

  const { error } = await auth.supabase
    .from("farm_members")
    .delete()
    .eq("id", member.id)
    .eq("owner_user_id", auth.user.id)

  if (error) {
    return jsonError("Nao foi possivel remover o membro.", 500)
  }

  revalidatePath("/fazendas")
  writeLog({
    action: "delete",
    actorUserId: auth.user.id,
    farmId: member.farm_id,
    resourceId: member.id,
    resourceName: member.email ?? undefined,
    resourceType: "farm_member",
    userId: auth.user.id,
  })

  return NextResponse.json({ ok: true })
}
