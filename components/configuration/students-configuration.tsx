"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Pencil, Trash2, Save, X, Search, Loader2 } from "lucide-react"
import { toast } from "@/components/ui/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { type Student, type School, StudentsAPI, SchoolsAPI } from "@/lib/api"

export function StudentsConfiguration() {
  const [students, setStudents] = useState<Student[]>([])
  const [schools, setSchools] = useState<School[]>([])
  const [newStudent, setNewStudent] = useState<Omit<Student, "id" | "created_at" | "updated_at">>({
    name: "",
    first_name: "",
    email: "",
    school_id: "",
  })
  const [editingStudent, setEditingStudent] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<Omit<Student, "id" | "created_at" | "updated_at">>({
    name: "",
    first_name: "",
    email: "",
    school_id: "",
  })
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [studentToDelete, setStudentToDelete] = useState<string | null>(null)

  // Charger les écoles et les étudiants au chargement du composant
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true)
        const [schoolsData, studentsData] = await Promise.all([SchoolsAPI.getAll(), StudentsAPI.getAll()])
        setSchools(schoolsData)
        setStudents(studentsData)
      } catch (error) {
        console.error("Erreur lors du chargement des données:", error)
        toast({
          title: "Erreur",
          description: "Impossible de charger les données. Veuillez réessayer.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  const handleAddStudent = async () => {
    if (!newStudent.name || !newStudent.first_name || !newStudent.email || !newStudent.school_id) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)
      const createdStudent = await StudentsAPI.create(newStudent)
      setStudents([...students, createdStudent])
      setNewStudent({ name: "", first_name: "", email: "", school_id: "" })

      toast({
        title: "Apprenti ajouté",
        description: `L'apprenti ${newStudent.first_name} ${newStudent.name} a été ajouté avec succès.`,
      })
    } catch (error: any) {
      console.error("Erreur lors de l'ajout de l'apprenti:", error)
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue lors de l'ajout de l'apprenti",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditClick = (student: Student) => {
    setEditingStudent(student.id)
    setEditForm({
      name: student.name,
      first_name: student.first_name,
      email: student.email,
      school_id: student.school_id,
    })
  }

  const handleSaveEdit = async (id: string) => {
    if (!editForm.name || !editForm.first_name || !editForm.email || !editForm.school_id) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)
      const updatedStudent = await StudentsAPI.update(id, editForm)

      setStudents(students.map((student) => (student.id === id ? updatedStudent : student)))
      setEditingStudent(null)

      toast({
        title: "Apprenti modifié",
        description: `L'apprenti a été modifié avec succès.`,
      })
    } catch (error: any) {
      console.error("Erreur lors de la modification de l'apprenti:", error)
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue lors de la modification de l'apprenti",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelEdit = () => {
    setEditingStudent(null)
  }

  const handleDeleteStudent = async (id: string) => {
    try {
      setIsSubmitting(true)
      setStudentToDelete(id)
      await StudentsAPI.delete(id)

      setStudents(students.filter((student) => student.id !== id))

      toast({
        title: "Apprenti supprimé",
        description: `L'apprenti a été supprimé avec succès.`,
      })
    } catch (error: any) {
      console.error("Erreur lors de la suppression de l'apprenti:", error)
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue lors de la suppression de l'apprenti",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
      setStudentToDelete(null)
    }
  }

  // Fonction pour obtenir le code de l'école à partir de son ID
  const getSchoolCode = (schoolId: string) => {
    const school = schools.find((s) => s.id === schoolId)
    return school ? school.code : "N/A"
  }

  // Filter students based on search term
  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getSchoolCode(student.school_id).toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Remplacer le return avec le nouveau contenu qui gère les états de chargement
  return (
    <>
      <CardHeader>
        <CardTitle>Gestion des apprentis</CardTitle>
        <CardDescription>Ajoutez, modifiez ou supprimez les apprentis disponibles pour les contrats.</CardDescription>
      </CardHeader>

      <CardContent>
        <div className="space-y-6">
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="studentName">Nom</Label>
                <Input
                  id="studentName"
                  placeholder="Nom"
                  value={newStudent.name}
                  onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="studentFirstName">Prénom</Label>
                <Input
                  id="studentFirstName"
                  placeholder="Prénom"
                  value={newStudent.first_name}
                  onChange={(e) => setNewStudent({ ...newStudent, first_name: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="studentEmail">Email</Label>
                <Input
                  id="studentEmail"
                  type="email"
                  placeholder="email@exemple.com"
                  value={newStudent.email}
                  onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="studentSchool">École</Label>
                <Select
                  value={newStudent.school_id}
                  onValueChange={(value) => setNewStudent({ ...newStudent, school_id: value })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="studentSchool">
                    <SelectValue placeholder="Sélectionner une école" />
                  </SelectTrigger>
                  <SelectContent>
                    {schools.map((school) => (
                      <SelectItem key={school.id} value={school.id}>
                        {school.name} ({school.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={handleAddStudent} className="w-full md:w-auto" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Ajout en cours...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" /> Ajouter un apprenti
                </>
              )}
            </Button>
          </div>

          <div className="relative w-full mb-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher un apprenti..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Prénom</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>École</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      <div className="flex justify-center items-center">
                        <Loader2 className="h-6 w-6 animate-spin mr-2" />
                        Chargement des apprentis...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredStudents.length > 0 ? (
                  filteredStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>
                        {editingStudent === student.id ? (
                          <Input
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            disabled={isSubmitting}
                          />
                        ) : (
                          student.name
                        )}
                      </TableCell>
                      <TableCell>
                        {editingStudent === student.id ? (
                          <Input
                            value={editForm.first_name}
                            onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                            disabled={isSubmitting}
                          />
                        ) : (
                          student.first_name
                        )}
                      </TableCell>
                      <TableCell>
                        {editingStudent === student.id ? (
                          <Input
                            value={editForm.email}
                            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                            disabled={isSubmitting}
                          />
                        ) : (
                          student.email
                        )}
                      </TableCell>
                      <TableCell>
                        {editingStudent === student.id ? (
                          <Select
                            value={editForm.school_id}
                            onValueChange={(value) => setEditForm({ ...editForm, school_id: value })}
                            disabled={isSubmitting}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {schools.map((school) => (
                                <SelectItem key={school.id} value={school.id}>
                                  {school.code}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          getSchoolCode(student.school_id)
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          {editingStudent === student.id ? (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleSaveEdit(student.id)}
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
                                onClick={() => handleEditClick(student)}
                                className="h-8 w-8 p-0"
                                disabled={isSubmitting}
                              >
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Modifier</span>
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteStudent(student.id)}
                                className="h-8 w-8 p-0 text-red-600"
                                disabled={isSubmitting}
                              >
                                {isSubmitting && studentToDelete === student.id ? (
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
                    <TableCell colSpan={5} className="h-24 text-center">
                      Aucun apprenti trouvé.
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
