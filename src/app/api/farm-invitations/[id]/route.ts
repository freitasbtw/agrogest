import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { z } from "zod"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { jsonError } from "@/lib/api"
import { writeLog } from "@/lib/supabase/logger"

const idSchema = z.string().uuid()

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de convite invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const { data: invitation, error: fetchError } = await auth.supabase
    .from("farm_invitations")
    .select("id,farm_id,invited_email,owner_user_id,status")
    .eq("id", id.data)
    .eq("owner_user_id", auth.user.id)
    .maybeSingle()

  if (fetchError || !invitation) {
    return jsonError("Convite nao encontrado.", 404)
  }

  const { error } = await auth.supabase
    .from("farm_invitations")
    .update({
      revoked_at: new Date().toISOString(),
      status: "revoked",
    })
    .eq("id", invitation.id)
    .eq("owner_user_id", auth.user.id)

  if (error) {
    return jsonError("Nao foi possivel revogar o convite.", 500)
  }

  revalidatePath("/fazendas")
  writeLog({
    action: "delete",
    actorUserId: auth.user.id,
    farmId: invitation.farm_id,
    resourceId: invitation.id,
    resourceName: invitation.invited_email,
    resourceType: "farm_invitation",
    userId: auth.user.id,
  })

  return NextResponse.json({ ok: true })
}
