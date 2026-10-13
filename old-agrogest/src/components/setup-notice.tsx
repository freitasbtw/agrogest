import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

type SetupNoticeProps = {
  message?: string
}

export function SetupNotice({ message }: SetupNoticeProps) {
  return (
    <Alert>
      <AlertTitle>Supabase pendente</AlertTitle>
      <AlertDescription>
        {message ??
          "Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY para habilitar Auth, API Routes e Database."}
      </AlertDescription>
    </Alert>
  )
}

