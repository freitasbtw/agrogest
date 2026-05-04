import Link from "next/link"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function RegisterPage() {
  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl">Criar conta</CardTitle>
        <CardDescription>
          O cadastro de novas contas esta restrito no momento.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Alert>
          <AlertTitle>Acesso por convite</AlertTitle>
          <AlertDescription>
            Entre em contato com o administrador para solicitar acesso ao
            AgroGest.
          </AlertDescription>
        </Alert>
      </CardContent>
      <CardFooter className="justify-center gap-1.5 text-sm text-muted-foreground">
        <span>Ja tem conta?</span>
        <Link
          className="font-medium text-primary underline-offset-4 hover:underline"
          href="/login"
        >
          Entrar
        </Link>
      </CardFooter>
    </Card>
  )
}
