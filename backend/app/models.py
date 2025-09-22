from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum
import uuid


class ContractStatus(str, Enum):
    DRAFT = "draft"
    SENT = "sent"
    SIGNED = "signed"
    REJECTED = "rejected"


class SchoolBase(BaseModel):
    name: str
    code: str


class SchoolCreate(SchoolBase):
    pass


class SchoolDB(SchoolBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "name": "École Polytechnique",
                "code": "POLY",
                "created_at": "2023-01-01T00:00:00",
                "updated_at": "2023-01-01T00:00:00"
            }
        }


class StudentBase(BaseModel):
    name: str
    first_name: str  # Ajout du prénom
    email: EmailStr
    school_id: str


class StudentCreate(StudentBase):
    pass


class StudentDB(StudentBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "name": "Dupont",
                "first_name": "Jean",
                "email": "jean.dupont@example.com",
                "school_id": "550e8400-e29b-41d4-a716-446655440000",
                "created_at": "2023-01-01T00:00:00",
                "updated_at": "2023-01-01T00:00:00"
            }
        }


class ContractBase(BaseModel):
    student_id: str
    company_name: str
    company_email: EmailStr
    status: ContractStatus = ContractStatus.DRAFT
    form_data: Dict[str, Any] = Field(default_factory=dict)


class ContractCreate(ContractBase):
    pass


class ContractUpdate(BaseModel):
    company_name: Optional[str] = None
    company_email: Optional[EmailStr] = None
    status: Optional[ContractStatus] = None
    form_data: Optional[Dict[str, Any]] = None


class ContractDB(ContractBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    preview_data: Optional[Dict[str, Any]] = None

    class Config:
        schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "student_id": "550e8400-e29b-41d4-a716-446655440000",
                "company_name": "Entreprise XYZ",
                "company_email": "contact@xyz.com",
                "status": "sent",
                "form_data": {
                    "start_date": "2023-09-01",
                    "end_date": "2024-09-01",
                    "position": "Développeur"
                },
                "preview_data": {
                    "formatted_contract": "Contenu du contrat formaté"
                },
                "created_at": "2023-01-01T00:00:00",
                "updated_at": "2023-01-01T00:00:00"
            }
        }


class ContractWithDetails(ContractDB):
    student: StudentDB
    school: SchoolDB


class PreContractBase(BaseModel):
    # ——— Déjà présent ———
    student_id: Optional[str] = None
    company_name: Optional[str] = None
    company_email: Optional[EmailStr] = None
    status: Optional[ContractStatus] = None

    student_name: Optional[str] = None
    student_first_name: Optional[str] = None
    student_birth_date: Optional[str] = None

    training_name: Optional[str] = None
    class_name: Optional[str] = None
    block_number: Optional[str] = None
    group: Optional[str] = None  
    training_start_date : Optional[str] = None  
    training_end_date:Optional[str] = None

    position: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    weekly_duration: Optional[str] = None

    previous_contract: Optional[bool] = None
    rqth: Optional[bool] = None
    high_level_athlete: Optional[bool] = None

    # ——— Salaire (vous aviez jusque l’année 3) ———
    salary_year1_percent: Optional[str] = None
    salary_year1_amount: Optional[str] = None
    salary_year2_percent: Optional[str] = None
    salary_year2_amount: Optional[str] = None
    salary_year3_percent: Optional[str] = None
    salary_year3_amount: Optional[str] = None

    # ——— Informations de l’entreprise ———
    company_commercial_name: Optional[str] = None
    company_legal_name: Optional[str] = None
    company_siret: Optional[str] = None
    company_address: Optional[str] = None
    company_postal_code: Optional[str] = None
    company_city: Optional[str] = None
    company_retirement_fund: Optional[str] = None

    # — Ajouts pour le siège social, téléphone… —  
    company_head_office_address: Optional[str] = None
    company_head_office_postal_code: Optional[str] = None
    company_head_office_city: Optional[str] = None
    company_phone: Optional[str] = None
    company_size:Optional[int] = None
    company_commercial_Activity:Optional[str] = None
    company_legal_organisme:Optional[str] = None
    company_Convention:Optional[str] = None
    telephone:  Optional[str] = None 

    # ——— Contact Responsable entreprise ———
    contact_name: Optional[str] = None
    contact_first_name: Optional[str] = None
    contact_position: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    employer_type:Optional[str] = None
   

    # ——— Contact RH / Comptable ———  
    hr_contact_name: Optional[str] = None
    hr_contact_first_name: Optional[str] = None
    hr_contact_position: Optional[str] = None
    hr_contact_phone: Optional[str] = None
    hr_contact_email: Optional[EmailStr] = None
    company_naf_code:Optional[str] = None
    company_idcc_code:Optional[str] = None


    # ——— Maître d’apprentissage ———
    master_name: Optional[str] = None
    master_first_name: Optional[str] = None
   
    master_phone: Optional[str] = None
    master_email: Optional[str] = None
    master_experience_years: Optional[str] = None
    master_has_permit: Optional[bool] = None

    # — Ajouts pour le maître d’apprentissage —  
    master_position: Optional[str] = None
    master_nir:Optional[str] = None
    master_apprentice_count: Optional[int] = None

    # ——— Formation continue ———  
    training_project: Optional[str] = None
    training_cost: Optional[float] = None
    training_opco_coverage: Optional[float] = None
    financing_email: Optional[EmailStr] = None

    # ——— Signataire & Mandat OPCO ———  
    signatory: Optional[str] = None
    opco_mandate: Optional[str] = None

    # ——— Missions (si besoin) ———  
    missions_short_term: Optional[str] = None
    missions_medium_term: Optional[str] = None
    missions_long_term: Optional[str] = None
    remote_work_possible: Optional[bool] = None
    electronic_signature:Optional[str] = None
    electronic_signature_date:Optional[str] = None


