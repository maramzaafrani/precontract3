"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2 } from "lucide-react"
import { useRouter } from "next/navigation"

export default function ConfirmationPage() {
  const router = useRouter()

  const handleClose = () => {
    // Try to close the window if it was opened by another window
    if (window.opener) {
      window.close()
    } else {
      // If this is the main window, redirect to home
      router.push("/")
    }
  }
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle2 className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-xl">Fiche de pré-contrat enregistrée</CardTitle>
          <CardDescription>
            Merci d'avoir complété la fiche de pré-contrat. Vos informations ont été enregistrées avec succès.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center">
            Un conseiller en formation prendra contact avec vous prochainement pour finaliser le processus d'embauche de
            l'apprenti·e.
          </p>
        </CardContent>
        <CardFooter className="flex justify-center">
          <Button onClick={handleClose}>Fermer cette page</Button>
        </CardFooter>
      </Card>
    </div>
  )
}
