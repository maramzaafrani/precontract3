"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/use-toast"
import { Copy, Check, Link2, Loader2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { PreContractsAPI } from "@/lib/api"  

interface ShareLinkDialogProps {
  precontractId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShareLinkDialog({ precontractId, open, onOpenChange }: ShareLinkDialogProps) {
  const [copied, setCopied] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const publicLink = `${window.location.origin}/${precontractId}`

  useEffect(() => {
    if (!open) setCopied(false)
  }, [open])

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicLink)
      .then(() => {
        setCopied(true)
        toast({ title: "Lien copié", description: "Le lien a été copié dans le presse-papiers." })
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {
        toast({ title: "Erreur", description: "Impossible de copier le lien.", variant: "destructive" })
      })
  }

  const handleSendEmail = async () => {
    setIsLoading(true)
     const { company_email } = await PreContractsAPI.getById(precontractId)
    try {
      // 1) On envoie l'email
      const res = await fetch("http://localhost:8000/api/emails/send-precontract-link", {
        method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contract_id: precontractId,
        email: company_email,
      }),
      })
      if (!res.ok) throw new Error("Échec de l'envoi de l'email")

      
      await PreContractsAPI.update(precontractId, { status: "sent" as const })

      toast({ title: "Email envoyé", description: "Le lien a été envoyé à l'entreprise et le statut est passé à « Envoyé »." })
      onOpenChange(false)

    } catch (err: any) {
      console.error(err)
      toast({ title: "Erreur", description: err.message || "Impossible d'envoyer l'email.", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Partager la fiche de pré-contrat
          </DialogTitle>
        </DialogHeader>

        <Card className="border-none shadow-none">
          <CardContent className="p-0">
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">
                Partagez ce lien avec l'entreprise pour qu'elle puisse remplir directement la fiche de pré-contrat. Les
                informations saisies seront automatiquement mises à jour dans votre système.
              </p>

              <div className="flex items-center space-x-2">
                <Input value={publicLink} readOnly className="flex-1" />
                <Button variant="outline" size="icon" onClick={handleCopyLink} className="h-10 w-10">
                  {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                  <span className="sr-only">Copier le lien</span>
                </Button>
              </div>

              <div className="bg-muted/30 p-3 rounded-md">
                <h4 className="text-sm font-medium mb-2">Informations importantes</h4>
                <ul className="text-sm space-y-1 list-disc pl-5">
                  <li>Ce lien est unique et spécifique à cette fiche de pré-contrat</li>
                  <li>L'entreprise n'aura pas accès aux informations déjà remplies par le conseiller</li>
                  <li>Les modifications apportées via ce lien seront immédiatement visibles dans votre système</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        <DialogFooter className="flex justify-between sm:justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fermer
          </Button>
          <Button onClick={handleSendEmail} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Envoi en cours...
              </>
            ) : (
              "Envoyer par email"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