class PreContractCreate(PreContractBase):
    pass


class PreContractUpdate(BaseModel):
    company_name: Optional[str] = None
    company_email: Optional[EmailStr] = None
    status: Optional[ContractStatus] = None
    
    # Tous les autres champs sont optionnels
    student_birth_date: Optional[str] = None
    training_name: Optional[str] = None
    class_name: Optional[str] = None
    block_number: Optional[str] = None
    position: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    training_start_date : Optional[str] = None  
    training_end_date:Optional[str] = None
    group: Optional[str] = None 
    telephone:  Optional[str] = None 
    previous_contract: Optional[bool] = None
    rqth:              Optional[bool] = None
    high_level_athlete:Optional[bool] = None
    weekly_duration: Optional[str] = None
    salary_year1_percent: Optional[str] = None
    salary_year1_amount: Optional[str] = None
    salary_year2_percent: Optional[str] = None
    salary_year2_amount: Optional[str] = None
    salary_year3_percent: Optional[str] = None
    salary_year3_amount: Optional[str] = None
    signatory: Optional[str] = None
    opco_mandate: Optional[str] = None
    company_commercial_name: Optional[str] = None
    company_legal_name: Optional[str] = None
    company_siret: Optional[str] = None
    company_address: Optional[str] = None
    company_postal_code: Optional[str] = None
    company_city: Optional[str] = None
    contact_name: Optional[str] = None
    contact_first_name: Optional[str] = None
    contact_position: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    master_name: Optional[str] = None
    master_first_name: Optional[str] = None
    master_nir:Optional[str] = None
    master_phone: Optional[str] = None
    master_email: Optional[str] = None
    master_experience_years: Optional[str] = None
    master_highest_diploma: Optional[str] = None
    master_has_permit: Optional[bool] = None
    missions_short_term: Optional[str] = None
    missions_medium_term: Optional[str] = None
    missions_long_term: Optional[str] = None
    remote_work_possible: Optional[bool] = None
    training_project: Optional[str] = None
    training_cost: Optional[float] = None
    training_opco_coverage: Optional[float] = None
    financing_email: Optional[EmailStr] = None
    company_head_office_address: Optional[str] = None
    company_head_office_postal_code: Optional[str] = None
    company_head_office_city: Optional[str] = None
    company_phone: Optional[str] = None
    company_size:Optional[int] = None
    company_naf_code:Optional[str] = None
    company_idcc_code:Optional[str] = None 
    company_retirement_fund: Optional[str] = None
    employer_type:Optional[str] = None
    hr_contact_position: Optional[str] = None
    hr_contact_phone: Optional[str] = None
    hr_contact_email: Optional[EmailStr] = None
    hr_contact_name: Optional[str] = None
    hr_contact_first_name: Optional[str] = None
    master_apprentice_count: Optional[int] = None
    master_position: Optional[str] = None
    electronic_signature:Optional[str] = None
    electronic_signature_date:Optional[str] = None
    company_commercial_Activity:Optional[str] = None
    company_legal_organisme:Optional[str] = None
    company_Convention:Optional[str] = None

  
    
   



class PreContractDB(PreContractBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    preview_data: Optional[Dict[str, Any]] = None

    class Config:
        schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "student_id": "550e8400-e29b-41d4-a716-446655440000",
                "student_name": "Dupont",
                "student_first_name": "Jean",
                "company_name": "Entreprise XYZ",
                "company_email": "contact@xyz.com",
                "status": "sent",
                "created_at": "2023-01-01T00:00:00",
                "updated_at": "2023-01-01T00:00:00"
            }
        }


class PreContractWithDetails(PreContractDB):
    student: StudentDB
    school: SchoolDB


class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    size: int
    pages: int
