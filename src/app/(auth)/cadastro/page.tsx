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
          Novas contas sao criadas a partir de um convite.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Alert>
          <AlertTitle>Acesso por convite</AlertTitle>
          <AlertDescription>
            Voce precisa ter recebido um link de convite. Abra o link e a opcao
            de cadastro aparecera junto da pre-visualizacao da fazenda.
          </AlertDescription>
        </Alert>
      </CardContent>
      <CardFooter className="justify-center gap-1.5 text-sm text-muted-foreground">
        <span>Ja tem conta?</span>
        <Link
          className="font-medium text-primary underline-offset-4 hover:underline"
          href="/entrar"
        >
          Entrar
        </Link>
      </CardFooter>
    </Card>
  )
}
