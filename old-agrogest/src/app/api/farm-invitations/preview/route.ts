import { NextResponse } from "next/server"

import { hashInvitationToken } from "@/lib/api/farm-invitations"
import { jsonError } from "@/lib/api"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: Request): Promise<NextResponse> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return jsonError("Supabase nao configurado.", 500)
  }

  const token = new URL(request.url).searchParams.get("token")

  if (!token) {
    return jsonError("Token do convite ausente.", 400)
  }

  const { data, error } = await supabase.rpc("get_farm_invitation_preview", {
    p_token_hash: hashInvitationToken(token),
  })

  if (error) {
    return jsonError("Nao foi possivel carregar o convite.", 500)
  }

  if (data === null) {
    return jsonError("Convite nao encontrado.", 404)
  }

  return NextResponse.json({ preview: data })
}
