import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { hashInvitationToken } from "@/lib/api/farm-invitations"
import {
  jsonError,
  readJson,
  rpcErrorMessage,
  rpcErrorStatus,
  zodIssues,
} from "@/lib/api"
import { farmInvitationAcceptInputSchema } from "@/lib/schemas/agro"

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = farmInvitationAcceptInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Convite invalido.", 422, zodIssues(parsed.error))
  }

  const { data, error } = await context.supabase.rpc(
    "accept_farm_invitation",
    {
      p_token_hash: hashInvitationToken(parsed.data.token),
    }
  )

  if (error) {
    return jsonError(
      rpcErrorMessage(error, "Nao foi possivel aceitar o convite."),
      rpcErrorStatus(error)
    )
  }

  revalidatePath("/dashboard")

  revalidatePath("/management")
  revalidatePath("/farms")

  return NextResponse.json({ invitation: data })
}
