// Constantes pour l'API
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"

// Types pour les réponses de l'API
export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  size: number
  pages: number
}

// Types pour les entités
export interface School {
  id: string
  name: string
  code: string
  created_at?: string
  updated_at?: string
}

export interface Student {
  id: string
  name: string
  first_name: string // Ajout du prénom
  email: string
  school_id: string
  created_at?: string
  updated_at?: string
}

export interface Contract {
  id: string
  student_id: string
  company_name: string
  company_email: string
  status: "draft" | "sent" | "signed" | "rejected"
  form_data: Record<string, any>
  preview_data?: Record<string, any>
  created_at?: string
  updated_at?: string
  student?: Student
  school?: School
}

export interface PreContract {
  id: string;
  student_id: string;
  company_name: string;
  company_email: string;
  status: 'draft' | 'sent' | 'signed' | 'rejected';

  // Informations de l'apprenti
  student_name: string;
  student_first_name: string;
  student_birth_date?: string;

  // Informations de formation
  training_name?: string;
  class_name?: string;
  block_number?: string;
  group?: string;
  training_project?: string;
  training_cost?: number;
  training_opco_coverage?: number;
  financing_email?: string;

  // Informations du contrat
  position?: string;
  start_date?: string;
  end_date?: string;
  weekly_duration?: string;
  previous_contract?: boolean;
  rqth?: boolean;
  high_level_athlete?: boolean;

  // Salaire
  salary_year1_percent?: string;
  salary_year1_amount?: string;
  salary_year2_percent?: string;
  salary_year2_amount?: string;
  salary_year3_percent?: string;
  salary_year3_amount?: string;

  // Informations de l'entreprise
  company_commercial_name?: string;
  company_legal_name?: string;
  company_siret?: string;
  company_address?: string;
  company_postal_code?: string;
  company_city?: string;
  company_head_office_address?: string;
  company_head_office_postal_code?: string;
  company_head_office_city?: string;
  company_phone?: string;
  // Champs ajoutés
  company_naf_code?: string;
  company_idcc_code?: string;
  company_retirement_fund?: string;
  company_size: number;
  opco_name?: string;
  employer_type?: string;
  company_employee_count?: number;
  company_commercial_Activity?:string;
  company_legal_organisme?:string;
  company_Convention?:string;
  

  // Contact responsable entreprise
  contact_name?: string;
  contact_first_name?: string;
  contact_position?: string;
  contact_phone?: string;
  contact_email?: string;

  // Contact RH / Comptable
  hr_contact_name?: string;
  hr_contact_first_name?: string;
  hr_contact_position?: string;
  hr_contact_phone?:    string;
  hr_contact_email?:    string;

  // Maître d'apprentissage
  master_name?: string;
  master_first_name?: string;
  
  master_phone?: string;
  master_email?: string;
  master_experience_years?: string;
  
  master_position?: string;
  master_nir?:number;
  master_apprentice_count?: number;
  master_has_permit?: boolean;

  // Signataire & mandat OPCO
  signatory?: string;
  opco_mandate?: string;

  // Missions
  missions_short_term?: string;
  missions_medium_term?: string;
  missions_long_term?: string;
  remote_work_possible?: boolean;

 

  // Autres champs
  preview_data?: Record<string, any>
  created_at?: string
  updated_at?: string
  student?: Student
  school?: School
  electronic_signature: string;            // dataURL ("data:image/png;base64,...")
  electronic_signature_date: string;       // ex. "2025-07-01T14:23:00.000Z"
}


