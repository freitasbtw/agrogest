"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient()

  if (supabase !== null) {
    await supabase.auth.signOut()
  }

  revalidatePath("/", "layout")
  redirect("/entrar")
}

