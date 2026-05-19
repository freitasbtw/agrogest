import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { hashInvitationToken } from "@/lib/api/farm-invitations"
import { jsonError } from "@/lib/api"

export async function GET(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const token = new URL(request.url).searchParams.get("token")

  if (!token) {
    return jsonError("Token do convite ausente.", 400)
  }

  const { data, error } = await context.supabase.rpc(
    "get_farm_invitation_preview",
    { p_token_hash: hashInvitationToken(token) }
  )

  if (error) {
    return jsonError("Nao foi possivel carregar o convite.", 500)
  }

  if (data === null) {
    return jsonError("Convite nao encontrado.", 404)
  }

  return NextResponse.json({ preview: data })
}