// Service API pour les écoles
export const SchoolsAPI = {
  // Récupérer toutes les ézcoles
  async getAll(search?: string): Promise<School[]> {
    const params = new URLSearchParams()
    if (search) params.append("search", search)

    const response = await fetch(`${API_URL}/schools?${params.toString()}`)
    if (!response.ok) throw new Error("Erreur lors de la récupération des écoles")

    return response.json()
  },

  // Récupérer une école par son ID
  async getById(id: string): Promise<School> {
    const response = await fetch(`${API_URL}/schools/${id}`)
    if (!response.ok) throw new Error("Erreur lors de la récupération de l'école")

    return response.json()
  },

  // Créer une nouvelle école
  async create(school: Omit<School, "id" | "created_at" | "updated_at">): Promise<School> {
    const response = await fetch(`${API_URL}/schools`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(school),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la création de l'école")
    }

    return response.json()
  },

  // Mettre à jour une école
  async update(id: string, school: Omit<School, "id" | "created_at" | "updated_at">): Promise<School> {
    const response = await fetch(`${API_URL}/schools/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(school),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la mise à jour de l'école")
    }

    return response.json()
  },

  // Supprimer une école
  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_URL}/schools/${id}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la suppression de l'école")
    }
  },
}

// Service API pour les étudiants
export const StudentsAPI = {
  // Récupérer tous les étudiants
  async getAll(search?: string, schoolId?: string): Promise<Student[]> {
    const params = new URLSearchParams()
    if (search) params.append("search", search)
    if (schoolId) params.append("school_id", schoolId)

    const response = await fetch(`${API_URL}/students?${params.toString()}`)
    if (!response.ok) throw new Error("Erreur lors de la récupération des étudiants")

    return response.json()
  },

  // Récupérer un étudiant par son ID
  async getById(id: string): Promise<Student> {
    const response = await fetch(`${API_URL}/students/${id}`)
    if (!response.ok) throw new Error("Erreur lors de la récupération de l'étudiant")

    return response.json()
  },

  // Créer un nouvel étudiant
  async create(student: Omit<Student, "id" | "created_at" | "updated_at">): Promise<Student> {
    const response = await fetch(`${API_URL}/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(student),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la création de l'étudiant")
    }

    return response.json()
  },

  // Mettre à jour un étudiant
  async update(id: string, student: Omit<Student, "id" | "created_at" | "updated_at">): Promise<Student> {
    const response = await fetch(`${API_URL}/students/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(student),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la mise à jour de l'étudiant")
    }

    return response.json()
  },

  // Supprimer un étudiant
  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_URL}/students/${id}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la suppression de l'étudiant")
    }
  },
}

// Service API pour les contrats
export const ContractsAPI = {
  // Récupérer tous les contrats avec pagination
  async getAll(
    page = 1,
    limit = 10,
    search?: string,
    status?: string,
    studentId?: string,
    schoolId?: string,
  ): Promise<PaginatedResponse<Contract>> {
    const skip = (page - 1) * limit
    const params = new URLSearchParams()

    params.append("skip", skip.toString())
    params.append("limit", limit.toString())

    if (search) params.append("search", search)
    if (status) params.append("status", status)
    if (studentId) params.append("student_id", studentId)
    if (schoolId) params.append("school_id", schoolId)

    const response = await fetch(`${API_URL}/contracts?${params.toString()}`)
    if (!response.ok) throw new Error("Erreur lors de la récupération des contrats")

    return response.json()
  },

  // Récupérer un contrat par son ID
  async getById(id: string): Promise<Contract> {
    const response = await fetch(`${API_URL}/contracts/${id}`)
    if (!response.ok) throw new Error("Erreur lors de la récupération du contrat")

    return response.json()
  },

  // Créer un nouveau contrat
  async create(contract: Omit<Contract, "id" | "created_at" | "updated_at" | "student" | "school">): Promise<Contract> {
    const response = await fetch(`${API_URL}/contracts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contract),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la création du contrat")
    }

    return response.json()
  },

  // Mettre à jour un contrat
  async update(
    id: string,
    contract: Partial<Omit<Contract, "id" | "created_at" | "updated_at" | "student" | "school">>,
  ): Promise<Contract> {
    const response = await fetch(`${API_URL}/contracts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contract),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la mise à jour du contrat")
    }

    return response.json()
  },

  // Mettre à jour l'aperçu d'un contrat
  async updatePreview(id: string, previewData: Record<string, any>): Promise<Contract> {
    const response = await fetch(`${API_URL}/contracts/${id}/preview`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(previewData),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la mise à jour de l'aperçu du contrat")
    }

    return response.json()
  },

  // Supprimer un contrat
  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_URL}/contracts/${id}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la suppression du contrat")
    }
  },

  // Envoyer un contrat (changer son statut à "sent")
  async send(id: string): Promise<Contract> {
    return this.update(id, { status: "sent" })
  },
}

// Service API pour les fiches de pré-contrat
export const PreContractsAPI = {
  // Récupérer toutes les fiches de pré-contrat avec pagination
  async getAll(
    page = 1,
    limit = 10,
    search?: string,
    status?: string,
    studentId?: string,
    schoolId?: string,
  ): Promise<PaginatedResponse<PreContract>> {
    const skip = (page - 1) * limit
    const params = new URLSearchParams()

    params.append("skip", skip.toString())
    params.append("limit", limit.toString())

    if (search) params.append("search", search)
    if (status) params.append("status", status)
    if (studentId) params.append("student_id", studentId)
    if (schoolId) params.append("school_id", schoolId)

    const response = await fetch(`${API_URL}/precontracts?${params.toString()}`)
    if (!response.ok) throw new Error("Erreur lors de la récupération des fiches de pré-contrat")

    return response.json()
  },

  // Récupérer une fiche de pré-contrat par son ID



  // Créer une nouvelle fiche de pré-contrat
  async create(
    precontract: Omit<PreContract, "id" | "created_at" | "updated_at" | "student" | "school">,
  ): Promise<PreContract> {
    const response = await fetch(`${API_URL}/precontracts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(precontract),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la création de la fiche de pré-contrat")
    }

    return response.json()
  },

  // Mettre à jour une fiche de pré-contrat
  async update(
    id: string,
    precontract: Partial<Omit<PreContract, "id" | "created_at" | "updated_at" | "student" | "school">>,
  ): Promise<PreContract> {
    const response = await fetch(`${API_URL}/precontracts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(precontract),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la mise à jour de la fiche de pré-contrat")
    }

    return response.json()
  },

  // Mettre à jour l'aperçu d'une fiche de pré-contrat
  async updatePreview(id: string, previewData: Record<string, any>): Promise<PreContract> {
    const response = await fetch(`${API_URL}/precontracts/${id}/preview`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(previewData),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la mise à jour de l'aperçu de la fiche de pré-contrat")
    }

    return response.json()
  },

  // Supprimer une fiche de pré-contrat
  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_URL}/precontracts/${id}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Erreur lors de la suppression de la fiche de pré-contrat")
    }
  },

  // Récupérer une fiche de pré-contrat par son ID
  async getById(id: string): Promise<PreContract> {
    const response = await fetch(`${API_URL}/precontracts/${id}`)
    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.detail || "Erreur lors de la récupération de la fiche de pré-contrat")
    }
    return response.json()
  },

  // Renvoyer la fiche de pré-contrat par email
  async send(contractId: string): Promise<void> {
    // 1) on récupère l'email de l'entreprise
    const { company_email } = await this.getById(contractId);

    // 2) on appelle ta route FastAPI pour envoyer le mail
    const res = await fetch(`${API_URL}/emails/send-precontract-link`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contract_id: contractId,
        email: company_email,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || "Échec de l'envoi de l'email");
    }
  },

 
//   // … tes autres appels
  sendPdf: (id: string) =>
    fetch(`/api/emails/send-precontract-pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contract_id: id }),
    }).then(res => {
      if (!res.ok) throw new Error("Échec de l’envoi de l’aperçu PDF")
      return res.json()
    }),


}