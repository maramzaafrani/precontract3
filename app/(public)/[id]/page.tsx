"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Save, Loader2, ChevronDown, ChevronUp, CheckCircle2, Circle } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import { PreContract, PreContractsAPI } from "@/lib/api"
import { toast } from "@/components/ui/use-toast"
import { Textarea } from "@/components/ui/textarea"
import SignatureCanvas from "react-signature-canvas"

/** Petit helper classeNames */
function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ")
}

/** —————————————————————————————————————————————————————————
 *  Normalisation / Filtrage du payload pour éviter le 422
 *  ————————————————————————————————————————————————————————— */
const ALLOWED_UPDATE_FIELDS = new Set([
  "company_name",
  "company_email",
  "status",
  "student_birth_date",
  "training_name",
  "class_name",
  "block_number",
  "position",
  "start_date",
  "end_date",
  "group",
  "previous_contract",
  "rqth",
  "high_level_athlete",
  "weekly_duration",
  "salary_year1_percent",
  "salary_year1_amount",
  "salary_year2_percent",
  "salary_year2_amount",
  "salary_year3_percent",
  "salary_year3_amount",
  "opco_mandate",
  "company_commercial_name",
  "company_legal_name",
  "company_siret",
  "company_address",
  "company_postal_code",
  "company_city",
  "company_head_office_address",
  "company_head_office_postal_code",
  "company_head_office_city",
  "company_phone",
  "company_size",
  "company_naf_code",
  "company_idcc_code",
  "company_retirement_fund",
  "employer_type",
  "training_opco_coverage",
  "training_cost",
  "contact_name",
  "contact_first_name",
  "contact_position",
  "contact_phone",
  "contact_email",
  "master_name",
  "master_first_name",
  "master_nir",
  "master_phone",
  "master_email",
  "master_experience_years",
  "master_highest_diploma",
  "master_has_permit",
  "master_apprentice_count",
  "master_position",
  "missions_short_term",
  "missions_medium_term",
  "missions_long_term",
  "remote_work_possible",
  "electronic_signature",
  "electronic_signature_date",
  "company_commercial_Activity",
  "company_legal_organisme",
  "company_Convention",
  "hr_contact_position",
  "hr_contact_phone",
  "hr_contact_email",
  "hr_contact_name",
  "hr_contact_first_name",
]);

const FLOAT_FIELDS = new Set(["training_opco_coverage", "training_cost"])
const INT_FIELDS = new Set(["company_size", "master_apprentice_count"])
const OPTIONAL_EMAIL_FIELDS = new Set(["hr_contact_email", "contact_email", "company_email"])

function buildUpdatePayload(src: any) {
  const dst: Record<string, any> = {}
  for (const [k, v0] of Object.entries(src || {})) {
    if (!ALLOWED_UPDATE_FIELDS.has(k)) continue


    if (v0 === "" || v0 === undefined || v0 === null) {
      // ne pas envoyer les emails optionnels vides
      if (OPTIONAL_EMAIL_FIELDS.has(k)) continue
      continue
    }


    if (FLOAT_FIELDS.has(k)) {
      const n = typeof v0 === "string" ? v0.replace(",", ".") : v0
      const parsed = Number(n)
      if (!Number.isNaN(parsed)) { dst[k] = parsed; continue }

      continue
    }
    if (INT_FIELDS.has(k)) {
      const parsed = typeof v0 === "string" ? parseInt(v0, 10) : Number(v0)
      if (!Number.isNaN(parsed)) { dst[k] = parsed; continue }
      continue
    }


    if (k === "weekly_duration") {
      dst[k] = String(v0)
      continue
    }

    dst[k] = v0
  }
  return dst
}

