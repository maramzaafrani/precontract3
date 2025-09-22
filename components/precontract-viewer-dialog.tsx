"use client"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Download, Save, FileText, Loader2 } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PreContractsAPI } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"

// Petite utilitaire classes
function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ")
}

interface PreContractViewerDialogProps {
  precontractId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave?: () => void // Callback to refresh parent data
}

export function PreContractViewerDialog({
  precontractId,
  open,
  onOpenChange,
  onSave,
}: PreContractViewerDialogProps) {
  const { toast } = useToast()
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<"form" | "preview">("form")
  const [precontract, setPrecontract] = useState<any>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [showValidation, setShowValidation] = useState(false)

  // ===========================
  // Chargement
  // ===========================
  useEffect(() => {
    const fetchPreContract = async () => {
      if (!open || !precontractId) return
      try {
        setIsLoading(true)
        // Reset validation state when opening dialog
        setShowValidation(false)
        setFieldErrors({})
        
        const data = await PreContractsAPI.getById(precontractId)
        setPrecontract(data || {})
      } catch (error) {
        console.error("Erreur chargement pré-contrat:", error)
        toast({
          title: "Erreur",
          description: "Impossible de charger la fiche de pré-contrat.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }
    fetchPreContract()
  }, [open, precontractId, toast])

  // ===========================
  // Helpers formulaire
  // ===========================
  const updateField = (field: string, value: any) =>
    setPrecontract((prev: any) => ({ ...prev, [field]: value }))

  // version qui “nettoie” un peu (trim)
  const handleChange = (field: string, value: any) => {
    setPrecontract((prev: any) => ({
      ...prev,
      [field]: typeof value === "string" ? value.trimStart() : value,
    }))
    // Validation en temps réel pour certains champs
    if (showValidation) {
      const newErrors = { ...fieldErrors }
      
      // Validation des emails
      if (field === "company_email" || field === "contact_email" || field === "master_email") {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (value && !emailRegex.test(value)) {
          newErrors[field] = "Format d'email invalide"
        } else {
          delete newErrors[field]
        }
      }
      
      // Validation des téléphones
      if (field === "contact_phone" || field === "master_phone" || field === "company_phone") {
        const phoneRegex = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/
        if (value && !phoneRegex.test(value.replace(/\s/g, ''))) {
          newErrors[field] = "Format de téléphone invalide (ex: 01 23 45 67 89)"
        } else {
          delete newErrors[field]
        }
      }
      
      // Validation du code postal
      if (field === "company_postal_code") {
        const postalCodeRegex = /^\d{5}$/
        if (value && !postalCodeRegex.test(value)) {
          newErrors[field] = "Code postal invalide (5 chiffres requis)"
        } else {
          delete newErrors[field]
        }
      }
      
      // Validation du SIRET
      if (field === "company_siret") {
        const siretRegex = /^\d{14}$/
        if (value && !siretRegex.test(value.replace(/\s/g, ''))) {
          newErrors[field] = "Numéro SIRET invalide (14 chiffres requis)"
        } else {
          delete newErrors[field]
        }
      }
      
      // Validation du NIR
      if (field === "master_nir") {
        const nirRegex = /^\d{15}$/
        if (value && !nirRegex.test(value.replace(/\s/g, ''))) {
          newErrors[field] = "Numéro NIR invalide (15 chiffres requis)"
        } else {
          delete newErrors[field]
        }
      }
      
      // Validation des champs numériques
      if (field === "weekly_duration") {
        if (value && (isNaN(Number(value)) || Number(value) <= 0)) {
          newErrors[field] = "Durée hebdomadaire invalide (nombre positif requis)"
        } else if (value && Number(value) > 40) {
          newErrors[field] = "La durée hebdomadaire ne peut pas dépasser 40 heures"
        } else {
          delete newErrors[field]
        }
      }
      
      if (field === "master_experience_years") {
        if (value && (isNaN(Number(value)) || Number(value) < 0)) {
          newErrors[field] = "Années d'expérience invalides (nombre positif requis)"
        } else if (value && Number(value) > 50) {
          newErrors[field] = "Le nombre d'années d'expérience ne peut pas dépasser 50 ans"
        } else {
          delete newErrors[field]
        }
      }
      
      if (field === "master_apprentice_count") {
        if (value && (isNaN(Number(value)) || Number(value) < 0)) {
          newErrors[field] = "Nombre d'apprentis invalide (nombre positif requis)"
        } else if (value && Number(value) > 10) {
          newErrors[field] = "Le nombre d'apprentis suivis ne peut pas dépasser 10"
        } else {
          delete newErrors[field]
        }
      }
      
      // Validation des noms et champs texte (pas de chiffres seuls)
      const textFields = [
        "student_name", "student_first_name", "contact_name", "contact_first_name",
        "master_name", "master_first_name", "company_legal_name", "company_commercial_name",
        "company_commercial_Activity", "company_legal_organisme", "company_address",
        "company_city", "company_Convention", "position", "training_name", "group",
        "master_position", "missions_short_term", "missions_medium_term", "missions_long_term"
      ]
      
      if (textFields.includes(field)) {
        if (value && /^\d+$/.test(value.trim())) {
          newErrors[field] = "Ce champ ne peut pas contenir uniquement des chiffres"
        } else if (value && value.trim().length < 2) {
          newErrors[field] = "Ce champ doit contenir au moins 2 caractères"
        } else {
          delete newErrors[field]
        }
      }
      
      setFieldErrors(newErrors)
    } else {
      // Clear error when user starts typing (if validation not active yet)
      if (fieldErrors[field]) {
        setFieldErrors(prev => ({ ...prev, [field]: "" }))
      }
    }
  }

  const REQUIRED_SECTIONS: Record<string, { id: string; label: string }[]> = {
    "Apprenti·e": [
      { id: "student_name", label: "NOM" },
      { id: "student_first_name", label: "Prénom" },
      // Note: student_birth_date, training_name, group, training_start_date, training_end_date 
      // are pre-filled by the counselor and not required for validation
    ],
    "Contrat": [
      { id: "position", label: "Poste occupé" },
      { id: "start_date", label: "Date d’exécution du contrat" },
      { id: "end_date", label: "Date de fin du contrat" },
      { id: "weekly_duration", label: "Durée hebdomadaire" },
    ],
    "Entreprise": [
      { id: "company_legal_name", label: "Raison sociale" },
      { id: "company_commercial_name", label: "Dénomination commerciale" },
      { id: "company_commercial_Activity", label: "Activité de l’entreprise" },
      { id: "company_legal_organisme", label: "Organisme de prévoyance" },
      { id: "company_address", label: "Adresse d’exécution" },
      { id: "company_postal_code", label: "Code postal" },
      { id: "company_city", label: "Ville" },
      { id: "company_email", label: "Email" },
      { id: "company_Convention", label: "Convention collective" },
      { id: "company_siret", label: "N° de SIRET" },
      { id: "company_naf_code", label: "Code NAF" },
      { id: "company_idcc_code", label: "Code IDCC" },
      { id: "company_retirement_fund", label: "Caisse de retraite" },
      { id: "employer_type", label: "Type d’employeur" },
      // Note: training_opco_coverage (OPCO) might be optional or pre-filled
    ],
    "Contacts": [
      { id: "contact_name", label: "Responsable — NOM" },
      { id: "contact_first_name", label: "Responsable — Prénom" },
      { id: "contact_phone", label: "Responsable — Téléphone" },
      { id: "contact_email", label: "Responsable — Email" },

      { id: "master_name", label: "Maître — NOM" },
      { id: "master_first_name", label: "Maître — Prénom" },
      { id: "master_phone", label: "Maître — Téléphone" },
      { id: "master_position", label: "Maître — Emploi" },
      { id: "master_email", label: "Maître — Email" },
      { id: "master_experience_years", label: "Maître — Années d’expérience" },
      { id: "master_apprentice_count", label: "Maître — # apprentis suivis" },
      { id: "master_nir", label: "Maître — NIR" },
      { id: "master_has_permit", label: "Maître — Permis de former" },
    ],
    "Missions": [
      { id: "missions_short_term", label: "Missions — Court terme" },
      { id: "missions_medium_term", label: "Missions — Moyen terme" },
      { id: "missions_long_term", label: "Missions — Long terme" },
      { id: "remote_work_possible", label: "Télétravail — Oui/Non" },
    ],
  }

  const isFieldEmpty = (id: string) => {
    const v = precontract?.[id as keyof typeof precontract]
    if (id === "remote_work_possible" || id === "master_has_permit") {
      return typeof v !== "boolean"
    }
    return v === undefined || v === null || v === ""
  }

  const missingBySection = useMemo(() => {
    const result: Record<string, { id: string; label: string }[]> = {}
    for (const [section, fields] of Object.entries(REQUIRED_SECTIONS)) {
      result[section] = fields.filter(({ id }) => isFieldEmpty(id))
    }
    return result
  }, [precontract]) // eslint-disable-line react-hooks/exhaustive-deps

  const totalMissing = useMemo(
    () => Object.values(missingBySection).reduce((n, arr) => n + arr.length, 0),
    [missingBySection]
  )

  const scrollToField = (id: string) => {
    const el = document.getElementById(`field-${id}`)
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" })
  }

  const markIfMissing = (id: string, base = "mt-1 w-full") =>
    cx(
      base, 
      (isFieldEmpty(id) || (showValidation && fieldErrors[id])) && "border-red-500 focus-visible:ring-red-500"
    )

  // Helper pour afficher les erreurs de validation
  const renderFieldError = (fieldId: string) => {
    if (!showValidation || !fieldErrors[fieldId]) return null
    return <p className="text-xs text-red-600 mt-1">{fieldErrors[fieldId]}</p>
  }

  // ===========================
  // Validation des champs
  // ===========================
  const validateFields = () => {
    const errors: Record<string, string> = {}
    
    // Validation des champs requis
    Object.entries(REQUIRED_SECTIONS).forEach(([section, fields]) => {
      fields.forEach(({ id, label }) => {
        const value = precontract?.[id]
        if (!value || (typeof value === "string" && value.trim() === "")) {
          errors[id] = `Le champ "${label}" est obligatoire`
        }
      })
    })
    
    // Validation spécifique pour les champs de type boolean
    if (precontract?.master_has_permit === undefined) {
      errors.master_has_permit = "Veuillez indiquer si le maître a un permis de former"
    }
    if (precontract?.remote_work_possible === undefined) {
      errors.remote_work_possible = "Veuillez indiquer si le télétravail est possible"
    }
    
    // ===========================
    // VALIDATION DES DONNÉES INCORRECTES
    // ===========================
    
    // Validation des emails
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (precontract?.company_email && !emailRegex.test(precontract.company_email)) {
      errors.company_email = "Format d'email invalide"
    }
    if (precontract?.contact_email && !emailRegex.test(precontract.contact_email)) {
      errors.contact_email = "Format d'email invalide"
    }
    if (precontract?.master_email && !emailRegex.test(precontract.master_email)) {
      errors.master_email = "Format d'email invalide"
    }
    
    // Validation des numéros de téléphone (format français)
    const phoneRegex = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/
    if (precontract?.contact_phone && !phoneRegex.test(precontract.contact_phone.replace(/\s/g, ''))) {
      errors.contact_phone = "Format de téléphone invalide (ex: 01 23 45 67 89)"
    }
    if (precontract?.master_phone && !phoneRegex.test(precontract.master_phone.replace(/\s/g, ''))) {
      errors.master_phone = "Format de téléphone invalide (ex: 01 23 45 67 89)"
    }
    if (precontract?.company_phone && !phoneRegex.test(precontract.company_phone.replace(/\s/g, ''))) {
      errors.company_phone = "Format de téléphone invalide (ex: 01 23 45 67 89)"
    }
    
    // Validation des codes postaux (5 chiffres)
    const postalCodeRegex = /^\d{5}$/
    if (precontract?.company_postal_code && !postalCodeRegex.test(precontract.company_postal_code)) {
      errors.company_postal_code = "Code postal invalide (5 chiffres requis)"
    }
    
    // Validation du numéro SIRET (14 chiffres)
    const siretRegex = /^\d{14}$/
    if (precontract?.company_siret && !siretRegex.test(precontract.company_siret.replace(/\s/g, ''))) {
      errors.company_siret = "Numéro SIRET invalide (14 chiffres requis)"
    }
    
    // Validation du NIR (15 chiffres)
    const nirRegex = /^\d{15}$/
    if (precontract?.master_nir && !nirRegex.test(precontract.master_nir.replace(/\s/g, ''))) {
      errors.master_nir = "Numéro NIR invalide (15 chiffres requis)"
    }
    
    // Validation des champs numériques
    if (precontract?.weekly_duration && (isNaN(Number(precontract.weekly_duration)) || Number(precontract.weekly_duration) <= 0)) {
      errors.weekly_duration = "Durée hebdomadaire invalide (nombre positif requis)"
    }
    if (precontract?.master_experience_years && (isNaN(Number(precontract.master_experience_years)) || Number(precontract.master_experience_years) < 0)) {
      errors.master_experience_years = "Années d'expérience invalides (nombre positif requis)"
    }
    if (precontract?.master_apprentice_count && (isNaN(Number(precontract.master_apprentice_count)) || Number(precontract.master_apprentice_count) < 0)) {
      errors.master_apprentice_count = "Nombre d'apprentis invalide (nombre positif requis)"
    }
    
    // Validation des noms (pas de chiffres seuls et longueur minimale)
    const nameFields = [
      { id: "student_name", label: "NOM" },
      { id: "student_first_name", label: "Prénom" },
      { id: "contact_name", label: "Responsable — NOM" },
      { id: "contact_first_name", label: "Responsable — Prénom" },
      { id: "master_name", label: "Maître — NOM" },
      { id: "master_first_name", label: "Maître — Prénom" }
    ]
    
    nameFields.forEach(({ id, label }) => {
      const value = precontract?.[id]
      if (value && value.trim()) {
        if (/^\d+$/.test(value.trim())) {
          errors[id] = `Le champ "${label}" ne peut pas contenir uniquement des chiffres`
        } else if (value.trim().length < 2) {
          errors[id] = `Le champ "${label}" doit contenir au moins 2 caractères`
        }
      }
    })
    
    // Validation des champs texte de l'entreprise (pas de chiffres seuls)
    const companyTextFields = [
      { id: "company_legal_name", label: "Raison sociale" },
      { id: "company_commercial_name", label: "Dénomination commerciale" },
      { id: "company_commercial_Activity", label: "Activité de l'entreprise" },
      { id: "company_legal_organisme", label: "Organisme de prévoyance" },
      { id: "company_address", label: "Adresse d'exécution" },
      { id: "company_city", label: "Ville" },
      { id: "company_Convention", label: "Convention collective" },
      { id: "position", label: "Poste occupé" },
      { id: "training_name", label: "Formation préparée" },
      { id: "group", label: "Groupe" },
      { id: "master_position", label: "Maître — Emploi" },
      { id: "missions_short_term", label: "Missions — Court terme" },
      { id: "missions_medium_term", label: "Missions — Moyen terme" },
      { id: "missions_long_term", label: "Missions — Long terme" }
    ]
    
    companyTextFields.forEach(({ id, label }) => {
      const value = precontract?.[id]
      if (value && value.trim()) {
        if (/^\d+$/.test(value.trim())) {
          errors[id] = `Le champ "${label}" ne peut pas contenir uniquement des chiffres`
        } else if (value.trim().length < 2) {
          errors[id] = `Le champ "${label}" doit contenir au moins 2 caractères`
        }
      }
    })
    
    // Validation des dates
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    if (precontract?.student_birth_date) {
      const birthDate = new Date(precontract.student_birth_date)
      
      // Vérifier que la date de naissance n'est pas dans le futur
      if (birthDate > today) {
        errors.student_birth_date = "La date de naissance ne peut pas être dans le futur"
      } else {
        let age = today.getFullYear() - birthDate.getFullYear()
        // Ajuster l'âge si l'anniversaire n'est pas encore passé cette année
        const monthDiff = today.getMonth() - birthDate.getMonth()
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--
        }
        
        if (age < 16) {
          errors.student_birth_date = "L'apprenti doit avoir au moins 16 ans"
        } else if (age > 65) {
          errors.student_birth_date = "L'apprenti ne peut pas avoir plus de 65 ans"
        }
      }
    }
    
    // Validation des dates de formation (ne peuvent pas être dans le passé)
    if (precontract?.training_start_date) {
      const trainingStart = new Date(precontract.training_start_date)
      if (trainingStart < today) {
        errors.training_start_date = "La date de début de formation ne peut pas être dans le passé"
      }
    }
    
    if (precontract?.training_end_date) {
      const trainingEnd = new Date(precontract.training_end_date)
      if (trainingEnd < today) {
        errors.training_end_date = "La date de fin de formation ne peut pas être dans le passé"
      }
    }
    
    // Validation des dates de contrat (ne peuvent pas être dans le passé)
    if (precontract?.start_date) {
      const contractStart = new Date(precontract.start_date)
      if (contractStart < today) {
        errors.start_date = "La date de début du contrat ne peut pas être dans le passé"
      }
    }
    
    if (precontract?.end_date) {
      const contractEnd = new Date(precontract.end_date)
      if (contractEnd < today) {
        errors.end_date = "La date de fin du contrat ne peut pas être dans le passé"
      }
    }
    
    if (precontract?.training_start_date && precontract?.training_end_date) {
      const startDate = new Date(precontract.training_start_date)
      const endDate = new Date(precontract.training_end_date)
      if (startDate >= endDate) {
        errors.training_end_date = "La date de fin doit être postérieure à la date de début"
      }
    }
    
    if (precontract?.start_date && precontract?.end_date) {
      const startDate = new Date(precontract.start_date)
      const endDate = new Date(precontract.end_date)
      if (startDate >= endDate) {
        errors.end_date = "La date de fin du contrat doit être postérieure à la date de début"
      }
    }
    
    // Validation de la cohérence entre dates de formation et contrat
    if (precontract?.training_start_date && precontract?.start_date) {
      const trainingStart = new Date(precontract.training_start_date)
      const contractStart = new Date(precontract.start_date)
      const diffDays = Math.abs((contractStart.getTime() - trainingStart.getTime()) / (1000 * 60 * 60 * 24))
      if (diffDays > 30) {
        errors.start_date = "La date de début du contrat doit être proche de la date de début de formation (±30 jours)"
      }
    }
    
    // Validation logique des champs numériques
    if (precontract?.weekly_duration && Number(precontract.weekly_duration) > 40) {
      errors.weekly_duration = "La durée hebdomadaire ne peut pas dépasser 40 heures"
    }
    
    if (precontract?.master_experience_years && Number(precontract.master_experience_years) > 50) {
      errors.master_experience_years = "Le nombre d'années d'expérience ne peut pas dépasser 50 ans"
    }
    
    if (precontract?.master_apprentice_count && Number(precontract.master_apprentice_count) > 10) {
      errors.master_apprentice_count = "Le nombre d'apprentis suivis ne peut pas dépasser 10"
    }
    
    // Validation des codes postaux français (commencent par 0-9)
    if (precontract?.company_postal_code && !/^[0-9]{5}$/.test(precontract.company_postal_code)) {
      errors.company_postal_code = "Code postal invalide (5 chiffres requis)"
    }
    
    // Validation des numéros de téléphone (doivent commencer par 0)
    const phoneFields = ["contact_phone", "master_phone", "company_phone"]
    phoneFields.forEach(field => {
      const value = precontract?.[field]
      if (value && !value.replace(/\s/g, '').startsWith('0')) {
        errors[field] = "Le numéro de téléphone doit commencer par 0"
      }
    })
    
    // Validation des emails (doivent contenir @ et un domaine)
    const emailFields = ["company_email", "contact_email", "master_email"]
    emailFields.forEach(field => {
      const value = precontract?.[field]
      if (value && (!value.includes('@') || !value.includes('.') || value.split('@')[1]?.split('.').length < 2)) {
        errors[field] = "Format d'email invalide (ex: nom@domaine.com)"
      }
    })
    
    return errors
  }

  // ===========================
  // Sauvegarde
  // ===========================
  const handleSave = async () => {
    if (!precontractId) return
    
    // Activer l'affichage des erreurs
    setShowValidation(true)
    
    // Valider tous les champs
    const errors = validateFields()
    setFieldErrors(errors)
    
    // S'il y a des erreurs, ne pas sauvegarder
    if (Object.keys(errors).length > 0) {
      toast({
        title: "❌ Données incorrectes",
        description: "Veuillez corriger les erreurs dans le formulaire avant de sauvegarder.",
        variant: "destructive",
      })
      return
    }
    
    setIsSaving(true)
    try {
      // Normalize data before saving
      const dataToSave = {
        ...precontract,
        weekly_duration: "35",
        // Ensure fields match backend model types
        master_nir: precontract.master_nir ? String(precontract.master_nir) : undefined,
        master_experience_years: precontract.master_experience_years ? String(precontract.master_experience_years) : undefined,
        master_apprentice_count: precontract.master_apprentice_count ? Number(precontract.master_apprentice_count) : undefined,
        // Ensure boolean fields are properly typed
        master_has_permit: typeof precontract.master_has_permit === 'boolean' ? precontract.master_has_permit : undefined,
        remote_work_possible: typeof precontract.remote_work_possible === 'boolean' ? precontract.remote_work_possible : undefined,
            // Ensure other fields are properly typed
    company_size: precontract.company_size ? Number(precontract.company_size) : undefined,
    training_cost: precontract.training_cost ? Number(precontract.training_cost) : undefined,
    training_opco_coverage: precontract.training_opco_coverage ? Number(precontract.training_opco_coverage) : undefined,
    opco_mandate: precontract.opco_mandate || undefined,
      }
      
          const response = await PreContractsAPI.update(precontractId, dataToSave)
      if (activeTab === "preview") {
        // mettre à jour l'aperçu côté API si besoin
        await PreContractsAPI.updatePreview?.(precontractId, { preview: "Aperçu mis à jour" })
      }
              toast({
          title: "✅ Fiche sauvegardée",
          description: "La fiche de pré-contrat a été sauvegardée avec succès.",
        })
      
              // Recharger les données après sauvegarde pour s'assurer qu'elles sont à jour
        try {
          const updatedData = await PreContractsAPI.getById(precontractId)
          setPrecontract(updatedData || {})
        } catch (error) {
        console.error("Erreur rechargement après sauvegarde:", error)
      }
      
      // Notifier le parent pour rafraîchir la liste
      if (onSave) {
        onSave()
      }
      
      // Ne pas fermer le dialog automatiquement, laisser l'utilisateur le fermer
      // onOpenChange(false)
    } catch (error: any) {
      console.error("Erreur sauvegarde :", error)
      toast({
        title: "❌ Erreur lors de la sauvegarde",
        description: error?.message || "Échec de la sauvegarde. Veuillez réessayer.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  // ===========================
  // PDF (html2pdf)
  // ===========================
  const handleDownload = async () => {
    // S’assurer d’être sur l’onglet Aperçu et laisser le temps au DOM de se peindre
    setActiveTab("preview")
    await new Promise((r) => setTimeout(r, 80))

    const previewElement = document.querySelector('[data-tab-content="preview"] .bg-white') as HTMLElement | null
    if (!previewElement) {
      toast({
        title: "Erreur",
        description: "Impossible de générer le PDF. Ouvrez d'abord l'onglet « Aperçu PDF ».",
        variant: "destructive",
      })
      return
    }

    const html2pdfLib = (await import("html2pdf.js")).default as any
    const options = {
      margin: 10,
      filename: `fiche-precontrat-${precontractId}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    }

    toast({ title: "Génération du PDF…", description: "Veuillez patienter." })
    try {
      await html2pdfLib().from(previewElement).set(options).save()
      toast({ title: "PDF généré", description: "Le téléchargement a démarré." })
    } catch (err) {
      console.error("Erreur html2pdf:", err)
      toast({
        title: "Erreur",
        description: "La génération du PDF a échoué.",
        variant: "destructive",
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="p-6 border-b sticky top-0 bg-background z-10">
          <DialogDescription className="sr-only">
            Formulaire de modification de la fiche de pré-contrat
          </DialogDescription>
          <DialogTitle className="flex justify-between items-center">
            <div className="flex items-center">
              <FileText className="h-5 w-5 mr-2 text-primary" />
              <span>Fiche de pré-contrat {precontractId}</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Télécharger
              </Button>
              <Button 
                size="sm" 
                onClick={handleSave} 
                disabled={isSaving}
                variant={showValidation && Object.keys(fieldErrors).length > 0 ? "outline" : "default"}
                title={showValidation && Object.keys(fieldErrors).length > 0 
                  ? `${Object.keys(fieldErrors).length} erreur(s) à corriger` 
                  : "Sauvegarder la fiche"
                }
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sauvegarde…
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {showValidation && Object.keys(fieldErrors).length > 0 
                      ? `Corriger (${Object.keys(fieldErrors).length})` 
                      : "Sauvegarder"
                    }
                  </>
                )}
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "form" | "preview")} className="w-full">
          <div className="px-6 border-b sticky top-[73px] bg-background z-10">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="form" className="flex-1 max-w-[200px]">Formulaire</TabsTrigger>
              <TabsTrigger value="preview" className="flex-1 max-w-[200px]">Aperçu PDF</TabsTrigger>
            </TabsList>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center p-12">
              <Loader2 className="h-8 w-8 animate-spin mr-2" />
              <span>Chargement de la fiche de pré-contrat…</span>
            </div>
          ) : (
            <>
              {/* =========================== ONGLET FORM =========================== */}
              <TabsContent value="form" className="p-6 space-y-6" data-tab-content="form">
                {/* En-tête */}
                <div className="text-center">
                  <h2 className="font-bold text-xl">FICHE DE PRÉ-CONTRAT</h2>
                  <p className="text-sm text-muted-foreground">Préalable à l'embauche d'un·e apprenti·e</p>
                </div>

                {/* Panneau Champs manquants */}
                <Card className={cx(totalMissing ? "border-red-500/40" : "")}>
                  <CardHeader className="py-4">
                    <CardTitle className="text-base flex items-center justify-between">
                      <span>Champs manquants</span>
                      <span
                        className={cx(
                          "text-xs px-2 py-1 rounded-full",
                          totalMissing ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                        )}
                      >
                        {totalMissing ? `${totalMissing} à compléter` : "Tout est complet"}
                      </span>
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Cliquez sur un élément pour aller directement au champ correspondant.
                    </CardDescription>
                  </CardHeader>
                  {totalMissing ? (
                    <CardContent className="space-y-3">
                      {Object.entries(missingBySection).map(([section, items]) =>
                        items.length ? (
                          <div key={section}>
                            <p className="text-xs font-semibold text-slate-600 mb-2">{section}</p>
                            <div className="flex flex-wrap gap-2">
                              {items.map(({ id, label }) => (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => scrollToField(id)}
                                  className="text-xs px-2 py-1 rounded-full border border-red-300 text-red-700 hover:bg-red-50"
                                  title={`Aller à ${label}`}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : null
                      )}
                    </CardContent>
                  ) : (
                    <CardContent className="text-sm text-emerald-700">Tous les champs requis sont complétés. 🎉</CardContent>
                  )}
                </Card>

                {/* ===== Apprenti ===== */}
                <Card>
                  <CardHeader className="bg-muted/30">
                    <CardTitle className="text-base">Informations de l'apprenti·e</CardTitle>
                    <CardDescription>Ces informations ont été pré-remplies par le conseiller.</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div id="field-student_name">
                        <Label className="text-xs font-medium">
                          NOM <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("student_name")} value={precontract?.student_name || ""} onChange={(e) => updateField("student_name", e.target.value)} />
                        {showValidation && fieldErrors.student_name && (
                          <p className="text-xs text-red-600 mt-1">{fieldErrors.student_name}</p>
                        )}
                      </div>
                      <div id="field-student_first_name">
                        <Label className="text-xs font-medium">
                          Prénom <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("student_first_name")} value={precontract?.student_first_name || ""} onChange={(e) => updateField("student_first_name", e.target.value)} />
                        {renderFieldError("student_first_name")}
                      </div>
                      <div id="field-student_birth_date">
                        <Label className="text-xs font-medium">
                          Date de naissance <span className="text-destructive">*</span>
                        </Label>
                        <Input type="date" className={markIfMissing("student_birth_date")} value={precontract?.student_birth_date || ""} onChange={(e) => updateField("student_birth_date", e.target.value)} />
                        {renderFieldError("student_birth_date")}
                      </div>
                      <div id="field-training_name">
                        <Label className="text-xs font-medium">
                          Formation préparée <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("training_name")} value={precontract?.training_name || ""} onChange={(e) => updateField("training_name", e.target.value)} />
                        {renderFieldError("training_name")}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div id="field-group">
                        <Label className="text-xs font-medium">
                          Groupe <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("group")} value={precontract?.group || ""} onChange={(e) => updateField("group", e.target.value)} />
                        {renderFieldError("group")}
                      </div>
                      <div id="field-training_start_date">
                        <Label className="text-xs font-medium">
                          Date de début de la formation <span className="text-destructive">*</span>
                        </Label>
                        <Input type="date" className={markIfMissing("training_start_date")} value={precontract?.training_start_date || ""} onChange={(e) => updateField("training_start_date", e.target.value)} />
                        {renderFieldError("training_start_date")}
                      </div>
                      <div id="field-training_end_date">
                        <Label className="text-xs font-medium">
                          Date de fin de la formation <span className="text-destructive">*</span>
                        </Label>
                        <Input type="date" className={markIfMissing("training_end_date")} value={precontract?.training_end_date || ""} onChange={(e) => updateField("training_end_date", e.target.value)} />
                        {renderFieldError("training_end_date")}
                      </div>
                      <div />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-6">
                      <label className="flex items-center gap-2">
                        <input id="previous_contract" type="checkbox" checked={!!precontract?.previous_contract} onChange={(e) => updateField("previous_contract", e.target.checked)} />
                        <span className="text-sm">En contrat d’apprentissage avant</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input id="rqth" type="checkbox" checked={!!precontract?.rqth} onChange={(e) => updateField("rqth", e.target.checked)} />
                        <span className="text-sm">RQTH</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input id="high_level_athlete" type="checkbox" checked={!!precontract?.high_level_athlete} onChange={(e) => updateField("high_level_athlete", e.target.checked)} />
                        <span className="text-sm">Sportif·ve de haut niveau</span>
                      </label>
                    </div>
                  </CardContent>
                </Card>

                {/* ===== Contrat ===== */}
                <Card>
                  <CardHeader className="bg-primary/5">
                    <CardTitle className="text-base">À REMPLIR PAR L'ENTREPRISE D'ACCUEIL — Le contrat</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-position">
                        <Label className="text-xs">
                          Poste occupé <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("position")} value={precontract?.position || ""} onChange={(e) => updateField("position", e.target.value)} />
                        {renderFieldError("position")}
                      </div>
                      <div id="field-start_date">
                        <Label className="text-xs">
                          Date d’exécution du contrat <span className="text-destructive">*</span>
                        </Label>
                        <Input type="date" className={markIfMissing("start_date")} value={precontract?.start_date || ""} onChange={(e) => updateField("start_date", e.target.value)} />
                        {renderFieldError("start_date")}
                      </div>
                      <div id="field-end_date">
                        <Label className="text-xs">
                          Date de fin du contrat <span className="text-destructive">*</span>
                        </Label>
                        <Input type="date" className={markIfMissing("end_date")} value={precontract?.end_date || ""} onChange={(e) => updateField("end_date", e.target.value)} />
                        {renderFieldError("end_date")}
                      </div>
                      <div id="field-weekly_duration">
                        <Label className="text-xs">
                          Durée hebdomadaire <span className="text-destructive">*</span>
                        </Label>
                        <Input type="number" className={markIfMissing("weekly_duration")} value={precontract?.weekly_duration || ""} onChange={(e) => updateField("weekly_duration", e.target.value)} />
                        {renderFieldError("weekly_duration")}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* ===== Salaire ===== */}
                <Card>
                  <CardHeader className="bg-muted/20">
                    <CardTitle className="text-base">Salaire mensuel à l'embauche</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {["1", "2"].map((year) => (
                        <div key={year} className="border rounded-md p-3">
                          <Label className="text-xs font-medium">{year}ʳᵉ année</Label>
                          <Input
                            placeholder="Base de calcul en %"
                            type="number"
                            className="mt-2"
                            value={precontract?.[`salary_year${year}_percent`] || ""}
                            onChange={(e) => updateField(`salary_year${year}_percent`, e.target.value)}
                          />
                          <Input
                            placeholder="Montant brut (€)"
                            type="number"
                            className="mt-2"
                            value={precontract?.[`salary_year${year}_amount`] || ""}
                            onChange={(e) => updateField(`salary_year${year}_amount`, e.target.value)}
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* ===== Entreprise ===== */}
                <Card>
                  <CardHeader className="bg-muted/30">
                    <CardTitle className="text-base">L’entreprise</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-company_legal_name">
                        <Label className="text-xs">
                          Raison sociale <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_legal_name")} value={precontract?.company_legal_name || ""} onChange={(e) => handleChange("company_legal_name", e.target.value)} />
                        {renderFieldError("company_legal_name")}
                      </div>
                      <div id="field-company_commercial_Activity">
                        <Label className="text-xs">
                          Activité de l’entreprise <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_commercial_Activity")} value={precontract?.company_commercial_Activity || ""} onChange={(e) => handleChange("company_commercial_Activity", e.target.value)} />
                        {renderFieldError("company_commercial_Activity")}
                      </div>
                      <div id="field-company_commercial_name">
                        <Label className="text-xs">
                          Dénomination commerciale <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_commercial_name")} value={precontract?.company_commercial_name || ""} onChange={(e) => handleChange("company_commercial_name", e.target.value)} />
                        {renderFieldError("company_commercial_name")}
                      </div>
                      <div id="field-company_legal_organisme">
                        <Label className="text-xs">
                          Organisme de prévoyance <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_legal_organisme")} value={precontract?.company_legal_organisme || ""} onChange={(e) => handleChange("company_legal_organisme", e.target.value)} />
                        {renderFieldError("company_legal_organisme")}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-company_address">
                        <Label className="text-xs">
                          Adresse d’exécution du contrat <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_address")} value={precontract?.company_address || ""} onChange={(e) => handleChange("company_address", e.target.value)} />
                        {renderFieldError("company_address")}
                      </div>
                      <div id="field-company_phone">
                        <Label className="text-xs">Téléphone</Label>
                        <Input className={markIfMissing("company_phone")} value={precontract?.company_phone || ""} onChange={(e) => handleChange("company_phone", e.target.value)} />
                        {renderFieldError("company_phone")}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-company_postal_code">
                        <Label className="text-xs">
                          Code postal <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_postal_code")} value={precontract?.company_postal_code || ""} onChange={(e) => handleChange("company_postal_code", e.target.value)} />
                        {renderFieldError("company_postal_code")}
                      </div>
                      <div id="field-company_city">
                        <Label className="text-xs">
                          Ville <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_city")} value={precontract?.company_city || ""} onChange={(e) => handleChange("company_city", e.target.value)} />
                        {renderFieldError("company_city")}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-company_email">
                        <Label className="text-xs">
                          Email <span className="text-destructive">*</span>
                        </Label>
                        <Input type="email" className={markIfMissing("company_email")} value={precontract?.company_email || ""} onChange={(e) => handleChange("company_email", e.target.value)} />
                        {renderFieldError("company_email")}
                      </div>
                      <div id="field-company_Convention">
                        <Label className="text-xs">
                          Convention collective <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_Convention")} value={precontract?.company_Convention || ""} onChange={(e) => handleChange("company_Convention", e.target.value)} />
                        {renderFieldError("company_Convention")}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-company_siret">
                        <Label className="text-xs">
                          N° de SIRET <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_siret")} value={precontract?.company_siret || ""} onChange={(e) => handleChange("company_siret", e.target.value)} />
                        {renderFieldError("company_siret")}
                      </div>
                      <div id="field-company_naf_code">
                        <Label className="text-xs">
                          Code NAF <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_naf_code")} value={precontract?.company_naf_code || ""} onChange={(e) => handleChange("company_naf_code", e.target.value)} />
                        {renderFieldError("company_naf_code")}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-company_idcc_code">
                        <Label className="text-xs">
                          Code IDCC <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_idcc_code")} value={precontract?.company_idcc_code || ""} onChange={(e) => handleChange("company_idcc_code", e.target.value)} />
                        {renderFieldError("company_idcc_code")}
                      </div>
                      <div id="field-company_retirement_fund">
                        <Label className="text-xs">
                          Caisse de retraite complémentaire <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("company_retirement_fund")} value={precontract?.company_retirement_fund || ""} onChange={(e) => handleChange("company_retirement_fund", e.target.value)} />
                        {renderFieldError("company_retirement_fund")}
                      </div>
                    </div>

                    <div id="field-employer_type">
                      <Label className="text-xs">
                        Type d’employeur <span className="text-destructive">*</span>
                      </Label>
                      <div className={cx("flex items-center gap-6 mt-1 p-2 rounded-md", (isFieldEmpty("employer_type") || (showValidation && fieldErrors.employer_type)) && "ring-1 ring-red-500")}>
                        {["Privé", "Public", "Autre"].map((opt) => (
                          <label key={opt} className="flex items-center gap-2">
                            <input type="radio" name="employer_type" value={opt} checked={precontract?.employer_type === opt} onChange={(e) => handleChange("employer_type", e.target.value)} />
                            <span className="text-sm">{opt}</span>
                          </label>
                        ))}
                      </div>
                      {renderFieldError("employer_type")}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-opco_mandate">
                        <Label className="text-xs">
                          De quel opérateur votre entreprise dépend-elle (OPCO) ? <span className="text-destructive">*</span>
                        </Label>
                        <Input className={markIfMissing("opco_mandate")} value={precontract?.opco_mandate ?? ""} onChange={(e) => handleChange("opco_mandate", e.target.value)} />
                        {renderFieldError("opco_mandate")}
                      </div>
                      <div id="field-training_opco_coverage">
                        <Label className="text-xs">
                          Prise en charge OPCO (%) <span className="text-destructive">*</span>
                        </Label>
                        <Input type="number" className={markIfMissing("training_opco_coverage")} value={precontract?.training_opco_coverage ?? ""} onChange={(e) => handleChange("training_opco_coverage", e.target.value)} />
                        {renderFieldError("training_opco_coverage")}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-company_head_office_address">
                        <Label className="text-xs">Adresse siège social (si diff.)</Label>
                        <Input className="mt-1 w-full" value={precontract?.company_head_office_address || ""} onChange={(e) => updateField("company_head_office_address", e.target.value)} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div id="field-company_head_office_postal_code">
                        <Label className="text-xs">Code postal siège social</Label>
                        <Input className="mt-1 w-full" value={precontract?.company_head_office_postal_code || ""} onChange={(e) => updateField("company_head_office_postal_code", e.target.value)} />
                      </div>
                      <div id="field-company_head_office_city">
                        <Label className="text-xs">Ville siège social</Label>
                        <Input className="mt-1 w-full" value={precontract?.company_head_office_city || ""} onChange={(e) => updateField("company_head_office_city", e.target.value)} />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* ===== Contacts ===== */}
                <Card>
                  <CardHeader className="bg-primary/5">
                    <CardTitle className="text-base">Contacts (Entreprise • Maître d’apprentissage • RH/Comptable)</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-8">
                    {/* Responsable */}
                    <div>
                      <h4 className="font-medium text-sm text-primary mb-3">Responsable entreprise</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                          { id: "contact_name", label: "NOM" },
                          { id: "contact_first_name", label: "Prénom" },
                          { id: "contact_phone", label: "Téléphone" },
                          { id: "contact_email", label: "Email" },
                        ].map((f) => (
                          <div id={`field-${f.id}`} key={f.id}>
                            <Label className="text-xs">
                              {f.label} <span className="text-destructive">*</span>
                            </Label>
                            <Input className={markIfMissing(f.id)} value={precontract?.[f.id] || ""} onChange={(e) => handleChange(f.id, e.target.value)} />
                            {renderFieldError(f.id)}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Maître d’apprentissage */}
                    <div>
                      <h4 className="font-medium text-sm text-primary mb-3">Maître d’apprentissage</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                          { id: "master_name", label: "NOM" },
                          { id: "master_first_name", label: "Prénom" },
                          { id: "master_phone", label: "Téléphone" },
                          { id: "master_position", label: "Emploi occupé" },
                          { id: "master_email", label: "Email", type: "email" },
                          { id: "master_experience_years", label: "Années d'expérience", type: "number" },
                         { id: "master_apprentice_count", label: "Nombre d'apprentis suivis", type: "number" },
                          { id: "master_nir", label: "NIR", type: "text" },
                        ].map((f) => (
                          <div id={`field-${f.id}`} key={f.id}>
                            <Label className="text-xs">
                              {f.label} <span className="text-destructive">*</span>
                            </Label>
                            <Input type={f.type || "text"} className={markIfMissing(f.id)} value={precontract?.[f.id] || ""} onChange={(e) => handleChange(f.id, e.target.value)} />
                            {renderFieldError(f.id)}
                          </div>
                        ))}
                      </div>

                      <div id="field-master_has_permit" className={cx("flex items-center gap-6 mt-4 p-2 rounded-md", (isFieldEmpty("master_has_permit") || (showValidation && fieldErrors.master_has_permit)) && "ring-1 ring-red-500")}>
                        <Label className="text-xs">
                          Permis de former <span className="text-destructive">*</span>
                        </Label>
                        <div className="flex gap-6">
                          {["OUI", "NON"].map((opt) => (
                            <label key={opt} className="flex items-center gap-2">
                              <Checkbox id={`master_has_permit_${opt}`} checked={precontract?.master_has_permit === (opt === "OUI")} onCheckedChange={() => handleChange("master_has_permit", opt === "OUI")} />
                              <span className="text-sm">{opt}</span>
                            </label>
                          ))}
                        </div>
                        {renderFieldError("master_has_permit")}
                      </div>
                    </div>

                    {/* RH / Comptable (optionnel) */}
                    <div>
                      <h4 className="font-medium text-sm text-primary mb-3">RH / Comptable (optionnel)</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                          { id: "hr_contact_name", label: "NOM" },
                          { id: "hr_contact_first_name", label: "Prénom" },
                          { id: "hr_contact_phone", label: "Téléphone" },
                          { id: "hr_contact_email", label: "Email" },
                        ].map((f) => (
                          <div key={f.id}>
                            <Label className="text-xs">{f.label}</Label>
                            <Input className="mt-1 w-full" value={precontract?.[f.id] || ""} onChange={(e) => updateField(f.id, e.target.value)} />
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* ===== Missions & Télétravail ===== */}
                <Card>
                  <CardHeader className="bg-primary/5">
                    <CardTitle className="text-base">Missions confiées à l’apprenti·e</CardTitle>
                    <CardDescription>En lien avec le référentiel de formation</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    <div id="field-missions_short_term">
                      <Label className="text-xs">
                        Missions — Court terme <span className="text-destructive">*</span>
                      </Label>
                      <Textarea rows={3} className={markIfMissing("missions_short_term", "mt-1 w-full")} value={precontract?.missions_short_term || ""} onChange={(e) => handleChange("missions_short_term", e.target.value)} />
                      {renderFieldError("missions_short_term")}
                    </div>
                    <div id="field-missions_medium_term">
                      <Label className="text-xs">
                        Missions — Moyen terme <span className="text-destructive">*</span>
                      </Label>
                      <Textarea rows={3} className={markIfMissing("missions_medium_term", "mt-1 w-full")} value={precontract?.missions_medium_term || ""} onChange={(e) => handleChange("missions_medium_term", e.target.value)} />
                      {renderFieldError("missions_medium_term")}
                    </div>
                    <div id="field-missions_long_term">
                      <Label className="text-xs">
                        Missions — Long terme <span className="text-destructive">*</span>
                      </Label>
                      <Textarea rows={3} className={markIfMissing("missions_long_term", "mt-1 w-full")} value={precontract?.missions_long_term || ""} onChange={(e) => handleChange("missions_long_term", e.target.value)} />
                      {renderFieldError("missions_long_term")}
                    </div>

                    <div id="field-remote_work_possible" className={cx("mt-2 flex items-center gap-6 p-2 rounded-md", (isFieldEmpty("remote_work_possible") || (showValidation && fieldErrors.remote_work_possible)) && "ring-1 ring-red-500")}>
                      <Label className="text-xs">
                        Possibilité de télétravail <span className="text-destructive">*</span>
                      </Label>
                      <div className="flex gap-6">
                        <label className="flex items-center gap-2">
                          <Checkbox id="teletravail-oui" checked={precontract?.remote_work_possible === true} onCheckedChange={(checked) => handleChange("remote_work_possible", checked === true)} />
                          <span className="text-sm">OUI</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <Checkbox id="teletravail-non" checked={precontract?.remote_work_possible === false} onCheckedChange={(checked) => handleChange("remote_work_possible", checked !== true)} />
                          <span className="text-sm">NON</span>
                        </label>
                      </div>
                      {renderFieldError("remote_work_possible")}
                    </div>
                  </CardContent>
                </Card>

                <div className="text-xs text-muted-foreground text-center">
                  Les champs marqués d'un <span className="text-destructive">*</span> sont obligatoires
                </div>
              </TabsContent>

              <TabsContent value="preview" className="p-6" data-tab-content="preview">
                <div
                  id="pdf-preview"
                  className="mx-auto w-[680px] bg-white rounded-xl shadow print:shadow-none overflow-hidden"
                >
                  {/* --- En-tête --- */}
                  <header className="bg-gradient-to-r from-blue-700 to-indigo-600 text-white px-8 py-6">
                    <div className="flex items-start justify-between gap-6">
                      
                        
                      
                    </div>
                  </header>

                <style>{`
      /* ——— PAGE & PRINT ——————————————————————————— */
      @page {
        size: A4;
        margin: 12mm;
      }
      @media print {
        html, body { width: 210mm; height: 297mm; }
        #pdf-preview {
          width: 210mm !important;
          margin: 0 auto !important;
          box-shadow: none !important;
          border-radius: 0 !important;
        }
        * {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .avoid-break { break-inside: avoid; page-break-inside: avoid; }
        .page-break { page-break-before: always; break-before: page; }
        h1, h2, h3 { break-after: avoid; page-break-after: avoid; }
        .table { break-inside: avoid; page-break-inside: avoid; }
      }

      /* ——— THEME / TYPO ———————————————————————————— */
      :root {
        --title: #0f172a;       /* slate-900 */
        --text: #111827;        /* gray-900 */
        --muted: #64748b;       /* slate-500 */
        --line: #e5e7eb;        /* gray-200 */
        --panel: #f8fafc;       /* slate-50 */
        --accentA: #eef2ff;     /* indigo-50 */
        --accentB: #f1f5f9;     /* slate-100 */
      }
      .doc { font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, "Helvetica Neue", Arial, "Noto Sans", "Apple Color Emoji", "Segoe UI Emoji"; color: var(--text); }
      .h1 { font-size: 1.35rem; font-weight: 800; letter-spacing: .01em; color: var(--title); }
      .h2 { font-size: 1.05rem; font-weight: 800; letter-spacing: .02em; color: var(--title); }
      .h3 { font-size: .95rem;  font-weight: 700; letter-spacing: .01em; color: var(--title); }
      .lead { font-size: .92rem; color: var(--muted); }
      .small { font-size: .78rem; color: var(--muted); }

      /* ——— CARDS & LAYOUT ———————————————————————— */
      .card { border: 1px solid var(--line); border-radius: .75rem; overflow: hidden; background: #fff; }
      .section-head { background: linear-gradient(90deg, var(--panel), var(--accentA)); }
      .section-title { composes: h2; }
      .block { padding: 1rem 1.25rem; }
      .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem 1.5rem; }
      .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: .75rem; }

      /* ——— DEFINITION LINES —————————————————————— */
      .dl-grid { display: grid; grid-template-columns: 1fr 1fr; gap: .25rem 1.25rem; }
      .dl-row  { display: grid; grid-template-columns: 40% 60%; gap: .5rem; padding: .4rem 0; border-bottom: 1px dashed var(--line); }
      .dt { color: var(--muted); font-size: .8rem; text-transform: uppercase; letter-spacing: .04em; }
      .dd { font-weight: 600; font-size: .95rem; color: var(--text); }

      /* ——— TABLE ———————————————————————————————— */
      .table { width: 100%; border-collapse: separate; border-spacing: 0; }
      .table thead th {
        font-size: .78rem; text-transform: uppercase; letter-spacing: .04em;
        color: #475569; background: var(--accentB); padding: .6rem .75rem; border-bottom: 1px solid var(--line);
      }
      .table tbody td { padding: .6rem .75rem; border-bottom: 1px solid var(--line); }
      .table tbody tr:nth-child(even) td { background: #fafbfc; } /* zebra pour lisibilité */

      /* ——— CHIPS ———————————————————————————————— */
      .chip { display:inline-flex; align-items:center; gap:.375rem; padding:.125rem .5rem; border-radius:9999px; font-size:.75rem; font-weight:700; line-height:1rem; border:1px solid currentColor; }
      .chip-yes { color:#065f46; background:#ecfdf5; border-color:#a7f3d0; }
      .chip-no  { color:#991b1b; background:#fef2f2; border-color:#fecaca; }
      .chip-na  { color:#374151; background:#f3f4f6; border-color:#e5e7eb; }

      /* ——— BADGE & META ——————————————————————————— */
      .badge { font-size:.7rem; padding:.15rem .45rem; background:#eef2ff; color:#3730a3; border:1px solid #c7d2fe; border-radius:.375rem; font-weight:700; }

      /* ——— HEADER / FOOTER ——————————————————————— */
      .doc-head { border-bottom: 2px solid var(--line); padding-bottom:.75rem; margin-bottom: .75rem; }
      .doc-foot { border-top: 1px solid var(--line); padding-top:.5rem; font-size: .75rem; color: var(--muted); }

    `}</style>
                  {/* --- Corps --- */}
                  <main className="px-8 py-8 space-y-8">

                    {/* en-tête document */}
      <header className="doc-head avoid-break">
        <div className="flex items-center justify-between">
          <h1 className="h1">Fiche de Pré-Contrat</h1>
          <span className="badge">Version PDF</span>
        </div>
        <p className="lead mt-1">
          Récapitulatif structuré des informations de l’apprenti·e, de la formation et de l’entreprise d’accueil.
        </p>
      </header>

      {/* 1. Apprenti·e */}
      <section className="card avoid-break">
        <div className="section-head block">
          <h2 className="h2">1. Apprenti·e</h2>
        </div>
        <div className="block">
          <div className="dl-grid">
            <div className="dl-row"><div className="dt">Nom</div><div className="dd">{precontract?.student_name || "—"}</div></div>
            <div className="dl-row"><div className="dt">Prénom</div><div className="dd">{precontract?.student_first_name || "—"}</div></div>
            <div className="dl-row">
              <div className="dt">Date de naissance</div>
              <div className="dd">{precontract?.student_birth_date ? new Date(precontract.student_birth_date).toLocaleDateString("fr-FR") : "—"}</div>
            </div>
            <div className="dl-row"><div className="dt">Formation préparée</div><div className="dd">{precontract?.training_name || "—"}</div></div>
          </div>
        </div>
      </section>

      {/* 2. Formation */}
      <section className="card avoid-break">
        <div className="section-head block">
          <h2 className="h2">2. Détails de la formation</h2>
        </div>
        <div className="block">
          <div className="dl-grid">
            <div className="dl-row"><div className="dt">Groupe</div><div className="dd">{precontract?.group || "—"}</div></div>
            <div className="dl-row">
              <div className="dt">Date de début</div>
              <div className="dd">{precontract?.training_start_date ? new Date(precontract.training_start_date).toLocaleDateString("fr-FR") : "—"}</div>
            </div>
            <div className="dl-row">
              <div className="dt">Date de fin</div>
              <div className="dd">{precontract?.training_end_date ? new Date(precontract.training_end_date).toLocaleDateString("fr-FR") : "—"}</div>
            </div>
          </div>

          <div className="grid-3 mt-4 small">
            <div>
              <span className={`chip ${precontract?.previous_contract === true ? "chip-yes" : precontract?.previous_contract === false ? "chip-no" : "chip-na"}`}>
                {precontract?.previous_contract === true ? "Contrat antérieur : Oui" : precontract?.previous_contract === false ? "Contrat antérieur : Non" : "Contrat antérieur : —"}
              </span>
            </div>
            <div>
              <span className={`chip ${precontract?.rqth === true ? "chip-yes" : precontract?.rqth === false ? "chip-no" : "chip-na"}`}>
                {precontract?.rqth === true ? "RQTH : Oui" : precontract?.rqth === false ? "RQTH : Non" : "RQTH : —"}
              </span>
            </div>
            <div>
              <span className={`chip ${precontract?.high_level_athlete === true ? "chip-yes" : precontract?.high_level_athlete === false ? "chip-no" : "chip-na"}`}>
                {precontract?.high_level_athlete === true ? "Sportif·ve HN : Oui" : precontract?.high_level_athlete === false ? "Sportif·ve HN : Non" : "Sportif·ve HN : —"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Contrat (Entreprise) */}
      <section className="card avoid-break">
        <div className="section-head block">
          <h2 className="h2">3. Contrat (entreprise d’accueil)</h2>
        </div>
        <div className="block">
          <h3 className="h3 mb-2">3.1 Le contrat</h3>
          <div className="dl-grid">
            <div className="dl-row"><div className="dt">Poste occupé</div><div className="dd">{precontract?.position || "—"}</div></div>
            <div className="dl-row"><div className="dt">Date de début</div><div className="dd">{precontract?.start_date ? new Date(precontract.start_date).toLocaleDateString("fr-FR") : "—"}</div></div>
            <div className="dl-row"><div className="dt">Date de fin</div><div className="dd">{precontract?.end_date ? new Date(precontract.end_date).toLocaleDateString("fr-FR") : "—"}</div></div>
            <div className="dl-row"><div className="dt">Durée hebdomadaire</div><div className="dd">{precontract?.weekly_duration ? `${precontract.weekly_duration} h` : "—"}</div></div>
          </div>

          <h3 className="h3 mt-6 mb-2">3.2 Salaire mensuel à l’embauche</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Année</th>
                <th>Base de calcul (%)</th>
                <th>Montant brut (€)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1ʳᵉ année</td>
                <td>{precontract?.salary_year1_percent ?? "—"}</td>
                <td>{precontract?.salary_year1_amount ?? "—"}</td>
              </tr>
              <tr>
                <td>2ᵉ année</td>
                <td>{precontract?.salary_year2_percent ?? "—"}</td>
                <td>{precontract?.salary_year2_amount ?? "—"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. L’entreprise */}
      <section className="card avoid-break">
        <div className="section-head block">
          <h2 className="h2">4. L’entreprise</h2>
        </div>
        <div className="block space-y-6">
          <div>
            <h3 className="h3 mb-2">4.1 Informations générales</h3>
            <div className="dl-grid">
              <div className="dl-row"><div className="dt">Dénomination commerciale</div><div className="dd">{precontract?.company_commercial_name || "—"}</div></div>
              <div className="dl-row"><div className="dt">Activité</div><div className="dd">{precontract?.company_commercial_Activity || "—"}</div></div>
              <div className="dl-row"><div className="dt">Raison sociale</div><div className="dd">{precontract?.company_legal_name || "—"}</div></div>
              <div className="dl-row"><div className="dt">Organisme de prévoyance</div><div className="dd">{precontract?.company_legal_organisme || "—"}</div></div>
            </div>
          </div>

          <div>
            <h3 className="h3 mb-2">4.2 Adresse d’exécution</h3>
            <div className="dl-grid">
              <div className="dl-row">
                <div className="dt">Adresse</div>
                <div className="dd">
                  {precontract?.company_address
                    ? `${precontract.company_address}${precontract?.company_postal_code ? `, ${precontract.company_postal_code}` : ""}${precontract?.company_city ? ` ${precontract.company_city}` : ""}`
                    : "—"}
                </div>
              </div>
              <div className="dl-row"><div className="dt">Email financement</div><div className="dd">{precontract?.financing_email || "—"}</div></div>
            </div>
          </div>

          <div>
            <h3 className="h3 mb-2">4.3 Identification légale</h3>
            <div className="dl-grid">
              <div className="dl-row"><div className="dt">Convention collective</div><div className="dd">{precontract?.company_Convention || "—"}</div></div>
              <div className="dl-row"><div className="dt">N° SIRET</div><div className="dd">{precontract?.company_siret || "—"}</div></div>
              <div className="dl-row"><div className="dt">Code NAF</div><div className="dd">{precontract?.company_naf_code || "—"}</div></div>
              <div className="dl-row"><div className="dt">Code IDCC</div><div className="dd">{precontract?.company_idcc_code || "—"}</div></div>
              <div className="dl-row"><div className="dt">Caisse retraite</div><div className="dd">{precontract?.company_retirement_fund || "—"}</div></div>
              <div className="dl-row"><div className="dt">Type d’employeur</div><div className="dd">{precontract?.employer_type || "—"}</div></div>
            </div>
          </div>

          <div>
            <h3 className="h3 mb-2">4.4 Projet de formation continue</h3>
            <div className="dl-grid">
              <div className="dl-row"><div className="dt">Prise en charge OPCO</div><div className="dd">{precontract?.training_opco_coverage || "—"}</div></div>
            </div>
          </div>

          <div>
            <h3 className="h3 mb-2">4.5 Contacts</h3>
            <div className="grid-2">
              <div className="card avoid-break">
                <div className="block">
                  <p className="small mb-2">Responsable entreprise</p>
                  <div className="dl-row"><div className="dt">Nom</div><div className="dd">{precontract?.contact_name || "—"}</div></div>
                  <div className="dl-row"><div className="dt">Prénom</div><div className="dd">{precontract?.contact_first_name || "—"}</div></div>
                  <div className="dl-row"><div className="dt">Téléphone</div><div className="dd">{precontract?.contact_phone || "—"}</div></div>
                  <div className="dl-row"><div className="dt">Email</div><div className="dd">{precontract?.contact_email || "—"}</div></div>
                </div>
              </div>
              
              <div className="card avoid-break">
                <div className="block">
                  <p className="small mb-2">RH / Comptable</p>
                  <div className="dl-row"><div className="dt">Nom</div><div className="dd">{precontract?.hr_contact_name || "—"}</div></div>
                  <div className="dl-row"><div className="dt">Prénom</div><div className="dd">{precontract?.hr_contact_first_name || "—"}</div></div>
                  <div className="dl-row"><div className="dt">Téléphone</div><div className="dd">{precontract?.hr_contact_phone || "—"}</div></div>
                  <div className="dl-row"><div className="dt">Email</div><div className="dd">{precontract?.hr_contact_email || "—"}</div></div>
                </div>
              </div>
            </div>
          </div>

          
        </div>
      </section>

      {/* 5. Missions */}
      <section className="card avoid-break">
        <div className="section-head block">
          <h2 className="h2">5. Missions confiées à l’apprenti·e</h2>
        </div>
        <div className="block space-y-4">
          {[
            { title: "Court terme", field: "missions_short_term" },
            { title: "Moyen terme", field: "missions_medium_term" },
            { title: "Long terme", field: "missions_long_term" },
          ].map(({ title, field }) => (
            <div key={field}>
              <p className="h3 mb-1">{title}</p>
              <div className="rounded-md border border-dashed border-slate-200 p-3 min-h-[72px] leading-6">
                {precontract?.[field] || "—"}
              </div>
            </div>
          ))}

          <div className="mt-2">
            <span className={`chip ${precontract?.remote_work_possible === true ? "chip-yes" : precontract?.remote_work_possible === false ? "chip-no" : "chip-na"}`}>
              {precontract?.remote_work_possible === true ? "Télétravail : Oui" : precontract?.remote_work_possible === false ? "Télétravail : Non" : "Télétravail : —"}
            </span>
          </div>
        </div>
      </section>

      {/* 6. Signature */}
      <section className="card avoid-break">
        <div className="section-head block">
          <h2 className="h2">6. Signature de l’employeur</h2>
        </div>
        <div className="block text-center">
          {precontract?.electronic_signature ? (
            <>
              <p className="small mb-2">
                Signé le{" "}
                {precontract?.electronic_signature_date
                  ? new Date(precontract.electronic_signature_date).toLocaleDateString("fr-FR", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })
                  : "—"}
              </p>
              <img
                src={precontract.electronic_signature}
                alt="Signature employeur"
                className="mx-auto max-w-xs border rounded"
              />
            </>
          ) : (
            <p className="italic small">Aucune signature enregistrée.</p>
          )}
        </div>
      </section>

                    {/* Bas de page */}
                    <footer className="text-[11px] text-slate-500 pt-2">
                      Document confidentiel – usage interne du centre de formation.
                    </footer>
                  </main>
                </div>
              </TabsContent>




            </>
          )}
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

