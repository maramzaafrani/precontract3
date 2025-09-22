"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Pencil, Trash2, Save, X, Loader2 } from "lucide-react"
import { toast } from "@/components/ui/use-toast"
import { type School, SchoolsAPI } from "@/lib/api"

export function SchoolsConfiguration() {
  const [schools, setSchools] = useState<School[]>([])
  const [newSchool, setNewSchool] = useState<Omit<School, "id" | "created_at" | "updated_at">>({ name: "", code: "" })
  const [editingSchool, setEditingSchool] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<Omit<School, "id" | "created_at" | "updated_at">>({ name: "", code: "" })
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [schoolToDelete, setSchoolToDelete] = useState<string | null>(null)

  // Charger les écoles au chargement du composant
  useEffect(() => {
    const fetchSchools = async () => {
      try {
        setIsLoading(true)
        const data = await SchoolsAPI.getAll()
        setSchools(data)
      } catch (error) {
        console.error("Erreur lors du chargement des écoles:", error)
        toast({
          title: "Erreur",
          description: "Impossible de charger les écoles. Veuillez réessayer.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchSchools()
  }, [])

  const handleAddSchool = async () => {
    if (!newSchool.name || !newSchool.code) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)
      const createdSchool = await SchoolsAPI.create(newSchool)
      setSchools([...schools, createdSchool])
      setNewSchool({ name: "", code: "" })

      toast({
        title: "École ajoutée",
        description: `L'école ${newSchool.name} a été ajoutée avec succès.`,
      })
    } catch (error: any) {
      console.error("Erreur lors de l'ajout de l'école:", error)
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue lors de l'ajout de l'école",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditClick = (school: School) => {
    setEditingSchool(school.id)
    setEditForm({ name: school.name, code: school.code })
  }

  const handleSaveEdit = async (id: string) => {
    if (!editForm.name || !editForm.code) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)
      const updatedSchool = await SchoolsAPI.update(id, editForm)

      setSchools(schools.map((school) => (school.id === id ? updatedSchool : school)))
      setEditingSchool(null)

      toast({
        title: "École modifiée",
        description: `L'école a été modifiée avec succès.`,
      })
    } catch (error: any) {
      console.error("Erreur lors de la modification de l'école:", error)
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue lors de la modification de l'école",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelEdit = () => {
    setEditingSchool(null)
  }

  const handleDeleteSchool = async (id: string) => {
    try {
      setIsSubmitting(true)
      setSchoolToDelete(id)
      await SchoolsAPI.delete(id)

      setSchools(schools.filter((school) => school.id !== id))

      toast({
        title: "École supprimée",
        description: `L'école a été supprimée avec succès.`,
      })
    } catch (error: any) {
      console.error("Erreur lors de la suppression de l'école:", error)
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue lors de la suppression de l'école",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
      setSchoolToDelete(null)
    }
  }

  // Remplacer le return avec le nouveau contenu qui gère les états de chargement
  return (
    <>
      <CardHeader>
        <CardTitle>Gestion des écoles</CardTitle>
        <CardDescription>Ajoutez, modifiez ou supprimez les écoles disponibles pour les contrats.</CardDescription>
      </CardHeader>

      <CardContent>
        <div className="space-y-6">
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="schoolName">Nom de l'école</Label>
                <Input
                  id="schoolName"
                  placeholder="Nom de l'école"
                  value={newSchool.name}
                  onChange={(e) => setNewSchool({ ...newSchool, name: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="schoolCode">Code de l'école</Label>
                <Input
                  id="schoolCode"
                  placeholder="Code (ex: ADG)"
                  value={newSchool.code}
                  onChange={(e) => setNewSchool({ ...newSchool, code: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>
            </div>
            <Button onClick={handleAddSchool} className="w-full md:w-auto" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Ajout en cours...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" /> Ajouter une école
                </>
              )}
            </Button>
          </div>

          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead>Nom de l'école</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center">
                      <div className="flex justify-center items-center">
                        <Loader2 className="h-6 w-6 animate-spin mr-2" />
                        Chargement des écoles...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : schools.length > 0 ? (
                  schools.map((school) => (
                    <TableRow key={school.id}>
                      <TableCell>
                        {editingSchool === school.id ? (
                          <Input
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            disabled={isSubmitting}
                          />
                        ) : (
                          school.name
                        )}
                      </TableCell>
                      <TableCell>
                        {editingSchool === school.id ? (
                          <Input
                            value={editForm.code}
                            onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
                            disabled={isSubmitting}
                          />
                        ) : (
                          school.code
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          {editingSchool === school.id ? (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleSaveEdit(school.id)}
                                className="h-8 w-8 p-0 text-green-600"
                                disabled={isSubmitting}
                              >
                                {isSubmitting ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Save className="h-4 w-4" />
                                )}
                                <span className="sr-only">Enregistrer</span>
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleCancelEdit}
                                className="h-8 w-8 p-0 text-gray-600"
                                disabled={isSubmitting}
                              >
                                <X className="h-4 w-4" />
                                <span className="sr-only">Annuler</span>
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditClick(school)}
                                className="h-8 w-8 p-0"
                                disabled={isSubmitting}
                              >
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Modifier</span>
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteSchool(school.id)}
                                className="h-8 w-8 p-0 text-red-600"
                                disabled={isSubmitting}
                              >
                                {isSubmitting && schoolToDelete === school.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                                <span className="sr-only">Supprimer</span>
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center">
                      Aucune école trouvée.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </>
  )
}