export default function PublicPreContractPage() {
  const params = useParams()
  const router = useRouter()
  const precontractId = params.id as string

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [precontract, setPrecontract] = useState<any>(null)
  const [fatalError, setFatalError] = useState<string | null>(null)

  const sigRef = useRef<SignatureCanvas | null>(null)
  const [signatureDate, setSignatureDate] = useState<string>("")
  const [sigError, setSigError] = useState<string>("")
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  // Étapes
  const steps = [
    { id: "apprenti", label: "Informations de l'apprenti·e" },
    { id: "contrat", label: "Le contrat" },
    { id: "salaire", label: "Salaire mensuel à l'embauche" },
    { id: "entreprise", label: "L’entreprise" },
    { id: "contacts", label: "Contacts (Entreprise • Maître • RH/Comptable)" },
    { id: "missions", label: "Missions & Télétravail" },
    { id: "signature", label: "Signature électronique" },
  ] as const

  const [activeStep, setActiveStep] = useState<(typeof steps)[number]["id"]>("apprenti")
  const stepIndex = steps.findIndex((s) => s.id === activeStep)
  const isFirst = stepIndex === 0
  const isLast = stepIndex === steps.length - 1

  // Charger la fiche
  useEffect(() => {
    if (!precontractId) return
    const fetchPreContract = async () => {
      try {
        setIsLoading(true)
        const data = await PreContractsAPI.getById(precontractId)
        // weekly_duration fixé à "35" (string)
        setPrecontract({ ...data, weekly_duration: "35" })
      } catch (err: any) {
        console.error(err)
        setFatalError("Impossible de charger la fiche de pré-contrat. Vérifiez vos droits ou l'ID.")
      } finally {
        setIsLoading(false)
      }
    }
    fetchPreContract()
  }, [precontractId])

  // Sécurité : si le state change et que weekly_duration ≠ "35", on corrige
  useEffect(() => {
    if (precontract && precontract.weekly_duration !== "35") {
      setPrecontract((prev: any) => ({ ...prev, weekly_duration: "35" }))
    }
  }, [precontract?.weekly_duration]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Helpers champs */
  const updateField = (field: string, value: any) => {
    setPrecontract((prev: any) => ({ ...prev, [field]: value }))
  }
  
  // Helper to add red border styling for fields with errors
  const getFieldClassName = (fieldId: string, baseClass = "mt-1 w-full") => {
    return cx(baseClass, errors[fieldId] && "border-red-500 focus-visible:ring-red-500")
  }
  const handleChange = (field: string, value: any) => {
    updateField(field, value)
    
    // Clear existing error for this field
    setErrors((prev) => ({ ...prev, [field]: "" }))
    
    // Real-time validation for specific fields
    const newErrors = { ...errors }
    
    // Email validation
    if (field === "company_email" || field === "contact_email" || field === "master_email" || field === "hr_contact_email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (value && !emailRegex.test(value)) {
        newErrors[field] = "Format d'email invalide"
      } else {
        delete newErrors[field]
      }
    }
    
    // Phone validation
    if (field === "contact_phone" || field === "master_phone" || field === "company_phone" || field === "hr_contact_phone") {
      const phoneRegex = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/
      if (value && !phoneRegex.test(value.replace(/\s/g, ''))) {
        newErrors[field] = "Format de téléphone invalide (ex: 01 23 45 67 89)"
      } else {
        delete newErrors[field]
      }
    }
    
    // Postal code validation
    if (field === "company_postal_code" || field === "company_head_office_postal_code") {
      const postalCodeRegex = /^\d{5}$/
      if (value && !postalCodeRegex.test(value)) {
        newErrors[field] = "Code postal invalide (5 chiffres requis)"
      } else {
        delete newErrors[field]
      }
    }
    
    // SIRET validation
    if (field === "company_siret") {
      const siretRegex = /^\d{14}$/
      if (value && !siretRegex.test(value.replace(/\s/g, ''))) {
        newErrors[field] = "Numéro SIRET invalide (14 chiffres requis)"
      } else {
        delete newErrors[field]
      }
    }
    
    // NIR validation
    if (field === "master_nir") {
      const nirRegex = /^\d{15}$/
      if (value && !nirRegex.test(value.replace(/\s/g, ''))) {
        newErrors[field] = "Numéro NIR invalide (15 chiffres requis)"
      } else {
        delete newErrors[field]
      }
    }
    
    // Numeric field validation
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
    
    // Text field validation (no numbers only)
    const textFields = [
      "company_name", "company_commercial_name", "company_legal_name", "company_commercial_Activity",
      "company_legal_organisme", "company_address", "company_city", "company_Convention",
      "position", "training_name", "class_name", "contact_name", "contact_first_name",
      "master_name", "master_first_name", "master_position", "missions_short_term",
      "missions_medium_term", "missions_long_term"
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
    
    setErrors(newErrors)
    
    // Auto-save draft every 30 seconds
    if (precontract?.status === "draft") {
      setTimeout(() => {
        autoSaveDraft()
      }, 30000)
    }
  }

  // Auto-save draft
  const autoSaveDraft = async () => {
    if (!precontract || precontract.status !== "draft") return
    
    try {
      const payload = buildUpdatePayload(precontract)
      await PreContractsAPI.update(precontractId, payload)
      console.log("Draft auto-saved")
    } catch (error) {
      console.error("Auto-save failed:", error)
    }
  }

  /** Champs requis par étape */
  const requiredByStep: Record<string, string[]> = {
    contrat: ["position", "start_date", "end_date", "weekly_duration"],
    salaire: [],
    entreprise: [
      "company_commercial_name",
      "company_commercial_Activity",
      "company_legal_name",
      "company_legal_organisme",
      "company_Convention",
      "company_siret",
      "company_address",
      "company_postal_code",
      "company_city",
      "company_naf_code",
      "company_idcc_code",
      "company_retirement_fund",
      "employer_type",
      "training_opco_coverage",
      "company_email",
    ],
    contacts: [
      "contact_name",
      "contact_first_name",
      "contact_phone",
      "contact_email",
      "master_name",
      "master_first_name",
      "master_phone",
      "master_position",
      "master_email",
      "master_experience_years",
      "master_apprentice_count",
      "master_nir",
      "master_has_permit",
    ],
    missions: ["missions_short_term", "missions_medium_term", "missions_long_term", "remote_work_possible"],
    signature: ["electronic_signature"],
  }

  /** Règles spécifiques dates */
  const validateDates = () => {
    const p = precontract || {}
    const localErr: Record<string, string> = {}
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    


    if (!p.start_date) {
      localErr.start_date = "La date de début est obligatoire"
    } else {
      const d = new Date(p.start_date)
      
      // Check if start date is not in the past
      if (d < today) {
        localErr.start_date = "La date de début ne peut pas être dans le passé"
      } else {
        if (p.training_start_date) {
          const max = new Date(p.training_start_date)
          max.setMonth(max.getMonth() + 3)
          if (d > max) localErr.start_date = "Début : max 3 mois après le début de formation"
        }
        if (!localErr.start_date && p.training_end_date) {
          const trainingEnd = new Date(p.training_end_date)

          // Contract start should not be after training end
          if (d > trainingEnd) {
            localErr.start_date = "La date de début du contrat ne peut pas être après la fin de formation"
          }
        }
      }
    }

    if (!p.end_date) {
      localErr.end_date = "La date de fin est obligatoire"
    } else {
      const d = new Date(p.end_date)
      
      // Check if end date is not in the past
      if (d < today) {
        localErr.end_date = "La date de fin ne peut pas être dans le passé"
      } else if (p.start_date) {
        // Check if end date is after start date
        const startDate = new Date(p.start_date)
        if (d <= startDate) {
          localErr.end_date = "La date de fin doit être postérieure à la date de début"
        } else if (p.training_end_date) {
          const max = new Date(p.training_end_date)
          max.setMonth(max.getMonth() + 3)
          if (d > max) localErr.end_date = "Fin : max 3 mois après la fin de formation"
        }
      }
    }

    // Validate birth date if present
    if (p.student_birth_date) {
      const birthDate = new Date(p.student_birth_date)
      
      // Check if birth date is not in the future
      if (birthDate > today) {
        localErr.student_birth_date = "La date de naissance ne peut pas être dans le futur"
      } else {
        let age = today.getFullYear() - birthDate.getFullYear()
        const monthDiff = today.getMonth() - birthDate.getMonth()
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--
        }
        
        if (age < 16) {
          localErr.student_birth_date = "L'apprenti doit avoir au moins 16 ans"
        } else if (age > 65) {
          localErr.student_birth_date = "L'apprenti ne peut pas avoir plus de 65 ans"
        }
      }
    }

    return localErr
  }

  /** Valider une étape (et alimenter errors[]) */
  const validateStep = (id: (typeof steps)[number]["id"]) => {
    const req = requiredByStep[id] || []
    if (req.length === 0) return true

    const p = precontract || {}
    const localErr: Record<string, string> = {}

    // Required field validation
    for (const f of req) {
      const v = p[f]
      const empty =
        v === undefined ||
        v === null ||
        v === "" ||
        (typeof v === "boolean" && f !== "remote_work_possible" && f !== "master_has_permit")
      if (empty) localErr[f] = "Ce champ est obligatoire"
    }

    // Enhanced validation for specific fields
    if (id === "entreprise") {
      // Email validation
      if (p.company_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.company_email)) {
        localErr.company_email = "Format d'email invalide"
      }
      
      // Phone validation
      if (p.company_phone && !/^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/.test(p.company_phone.replace(/\s/g, ''))) {
        localErr.company_phone = "Format de téléphone invalide (ex: 01 23 45 67 89)"
      }
      
      // Postal code validation
      if (p.company_postal_code && !/^\d{5}$/.test(p.company_postal_code)) {
        localErr.company_postal_code = "Code postal invalide (5 chiffres requis)"
      }
      
      // SIRET validation
      if (p.company_siret && !/^\d{14}$/.test(p.company_siret.replace(/\s/g, ''))) {
        localErr.company_siret = "Numéro SIRET invalide (14 chiffres requis)"
      }
      
      // Text field validation
      const textFields = ["company_name", "company_commercial_name", "company_legal_name", "company_commercial_Activity", "company_legal_organisme", "company_address", "company_city", "company_Convention"]
      textFields.forEach(field => {
        const value = p[field]
        if (value && /^\d+$/.test(value.trim())) {
          localErr[field] = "Ce champ ne peut pas contenir uniquement des chiffres"
        } else if (value && value.trim().length < 2) {
          localErr[field] = "Ce champ doit contenir au moins 2 caractères"
        }
      })
    }

    if (id === "contacts") {
      // Email validation
      if (p.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.contact_email)) {
        localErr.contact_email = "Format d'email invalide"
      }
      if (p.master_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.master_email)) {
        localErr.master_email = "Format d'email invalide"
      }
      
      // Phone validation
      if (p.contact_phone && !/^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/.test(p.contact_phone.replace(/\s/g, ''))) {
        localErr.contact_phone = "Format de téléphone invalide (ex: 01 23 45 67 89)"
      }
      if (p.master_phone && !/^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/.test(p.master_phone.replace(/\s/g, ''))) {
        localErr.master_phone = "Format de téléphone invalide (ex: 01 23 45 67 89)"
      }
      
      // NIR validation
      if (p.master_nir && !/^\d{15}$/.test(p.master_nir.replace(/\s/g, ''))) {
        localErr.master_nir = "Numéro NIR invalide (15 chiffres requis)"
      }
      
      // Numeric validation
      if (p.master_experience_years && (isNaN(Number(p.master_experience_years)) || Number(p.master_experience_years) < 0)) {
        localErr.master_experience_years = "Années d'expérience invalides (nombre positif requis)"
      } else if (p.master_experience_years && Number(p.master_experience_years) > 50) {
        localErr.master_experience_years = "Le nombre d'années d'expérience ne peut pas dépasser 50 ans"
      }
      
      if (p.master_apprentice_count && (isNaN(Number(p.master_apprentice_count)) || Number(p.master_apprentice_count) < 0)) {
        localErr.master_apprentice_count = "Nombre d'apprentis invalide (nombre positif requis)"
      } else if (p.master_apprentice_count && Number(p.master_apprentice_count) > 10) {
        localErr.master_apprentice_count = "Le nombre d'apprentis suivis ne peut pas dépasser 10"
      }
      
      // Text field validation
      const textFields = ["contact_name", "contact_first_name", "master_name", "master_first_name", "master_position"]
      textFields.forEach(field => {
        const value = p[field]
        if (value && /^\d+$/.test(value.trim())) {
          localErr[field] = "Ce champ ne peut pas contenir uniquement des chiffres"
        } else if (value && value.trim().length < 2) {
          localErr[field] = "Ce champ doit contenir au moins 2 caractères"
        }
      })
    }

    if (id === "missions") {
      // Text field validation for missions
      const missionFields = ["missions_short_term", "missions_medium_term", "missions_long_term"]
      missionFields.forEach(field => {
        const value = p[field]
        if (value && /^\d+$/.test(value.trim())) {
          localErr[field] = "Ce champ ne peut pas contenir uniquement des chiffres"
        } else if (value && value.trim().length < 2) {
          localErr[field] = "Ce champ doit contenir au moins 2 caractères"
        }
      })
    }

    if (id === "contrat") {
      const dateErrors = validateDates()
      Object.assign(localErr, dateErrors)
      
      // Position validation
      if (p.position && /^\d+$/.test(p.position.trim())) {
        localErr.position = "Ce champ ne peut pas contenir uniquement des chiffres"
      } else if (p.position && p.position.trim().length < 2) {
        localErr.position = "Ce champ doit contenir au moins 2 caractères"
      }
    }

    if (id === "signature" && (!p.electronic_signature || (sigRef.current && sigRef.current.isEmpty()))) {
      localErr["electronic_signature"] = "La signature est obligatoire"
      setSigError("La signature est obligatoire")
    } else if (id === "signature") {
      setSigError("")
    }

    setErrors((prev) => ({ ...prev, ...localErr }))
    return Object.keys(localErr).length === 0
  }

  /** Statut d'une étape → complet / incomplet */
  const isStepComplete = (id: (typeof steps)[number]["id"]) => {
    const req = requiredByStep[id] || []
    if (req.length === 0) return true
    const p = precontract || {}

    for (const f of req) {
      const v = p[f]
      if (
        v === undefined ||
        v === null ||
        v === "" ||
        (typeof v === "boolean" && f !== "remote_work_possible" && f !== "master_has_permit")
      ) {
        return false
      }
    }

    if (id === "contrat") {
      const adv = validateDates()
      if (Object.keys(adv).length > 0) return false
    }
    if (id === "signature" && !p.electronic_signature) return false

    return true
  }

  /** Map (id → complete?) */
  const stepCompletion = useMemo(() => {
    const map: Record<string, boolean> = {}
    for (const s of steps) map[s.id] = isStepComplete(s.id)
    return map
  }, [precontract, errors, signatureDate])

  const goPrev = () => {
    if (isFirst) return
    const prev = steps[stepIndex - 1].id
    setActiveStep(prev)
    scrollToStep(prev)
  }

  const goNext = () => {
      if (!validateStep(activeStep)) {
      toast({
        title: "Validation requise",
        description: "Veuillez corriger les erreurs avant de continuer.",
        variant: "destructive",
      })
      return
    }     
    if (isLast) return
    const next = steps[stepIndex + 1].id
    setActiveStep(next)
    scrollToStep(next)
    toast({
      title: "Étape validée",
      description: "Vous pouvez passer à l'étape suivante.",
    })
  }

  const scrollToStep = (id: string) => {
    const el = document.getElementById(`step-${id}`)
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  /** Signature */
  const clearSignature = () => {
    sigRef.current?.clear()
    setSigError("")
    setSignatureDate("")
    updateField("electronic_signature", "")
    updateField("electronic_signature_date", "")
  }

  const saveSignature = () => {
    if (!sigRef.current || sigRef.current.isEmpty()) {
      setSigError("La signature est obligatoire")
      toast({
        title: "Signature requise",
        description: "Veuillez signer le document avant de continuer.",
        variant: "destructive",
      })
      return
    }
    const dataUrl = sigRef.current.toDataURL("image/png")
    updateField("electronic_signature", dataUrl)
    const now = new Date().toISOString()
    updateField("electronic_signature_date", now)
    setSignatureDate(now)
    setSigError("")
    toast({
      title: "Signature enregistrée",
      description: "Votre signature a été sauvegardée avec succès.",
    })
  }

  /** Enregistrement final */
  const handleSave = async () => {
    // re-force 35 (string) juste avant
    const normalized = { ...(precontract || {}), weekly_duration: "35", status: "signed" as const }

    // validations locales
    setPrecontract(normalized)
    
    // Validation complète de toutes les étapes
    const validationErrors: string[] = []
    for (const s of steps) {
      if (!validateStep(s.id)) {
        validationErrors.push(s.label)
        setActiveStep(s.id)
        scrollToStep(s.id)
      }
    }
    
    if (validationErrors.length > 0) {
      toast({
        title: "Validation incomplète",
        description: `Veuillez compléter les étapes suivantes : ${validationErrors.join(", ")}`,
        variant: "destructive",
      })
      return
    }
    
    if (!normalized?.electronic_signature) {
      setSigError("Vous devez fournir votre signature")
      setActiveStep("signature")
      scrollToStep("signature")
      toast({
        title: "Signature manquante",
        description: "Veuillez signer le document avant de finaliser.",
        variant: "destructive",
      })
      return
    }

    // Confirmation avant sauvegarde
    if (!confirm("Êtes-vous sûr de vouloir finaliser cette fiche de pré-contrat ? Cette action est irréversible.")) {
      return
    }

    setIsSaving(true)
    try {
      const payload = buildUpdatePayload(normalized)
      // sécurité additionnelle : supprimer emails vides s'il en reste
      for (const k of OPTIONAL_EMAIL_FIELDS) {
        const key = k as string
        if (payload[key] === "") delete payload[key]
      }

      await PreContractsAPI.update(precontractId, payload)
      setPrecontract((prev: any) => ({ ...prev, ...payload }))
      toast({
        title: "✅ Fiche finalisée avec succès !",
        description: "La fiche a été enregistrée et le statut est désormais « Signé ». Vous allez être redirigé vers la page de confirmation.",
      })
      setTimeout(() => {
        router.push("/confirmation")
      }, 2000)
    } catch (err: any) {
      console.error(err)
      toast({
        title: "❌ Erreur lors de la sauvegarde",
        description: err?.response?.data?.detail || err.message || "Échec de la sauvegarde. Veuillez réessayer.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  // --- UI états chargement / erreur
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (fatalError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-red-600">Erreur</CardTitle>
            <CardDescription>{fatalError}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setFatalError(null)} className="w-full">
              Fermer
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // --- Rendu principal
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto max-w-4xl pb-28">
        <div className="text-center py-8">
          <h1 className="text-2xl font-bold">Fiche de renseignements PRÉ-CONTRAT</h1>
          <p className="text-sm text-muted-foreground">Préalable à l'embauche d'un·e apprenti·e</p>
        </div>

        {/* Progression */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Étape {stepIndex + 1} / {steps.length}</span>
            <span>{steps[stepIndex].label}</span>
          </div>
          <div className="mt-2 h-2 w-full bg-muted rounded-full overflow-hidden">
            <div
              className={cx("h-full transition-all", isLast && stepCompletion[activeStep] ? "bg-green-600" : "bg-primary")}
              style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
            />
          </div>
          {/* Validation status */}
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Validation :</span>
            {Object.values(stepCompletion).every(Boolean) ? (
              <span className="text-green-600 font-medium">✅ Toutes les étapes sont complètes</span>
            ) : (
              <span className="text-amber-600 font-medium">⚠️ Certaines étapes nécessitent votre attention</span>
            )}
          </div>
        </div>

        <Accordion
          type="single"
          collapsible
          value={activeStep}
          onValueChange={(v) => v && setActiveStep(v as any)}
          className="space-y-4"
        >
          {[
            {
              id: "apprenti",
              title: "1. Renseignements personnels",
              content: (
                <Card>
                  <CardHeader className="bg-muted/30">
                    <CardTitle className="text-base">Informations de l'apprenti·e</CardTitle>
                    <CardDescription>Ces informations ont été pré-remplies par le conseiller.</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      ["NOM", precontract?.student_name],
                      ["Prénom", precontract?.student_first_name],
                      ["Date de naissance", precontract?.student_birth_date || "Non renseigné"],
                      ["Formation préparée", precontract?.training_name],
                      ["Groupe", precontract?.group],
                      ["Date de début", precontract?.start_date],
                      ["Date de fin", precontract?.end_date],
                      ["En contrat d’apprentissage avant", precontract?.previous_contract ? "Oui" : "Non"],
                      ["RQTH", precontract?.rqth ? "Oui" : "Non"],
                      ["Sportif·ve de haut niveau", precontract?.high_level_athlete ? "Oui" : "Non"],
                    ].map(([label, val]) => (
                      <div key={label as string}>
                        <Label className="text-xs font-medium">{label}</Label>
                        <p className="mt-1 p-2 border rounded-md bg-muted/20">{val || "Non renseigné"}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ),
            },
            {
              id: "contrat",
              title: "2. Le contrat",
              content: (
                <Card>
                  <CardHeader className="bg-primary/5">
                    <CardTitle className="text-base">À REMPLIR PAR L'ENTREPRISE D'ACCUEIL</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-8">
                    <div>
                      <h4 className="font-medium text-sm text-primary mb-4">Le contrat</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Poste */}
                        <div>
                          <Label htmlFor="position" className="text-xs">Poste occupé <span className="text-destructive">*</span></Label>
                          {errors.position && <p className="text-red-600 text-xs mb-1">{errors.position}</p>}
                          <Input 
                            id="position" 
                            value={precontract?.position || ""} 
                            onChange={e => handleChange("position", e.target.value)}
                            className={getFieldClassName("position")}
                          />
                        </div>
                        {/* Début */}
                        <div>
                          <Label htmlFor="start_date" className="text-xs">Date d’exécution du contrat <span className="text-destructive">*</span></Label>
                          {errors.start_date && <p className="text-red-600 text-xs mb-1">{errors.start_date}</p>}
                          <Input 
                            id="start_date" 
                            type="date" 
                            value={precontract?.start_date || ""} 
                            onChange={e => handleChange("start_date", e.target.value)} 
                            disabled={!precontract?.position}
                            className={getFieldClassName("start_date")}
                          />
                        </div>
                        {/* Fin */}
                        <div>
                          <Label htmlFor="end_date" className="text-xs">Date de fin du contrat <span className="text-destructive">*</span></Label>
                          {errors.end_date && <p className="text-red-600 text-xs mb-1">{errors.end_date}</p>}
                          <Input 
                            id="end_date" 
                            type="date" 
                            value={precontract?.end_date || ""} 
                            onChange={e => handleChange("end_date", e.target.value)} 
                            disabled={!precontract?.start_date}
                            className={getFieldClassName("end_date")}
                          />
                        </div>
                        {/* Durée hebdomadaire (fixe = "35") */}
                        <div>
                          <Label htmlFor="weekly_duration" className="text-xs">Durée hebdomadaire <span className="text-destructive">*</span></Label>
                          <Input id="weekly_duration" type="text" value={"35"} disabled readOnly />
                          <p className="text-xs text-muted-foreground mt-1">Valeur fixe : 35 h / semaine</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ),
            },
            {
              id: "salaire",
              title: "3. Salaire mensuel à l'embauche",
              content: (
                <Card>
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {["1", "2"].map((year) => {
                        const percent = precontract?.[`salary_year${year}_percent`]
                        const amount = precontract?.[`salary_year${year}_amount`]
                        if (percent == null && amount == null) {
                          return (
                            <div key={year} className="border rounded-md p-3 bg-muted/20">
                              <Label className="text-xs font-medium">{year}ʳᵉ année</Label>
                              <p className="mt-2 text-sm italic text-muted-foreground">
                                La rémunération relève de la seule responsabilité de l’employeur. Rapprochez-vous de votre comptable pour validation.
                              </p>
                            </div>
                          )
                        }
                        return (
                          <div key={year} className="border rounded-md p-3 bg-muted/20">
                            <Label className="text-xs font-medium">{year}ʳᵉ année</Label>
                            <p className="mt-2 text-sm"><span className="font-medium">Base :</span> {percent != null ? `${percent} %` : "Non renseigné"}</p>
                            <p className="mt-2 text-sm"><span className="font-medium">Montant brut :</span> {amount != null ? `${amount} €` : "Non renseigné"}</p>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              ),
            },
            {
              id: "entreprise",
              title: "4. L’entreprise",
              content: (
                <Card>
                  <CardContent className="pt-6 space-y-8">
                    {/* Informations générales */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="company_legal_name" className="text-xs">
                          Raison sociale <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_legal_name && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_legal_name}</p>
                        )}
                        <Input
                          id="company_legal_name"
                          value={precontract?.company_legal_name || ""}
                          onChange={(e) => handleChange("company_legal_name", e.target.value)}
                          className={getFieldClassName("company_legal_name")}
                        />
                      </div>
                      <div>
                        <Label htmlFor="company_commercial_name" className="text-xs">
                          Dénomination commerciale <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_commercial_name && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_commercial_name}</p>
                        )}
                        <Input
                          id="company_commercial_name"
                          value={precontract?.company_commercial_name || ""}
                          onChange={(e) => handleChange("company_commercial_name", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="company_commercial_Activity" className="text-xs">
                          Activité de l’entreprise <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_commercial_Activity && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_commercial_Activity}</p>
                        )}
                        <Input
                          id="company_commercial_Activity"
                          value={precontract?.company_commercial_Activity || ""}
                          onChange={(e) => handleChange("company_commercial_Activity", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="company_legal_organisme" className="text-xs">
                          Organisme de prévoyance <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_legal_organisme && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_legal_organisme}</p>
                        )}
                        <Input
                          id="company_legal_organisme"
                          value={precontract?.company_legal_organisme || ""}
                          onChange={(e) => handleChange("company_legal_organisme", e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Adresse d’exécution */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="company_address" className="text-xs">
                          Adresse d’exécution du contrat <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_address && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_address}</p>
                        )}
                        <Input
                          id="company_address"
                          value={precontract?.company_address || ""}
                          onChange={(e) => handleChange("company_address", e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="company_postal_code" className="text-xs">
                            Code postal <span className="text-destructive">*</span>
                          </Label>
                          {errors.company_postal_code && (
                            <p className="text-red-600 text-xs mb-1">{errors.company_postal_code}</p>
                          )}
                          <Input
                            id="company_postal_code"
                            value={precontract?.company_postal_code || ""}
                            onChange={(e) => handleChange("company_postal_code", e.target.value)}
                          />
                        </div>
                        <div>
                          <Label htmlFor="company_city" className="text-xs">
                            Ville <span className="text-destructive">*</span>
                          </Label>
                          {errors.company_city && (
                            <p className="text-red-600 text-xs mb-1">{errors.company_city}</p>
                          )}
                          <Input
                            id="company_city"
                            value={precontract?.company_city || ""}
                            onChange={(e) => handleChange("company_city", e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Coordonnées */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="company_phone" className="text-xs">
                          Téléphone <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_phone && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_phone}</p>
                        )}
                        <Input
                          id="company_phone"
                          value={precontract?.company_phone || ""}
                          onChange={(e) => handleChange("company_phone", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="company_email" className="text-xs">
                          Email <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_email && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_email}</p>
                        )}
                        <Input
                          id="company_email"
                          type="email"
                          value={precontract?.company_email || ""}
                          onChange={(e) => handleChange("company_email", e.target.value)}
                          className={getFieldClassName("company_email")}
                        />
                      </div>
                    </div>

                    {/* Identification légale */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="company_Convention" className="text-xs">
                          Convention collective <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_Convention && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_Convention}</p>
                        )}
                        <Input
                          id="company_Convention"
                          value={precontract?.company_Convention || ""}
                          onChange={(e) => handleChange("company_Convention", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="company_siret" className="text-xs">
                          N° de SIRET <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_siret && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_siret}</p>
                        )}
                        <Input
                          id="company_siret"
                          value={precontract?.company_siret || ""}
                          onChange={(e) => handleChange("company_siret", e.target.value)}
                          className={getFieldClassName("company_siret")}
                        />
                      </div>
                      <div>
                        <Label htmlFor="company_naf_code" className="text-xs">
                          Code NAF <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_naf_code && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_naf_code}</p>
                        )}
                        <Input
                          id="company_naf_code"
                          value={precontract?.company_naf_code || ""}
                          onChange={(e) => handleChange("company_naf_code", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="company_idcc_code" className="text-xs">
                          Code IDCC <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_idcc_code && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_idcc_code}</p>
                        )}
                        <Input
                          id="company_idcc_code"
                          value={precontract?.company_idcc_code || ""}
                          onChange={(e) => handleChange("company_idcc_code", e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Retraite et OPCO */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="company_retirement_fund" className="text-xs">
                          Caisse de retraite complémentaire <span className="text-destructive">*</span>
                        </Label>
                        {errors.company_retirement_fund && (
                          <p className="text-red-600 text-xs mb-1">{errors.company_retirement_fund}</p>
                        )}
                        <Input
                          id="company_retirement_fund"
                          value={precontract?.company_retirement_fund || ""}
                          onChange={(e) => handleChange("company_retirement_fund", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="training_opco_coverage" className="text-xs">
                          De quel opérateur dépend l’entreprise (OPCO) ? <span className="text-destructive">*</span>
                        </Label>
                        {errors.training_opco_coverage && (
                          <p className="text-red-600 text-xs mb-1">{errors.training_opco_coverage}</p>
                        )}
                        <Input
                          id="training_opco_coverage"
                          value={precontract?.training_opco_coverage || ""}
                          onChange={(e) => handleChange("training_opco_coverage", e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Type employeur */}
                    <div>
                      <Label className="text-xs">
                        Type d’employeur <span className="text-destructive">*</span>
                      </Label>
                      {errors.employer_type && (
                        <p className="text-red-600 text-xs mb-1">{errors.employer_type}</p>
                      )}
                      <div className="flex items-center gap-6 mt-1">
                        {["Privé", "Public", "Autre"].map((opt) => (
                          <label key={opt} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="employer_type"
                              value={opt}
                              checked={precontract?.employer_type === opt}
                              onChange={(e) => handleChange("employer_type", e.target.value)}
                            />
                            <span className="text-sm">{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Siège social (optionnel) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="company_head_office_address" className="text-xs">
                          Adresse siège social (si différente)
                        </Label>
                        <Input
                          id="company_head_office_address"
                          value={precontract?.company_head_office_address || ""}
                          onChange={(e) => handleChange("company_head_office_address", e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="company_head_office_postal_code" className="text-xs">
                            Code postal siège social
                          </Label>
                          <Input
                            id="company_head_office_postal_code"
                            value={precontract?.company_head_office_postal_code || ""}
                            onChange={(e) => handleChange("company_head_office_postal_code", e.target.value)}
                          />
                        </div>
                        <div>
                          <Label htmlFor="company_head_office_city" className="text-xs">
                            Ville siège social
                          </Label>
                          <Input
                            id="company_head_office_city"
                            value={precontract?.company_head_office_city || ""}
                            onChange={(e) => handleChange("company_head_office_city", e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ),
            }
            ,
            {
              id: "contacts",
              title: "5. Coordonnées (Entreprise • Maître d’apprentissage • RH/Comptable)",
              content: (
                <div className="space-y-8">
                  {/* 1) Contact ENTREPRISE (responsable) */}
                  <div className="mb-2">
                    <h4 className="font-medium text-sm text-primary mb-4">Contact de l’entreprise (responsable)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { id: "contact_name", label: "NOM" },
                        { id: "contact_first_name", label: "Prénom" },
                        { id: "contact_phone", label: "Téléphone" },
                        { id: "contact_email", label: "Email" },
                      ].map((f) => (
                        <div key={f.id}>
                          <Label htmlFor={f.id} className="text-xs">{f.label} <span className="text-destructive">*</span></Label>
                          {errors[f.id] && <p className="text-red-600 text-xs mb-1">{errors[f.id]}</p>}
                          <Input
                            id={f.id}
                            value={precontract?.[f.id] || ""}
                            onChange={(e) => handleChange(f.id, e.target.value)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2) Contact MAÎTRE D'APPRENTISSAGE */}
                  <div className="mb-2">
                    <h4 className="font-medium text-sm text-primary mb-4">Maître d’apprentissage</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { id: "master_name", label: "NOM" },
                        { id: "master_first_name", label: "Prénom" },
                        { id: "master_phone", label: "Téléphone" },
                        { id: "master_position", label: "Emploi occupé" },
                        { id: "master_email", label: "Email", type: "email" },
                        { id: "master_experience_years", label: "Années d'expérience", type: "number" },
                        { id: "master_apprentice_count", label: "Nombre d'apprentis suivis", type: "number" },
                        { id: "master_nir", label: "NIR", type: "text" }, // IMPORTANT: texte
                      ].map((f) => (
                        <div key={f.id}>
                          <Label htmlFor={f.id} className="text-xs">{f.label} <span className="text-destructive">*</span></Label>
                          {errors[f.id] && <p className="text-red-600 text-xs mb-1">{errors[f.id]}</p>}
                          <Input
                            id={f.id}
                            type={f.type || "text"}
                            value={precontract?.[f.id] || ""}
                            onChange={(e) => handleChange(f.id, e.target.value)}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-6 mt-4">
                      <Label className="text-xs">Permis de former <span className="text-destructive">*</span></Label>
                      {errors.master_has_permit && <p className="text-red-600 text-xs">{errors.master_has_permit}</p>}
                      <div className="flex gap-6">
                        {["OUI", "NON"].map((opt) => (
                          <label key={opt} className="flex items-center gap-2">
                            <Checkbox
                              id={`master_has_permit_${opt}`}
                              checked={precontract?.master_has_permit === (opt === "OUI")}
                              onCheckedChange={() => handleChange("master_has_permit", opt === "OUI")}
                            />
                            <span className="text-sm">{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 3) Contact RH/COMPTABLE (optionnel) */}
                  <div>
                    <h4 className="font-medium text-sm text-primary mb-4">Contact RH / Comptable (optionnel)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { id: "hr_contact_name", label: "NOM" },
                        { id: "hr_contact_first_name", label: "Prénom" },
                        { id: "hr_contact_phone", label: "Téléphone" },
                        { id: "hr_contact_email", label: "Email" },
                      ].map((f) => (
                        <div key={f.id}>
                          <Label htmlFor={f.id} className="text-xs">{f.label}</Label>
                          <Input
                            id={f.id}
                            value={precontract?.[f.id] || ""}
                            onChange={(e) => updateField(f.id, e.target.value)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ),
            },
            {
              id: "missions",
              title: "6. Missions & Télétravail",
              content: (
                <Card>
                  <CardHeader className="bg-primary/5">
                    <CardTitle className="text-base">MISSIONS CONFIÉES À L'APPRENTI·E</CardTitle>
                    <CardDescription>En lien avec le référentiel de formation</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    <div>
                      <Label htmlFor="missions_short_term" className="text-xs">Missions principales à court terme <span className="text-destructive">*</span></Label>
                      {errors.missions_short_term && <p className="text-red-600 text-xs mb-1">{errors.missions_short_term}</p>}
                      <Textarea id="missions_short_term" rows={3} value={precontract?.missions_short_term || ""} onChange={(e) => handleChange("missions_short_term", e.target.value)} />
                    </div>
                    <div>
                      <Label htmlFor="missions_medium_term" className="text-xs">Missions principales à moyen terme <span className="text-destructive">*</span></Label>
                      {errors.missions_medium_term && <p className="text-red-600 text-xs mb-1">{errors.missions_medium_term}</p>}
                      <Textarea id="missions_medium_term" rows={3} value={precontract?.missions_medium_term || ""} onChange={(e) => handleChange("missions_medium_term", e.target.value)} />
                    </div>
                    <div>
                      <Label htmlFor="missions_long_term" className="text-xs">Missions principales à long terme <span className="text-destructive">*</span></Label>
                      {errors.missions_long_term && <p className="text-red-600 text-xs mb-1">{errors.missions_long_term}</p>}
                      <Textarea id="missions_long_term" rows={3} value={precontract?.missions_long_term || ""} onChange={(e) => handleChange("missions_long_term", e.target.value)} />
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center gap-4">
                        <Label className="text-xs">Possibilité de télétravail <span className="text-destructive">*</span></Label>
                        {errors.remote_work_possible && <p className="text-red-600 text-xs">{errors.remote_work_possible}</p>}
                        <div className="flex items-center gap-6">
                          <label className="flex items-center gap-2">
                            <Checkbox
                              id="teletravail-oui"
                              checked={precontract?.remote_work_possible === true}
                              onCheckedChange={(checked) => handleChange("remote_work_possible", checked === true)}
                            />
                            <span className="text-sm">OUI</span>
                          </label>
                          <label className="flex items-center gap-2">
                            <Checkbox
                              id="teletravail-non"
                              checked={precontract?.remote_work_possible === false}
                              onCheckedChange={(checked) => handleChange("remote_work_possible", checked !== true)}
                            />
                            <span className="text-sm">NON</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ),
            },
            {
              id: "signature",
              title: "7. Signature électronique",
              content: (
                <Card>
                  <CardHeader className="bg-muted/20">
                    <CardTitle>Signature électronique</CardTitle>
                    <CardDescription>Signez ci-dessous pour valider la fiche de pré-contrat</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="border rounded p-2">
                      <SignatureCanvas ref={sigRef} penColor="black" canvasProps={{ className: "w-full h-40" }} />
                    </div>
                    {sigError && <p className="text-red-600 text-xs mt-1">{sigError}</p>}
                    {signatureDate && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        Signé le :{" "}
                        {new Date(signatureDate).toLocaleDateString("fr-FR", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    )}
                    <div className="mt-2 flex gap-2">
                      <Button variant="outline" size="sm" onClick={clearSignature}>Effacer</Button>
                      <Button variant="outline" size="sm" onClick={saveSignature}>Valider la signature</Button>
                    </div>
                  </CardContent>
                </Card>
              ),
            },
          ].map(({ id, title, content }) => (
            <AccordionItem value={id} id={`step-${id}`} key={id} className="rounded-lg border overflow-hidden">
              <AccordionTrigger
                className={cx(
                  "px-4 py-3 text-white hover:no-underline data-[state=open]:opacity-95",
                  stepCompletion[id as keyof typeof stepCompletion] ? "bg-emerald-600" : "bg-red-600"
                )}
              >
                <div className="flex items-center gap-2">
                  {stepCompletion[id as keyof typeof stepCompletion] ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                  <span className="font-semibold">{title}</span>
                </div>
              </AccordionTrigger>

              <AccordionContent className="px-4 pb-4 bg-white">
                {content}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="text-xs text-muted-foreground text-center mt-6">
          <p>Les champs marqués d'un <span className="text-destructive">*</span> sont obligatoires</p>
          <p>
            Toute demande de modification de contrat après l’envoi de cette fiche entraine un délai de traitement supplémentaire.
            <span className="text-destructive"> Merci de vérifier l’exactitude des informations au préalable.</span>
          </p>
        </div>
      </div>

      {/* Barre collante de navigation */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto max-w-4xl py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={goPrev} disabled={isFirst}>
              <ChevronUp className="h-4 w-4 mr-2" /> Étape précédente
            </Button>
            <Button variant="outline" onClick={goNext} disabled={isLast}>
              Étape suivante <ChevronDown className="h-4 w-4 ml-2" />
            </Button>
          </div>
          <Button 
            onClick={handleSave} 
            disabled={isSaving || !Object.values(stepCompletion).every(Boolean)} 
            className="px-6"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Finalisation en cours…
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                {Object.values(stepCompletion).every(Boolean) 
                  ? "Finaliser la fiche" 
                  : "Compléter les étapes manquantes"
                }
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
