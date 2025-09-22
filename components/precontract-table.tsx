"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Eye, RefreshCw, Search, Trash2, AlertTriangle, Loader2, Link2, Copy, Check } from "lucide-react"
import { PreContractViewerDialog } from "@/components/precontract-viewer-dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "@/components/ui/use-toast"
import { type PreContract, PreContractsAPI } from "@/lib/api"
import { ShareLinkDialog } from "@/components/share-link-dialog"


interface PreContractTableProps {
  refreshKey?: number
}

export function PreContractTable({ refreshKey }: PreContractTableProps) {
  const refreshKeyValue = refreshKey ?? 0
  const [precontracts, setPrecontracts] = useState<PreContract[]>([])
  const [selectedPrecontract, setSelectedPrecontract] = useState<string | null>(null)
  const [isViewerOpen, setIsViewerOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [precontractToDelete, setPrecontractToDelete] = useState<string | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalPrecontracts, setTotalPrecontracts] = useState(0)
  const [isShareLinkOpen, setIsShareLinkOpen] = useState(false)
  const [precontractToShare, setPrecontractToShare] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Charger les fiches de pré-contrat au chargement du composant
  useEffect(() => {
    const fetchPrecontracts = async () => {
      try {
        setIsLoading(true)
        const response = await PreContractsAPI.getAll(currentPage, 10, searchTerm)
        setPrecontracts(response.items)
        setTotalPages(response.pages)
        setTotalPrecontracts(response.total)
      } catch (error) {
        console.error("Erreur lors du chargement des fiches de pré-contrat:", error)
        toast({
          title: "Erreur",
          description: "Impossible de charger les fiches de pré-contrat. Veuillez réessayer.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchPrecontracts()
  }, [currentPage, searchTerm, refreshKeyValue]) // refreshKey dependency for auto-refresh

  // Fonction pour rafraîchir les données
  const refreshData = async () => {
    try {
      setIsLoading(true)
      const response = await PreContractsAPI.getAll(currentPage, 10, searchTerm)
      setPrecontracts(response.items)
      setTotalPages(response.pages)
      setTotalPrecontracts(response.total)
    } catch (error) {
      console.error("Erreur lors du rafraîchissement:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleViewPrecontract = (precontractId: string) => {
    setSelectedPrecontract(precontractId)
    setIsViewerOpen(true)
  }

  const handleDialogClose = (open: boolean) => {
    setIsViewerOpen(open)
    if (!open) {
      // Refresh data when dialog closes to ensure we have the latest data
      refreshData()
    }
  }

  const handleResendPrecontract = async (precontractId: string) => {
  try {
    setIsSubmitting(true)
    await PreContractsAPI.send(precontractId)

    // mettre à jour le statut en local
    setPrecontracts((pcs) =>
      pcs.map((p) =>
        p.id === precontractId ? { ...p, status: "rejected" } : p
      )
    )

    toast({
      title: "Fiche renvoyée",
      description: `La fiche ${precontractId} a bien été renvoyée.`,
    })
  } catch (error: any) {
    toast({
      title: "Erreur",
      description: error.message,
      variant: "destructive",
    })
  } finally {
    setIsSubmitting(false)
  }
}

  const handleDeleteClick = (precontractId: string) => {
    setPrecontractToDelete(precontractId)
    setIsDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (precontractToDelete) {
      try {
        setIsSubmitting(true)
        await PreContractsAPI.delete(precontractToDelete)

        // Supprimer la fiche de pré-contrat de la liste
        setPrecontracts(precontracts.filter((precontract) => precontract.id !== precontractToDelete))

        toast({
          title: "Fiche de pré-contrat supprimée",
          description: `La fiche de pré-contrat ${precontractToDelete} a été supprimée avec succès.`,
        })
      } catch (error: any) {
        console.error("Erreur lors de la suppression de la fiche de pré-contrat:", error)
        toast({
          title: "Erreur",
          description: error.message || "Une erreur est survenue lors de la suppression de la fiche de pré-contrat",
          variant: "destructive",
        })
      } finally {
        setIsSubmitting(false)
        setIsDeleteDialogOpen(false)
        setPrecontractToDelete(null)
      }
    }
  }

  const handleGenerateLink = (precontractId: string) => {
    setPrecontractToShare(precontractId)
    setIsShareLinkOpen(true)
  }

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
      toast({
        title: "ID copié",
        description: "L'ID complet a été copié dans le presse-papiers.",
      })
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de copier l'ID.",
        variant: "destructive",
      })
    }
  }

  // Fonction pour obtenir le statut en français
  const getStatusInFrench = (status: string) => {
    switch (status) {
      case "draft":
        return "Brouillon"
      case "sent":
        return "Envoyé"
      case "signed":
        return "Signé"
      case "rejected":
        return "Rejeté"
      default:
        return status
    }
  }

  // Fonction pour obtenir la classe CSS du badge en fonction du statut
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "signed":
        return "bg-green-100 text-green-800 hover:bg-green-200"
      case "sent":
        return "bg-blue-100 text-blue-800 hover:bg-blue-200"
      case "rejected":
        return "bg-red-100 text-red-800 hover:bg-red-200"
      case "draft":
      default:
        return "bg-amber-100 text-amber-800 hover:bg-amber-200"
    }
  }

  // Fonction pour gérer la recherche
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value)
    setCurrentPage(1) // Réinitialiser à la première page lors d'une nouvelle recherche
  }

  return (
    <>
      <Card className="shadow-sm">
        <CardHeader className="bg-muted/50 pb-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <CardTitle>Liste des fiches de pré-contrat</CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={refreshData}
                disabled={isLoading}
                title="Rafraîchir la liste"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Rechercher une fiche..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={handleSearch}
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-muted/20">
                  <TableHead className="font-semibold">ID Fiche</TableHead>
                  <TableHead className="font-semibold">Nom apprenti</TableHead>
                  <TableHead className="font-semibold">Nom entreprise</TableHead>
                  <TableHead className="font-semibold">Email entreprise</TableHead>
                  <TableHead className="font-semibold">Date de création</TableHead>
                  <TableHead className="font-semibold">Statut</TableHead>
                  <TableHead className="font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      <div className="flex justify-center items-center">
                        <Loader2 className="h-6 w-6 animate-spin mr-2" />
                        Chargement des fiches de pré-contrat...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : precontracts.length > 0 ? (
                  precontracts.map((precontract) => (
                    <TableRow key={precontract.id} className="border-b hover:bg-muted/10">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm">{precontract.id.substring(0, 8)}...</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyId(precontract.id)}
                            className="h-6 w-6 p-0 hover:bg-muted"
                            title="Copier l'ID complet"
                          >
                            {copiedId === precontract.id ? (
                              <Check className="h-3 w-3 text-green-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        {precontract.student_first_name} {precontract.student_name}
                      </TableCell>
                      <TableCell>{precontract.company_name}</TableCell>
                      <TableCell>{precontract.company_email}</TableCell>
                      <TableCell>
                        {precontract.created_at ? new Date(precontract.created_at).toLocaleDateString("fr-FR") : "N/A"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={getStatusBadgeClass(precontract.status)}>
                          {getStatusInFrench(precontract.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleGenerateLink(precontract.id)}
                            title="Générer un lien de partage"
                            className="h-8 border-gray-300 hover:bg-primary/5 hover:text-primary"
                          >
                            <Link2 className="h-4 w-4" />
                            <span className="sr-only">Générer lien</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleResendPrecontract(precontract.id)}
                            title="Renvoyer la fiche de pré-contrat"
                            className="h-8 border-gray-300 hover:bg-primary/5 hover:text-primary"
                            disabled={isSubmitting}
                          >
                            {isSubmitting && precontractToDelete === precontract.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                            <span className="sr-only">Renvoyer</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewPrecontract(precontract.id)}
                            title="Afficher la fiche de pré-contrat"
                            className="h-8 border-gray-300 hover:bg-primary/5 hover:text-primary"
                          >
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">Afficher</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteClick(precontract.id)}
                            title="Supprimer la fiche de pré-contrat"
                            className="h-8 border-gray-300 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                            disabled={isSubmitting}
                          >
                            {isSubmitting && precontractToDelete === precontract.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                            <span className="sr-only">Supprimer</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      Aucune fiche de pré-contrat trouvée.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center py-4 px-2">
              <div className="text-sm text-muted-foreground">
                Affichage de {precontracts.length} fiches sur {totalPrecontracts}
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1 || isLoading}
                >
                  Précédent
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages || isLoading}
                >
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedPrecontract && (
        <PreContractViewerDialog
          precontractId={selectedPrecontract}
          open={isViewerOpen}
          onOpenChange={handleDialogClose}
          onSave={refreshData}
        />
      )}

      {precontractToShare && (
        <ShareLinkDialog precontractId={precontractToShare} open={isShareLinkOpen} onOpenChange={setIsShareLinkOpen} />
      )}

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Confirmer la suppression
            </AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer cette fiche de pré-contrat ? Cette action est irréversible et
              supprimera définitivement la fiche de la base de données.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <div className="flex items-center">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Suppression...
                </div>
              ) : (
                "Supprimer"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
