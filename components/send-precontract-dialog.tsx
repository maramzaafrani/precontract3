"use client"

import { useState, useEffect } from "react"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/use-toast"
import { Send, User, Building, Mail, Loader2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import {
  type Student,
  type School as SchoolType,
  SchoolsAPI,
  StudentsAPI,
  PreContractsAPI,
} from "@/lib/api"

const formSchema = z.object({
  student_id: z.string().min(1, "Veuillez sélectionner un étudiant"),
  company_email: z.string().email("Adresse email invalide"),
  company_name: z.string().min(1, "Veuillez entrer le nom de l'entreprise"),
})

type FormValues = z.infer<typeof formSchema>

interface SendPreContractDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate?: () => void // Callback to refresh parent data
}

export function SendPreContractDialog({
  open,
  onOpenChange,
  onCreate,
}: SendPreContractDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [students, setStudents] = useState<Student[]>([])
  const [schools, setSchools] = useState<SchoolType[]>([])
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      student_id: "",
      company_email: "",
      company_name: "",
    },
  })

  // Charge étudiants & écoles à l'ouverture
  useEffect(() => {
    if (!open) return
    setIsLoading(true)
    Promise.all([StudentsAPI.getAll(), SchoolsAPI.getAll()])
      .then(([s, sc]) => {
        setStudents(s)
        setSchools(sc)
      })
      .catch(() =>
        toast({
          title: "Erreur",
          description: "Impossible de charger les étudiants/écoles.",
          variant: "destructive",
        })
      )
      .finally(() => setIsLoading(false))
  }, [open, toast])

  // Met à jour selectedStudent quand student_id change
  useEffect(() => {
    const sub = form.watch((v) => {
      const stu = students.find((s) => s.id === v.student_id) || null
      setSelectedStudent(stu)
    })
    return () => sub.unsubscribe()
  }, [students, form])

  async function onSubmit(data: FormValues) {
    if (!selectedStudent) {
      return toast({
        title: "Erreur",
        description: "Sélectionnez un étudiant valide",
        variant: "destructive",
      })
    }
    setIsSubmitting(true)
    try {
      await PreContractsAPI.create({
        student_id: data.student_id,
        company_name: data.company_name,
        company_email: data.company_email,
        status: "draft",
        student_name: selectedStudent.name,
        student_first_name: selectedStudent.first_name,
        company_size: 0,
        electronic_signature: "",
        electronic_signature_date: ""
      })
      toast({
        title: "Fiche créée",
        description: `Pré-contrat pour ${selectedStudent.first_name} ${selectedStudent.name}`,
      })
      form.reset()
      
      // Notifier le parent pour rafraîchir la liste
      if (onCreate) {
        onCreate()
      }
      
      onOpenChange(false)
    } catch (err: any) {
      toast({
        title: "Erreur",
        description: err.message || "Impossible de créer la fiche",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStudentSchool = (studentId: string) => {
    const stu = students.find((s) => s.id === studentId)
    return schools.find((sc) => sc.id === stu?.school_id) ?? null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogDescription className="sr-only">
            Formulaire de création d'une nouvelle fiche de pré-contrat
          </DialogDescription>
          <DialogTitle className="text-xl flex items-center gap-2">
            <Send className="h-5 w-5" />
            Créer une pré-contrat
          </DialogTitle>
        </DialogHeader>

        <Card className="border-none shadow-none">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="animate-spin mr-2" />
                Chargement…
              </div>
            ) : (
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-5 py-4"
                >
                  <FormField
                    control={form.control}
                    name="student_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <User className="h-4 w-4" /> Étudiant
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="border-gray-300">
                              <SelectValue placeholder="Sélectionnez…" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {students.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.first_name} {s.name} —{" "}
                                {getStudentSchool(s.id)?.code ?? "N/A"}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {selectedStudent && (
                    <div className="bg-muted/30 p-3 rounded-md">
                      <h4 className="text-sm font-medium mb-2">
                        Infos étudiant
                      </h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>Nom: {selectedStudent.name}</div>
                        <div>Prénom: {selectedStudent.first_name}</div>
                        <div className="col-span-2">
                          Email: {selectedStudent.email}
                        </div>
                        <div className="col-span-2">
                          École: {getStudentSchool(selectedStudent.id)?.name}
                        </div>
                      </div>
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="company_email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Mail className="h-4 w-4" /> Email entreprise
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="contact@ex.com"
                            {...field}
                            className="border-gray-300"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="company_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Building className="h-4 w-4" /> Nom entreprise
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ex. Société X"
                            {...field}
                            className="border-gray-300"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <DialogFooter className="pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                      disabled={isSubmitting}
                    >
                      Annuler
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="animate-spin mr-2" /> Création…
                        </>
                      ) : (
                        <>
                          <Send className="mr-2" /> Créer
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  )
}
