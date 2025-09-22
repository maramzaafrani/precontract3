from fastapi import APIRouter, HTTPException, Query, Depends, Body
from typing import List, Optional
from .models import (
    SchoolCreate, SchoolDB, 
    StudentCreate, StudentDB,
    ContractCreate, ContractUpdate, ContractDB, ContractWithDetails,
    PreContractCreate, PreContractUpdate, PreContractDB, PreContractWithDetails,
    ContractStatus, PaginatedResponse
)
from .database import get_database
from datetime import datetime
import math

def get_schools_router():
    router = APIRouter()
    
    @router.post("/", response_model=SchoolDB)
    async def create_school(school: SchoolCreate):
        """Créer une nouvelle école"""
        db = get_database()
        
        # Vérifier si une école avec le même code existe déjà
        existing = await db.schools.find_one({"code": school.code})
        if existing:
            raise HTTPException(status_code=400, detail="Une école avec ce code existe déjà")
        
        school_dict = school.dict()
        school_db = SchoolDB(**school_dict)
        
        result = await db.schools.insert_one(school_db.dict())
        
        created_school = await db.schools.find_one({"_id": result.inserted_id})
        return SchoolDB(**created_school)
    
    @router.get("/", response_model=List[SchoolDB])
    async def get_schools(
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=100),
        search: Optional[str] = None
    ):
        """Récupérer la liste des écoles avec pagination et recherche"""
        db = get_database()
        
        # Construire le filtre de recherche
        query = {}
        if search:
            query = {"$or": [
                {"name": {"$regex": search, "$options": "i"}},
                {"code": {"$regex": search, "$options": "i"}}
            ]}
        
        # Récupérer les écoles avec pagination
        cursor = db.schools.find(query).skip(skip).limit(limit)
        schools = await cursor.to_list(length=limit)
        
        return [SchoolDB(**school) for school in schools]
    
    @router.get("/{school_id}", response_model=SchoolDB)
    async def get_school(school_id: str):
        """Récupérer une école par son ID"""
        db = get_database()
        
        school = await db.schools.find_one({"id": school_id})
        if not school:
            raise HTTPException(status_code=404, detail="École non trouvée")
        
        return SchoolDB(**school)
    
    @router.put("/{school_id}", response_model=SchoolDB)
    async def update_school(school_id: str, school_update: SchoolCreate):
        """Mettre à jour une école"""
        db = get_database()
        
        # Vérifier si l'école existe
        existing = await db.schools.find_one({"id": school_id})
        if not existing:
            raise HTTPException(status_code=404, detail="École non trouvée")
        
        # Vérifier si le nouveau code est déjà utilisé par une autre école
        if existing["code"] != school_update.code:
            code_exists = await db.schools.find_one({"code": school_update.code, "id": {"$ne": school_id}})
            if code_exists:
                raise HTTPException(status_code=400, detail="Une école avec ce code existe déjà")
        
        # Mettre à jour l'école
        update_data = {
            **school_update.dict(),
            "updated_at": datetime.utcnow()
        }
        
        await db.schools.update_one(
            {"id": school_id},
            {"$set": update_data}
        )
        
        updated_school = await db.schools.find_one({"id": school_id})
        return SchoolDB(**updated_school)
    
    @router.delete("/{school_id}")
    async def delete_school(school_id: str):
        """Supprimer une école"""
        db = get_database()
        
        # Vérifier si l'école existe
        existing = await db.schools.find_one({"id": school_id})
        if not existing:
            raise HTTPException(status_code=404, detail="École non trouvée")
        
        # Vérifier si des étudiants sont associés à cette école
        student_count = await db.students.count_documents({"school_id": school_id})
        if student_count > 0:
            raise HTTPException(
                status_code=400, 
                detail=f"Impossible de supprimer l'école car elle est associée à {student_count} étudiants"
            )
        
        # Supprimer l'école
        await db.schools.delete_one({"id": school_id})
        
        return {"message": "École supprimée avec succès"}
    
    return router

def get_students_router():
    router = APIRouter()
    
    @router.post("/", response_model=StudentDB)
    async def create_student(student: StudentCreate):
        """Créer un nouvel étudiant"""
        db = get_database()
        
        # Vérifier si un étudiant avec le même email existe déjà
        existing = await db.students.find_one({"email": student.email})
        if existing:
            raise HTTPException(status_code=400, detail="Un étudiant avec cet email existe déjà")
        
        # Vérifier si l'école existe
        school = await db.schools.find_one({"id": student.school_id})
        if not school:
            raise HTTPException(status_code=404, detail="École non trouvée")
        
        student_dict = student.dict()
        student_db = StudentDB(**student_dict)
        
        result = await db.students.insert_one(student_db.dict())
        
        created_student = await db.students.find_one({"_id": result.inserted_id})
        return StudentDB(**created_student)
    
    @router.get("/", response_model=List[StudentDB])
    async def get_students(
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=100),
        search: Optional[str] = None,
        school_id: Optional[str] = None
    ):
        """Récupérer la liste des étudiants avec pagination, recherche et filtrage par école"""
        db = get_database()
        
        # Construire le filtre de recherche
        query = {}
        if search:
            query["$or"] = [
                {"name": {"$regex": search, "$options": "i"}},
                {"first_name": {"$regex": search, "$options": "i"}},
                {"email": {"$regex": search, "$options": "i"}}
            ]
        
        if school_id:
            query["school_id"] = school_id
        
        # Récupérer les étudiants avec pagination
        cursor = db.students.find(query).skip(skip).limit(limit)
        students = await cursor.to_list(length=limit)
        
        return [StudentDB(**student) for student in students]
    
    @router.get("/{student_id}", response_model=StudentDB)
    async def get_student(student_id: str):
        """Récupérer un étudiant par son ID"""
        db = get_database()
        
        student = await db.students.find_one({"id": student_id})
        if not student:
            raise HTTPException(status_code=404, detail="Étudiant non trouvé")
        
        return StudentDB(**student)
    
    @router.put("/{student_id}", response_model=StudentDB)
    async def update_student(student_id: str, student_update: StudentCreate):
        """Mettre à jour un étudiant"""
        db = get_database()
        
        # Vérifier si l'étudiant existe
        existing = await db.students.find_one({"id": student_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Étudiant non trouvé")
        
        # Vérifier si le nouvel email est déjà utilisé par un autre étudiant
        if existing["email"] != student_update.email:
            email_exists = await db.students.find_one({"email": student_update.email, "id": {"$ne": student_id}})
            if email_exists:
                raise HTTPException(status_code=400, detail="Un étudiant avec cet email existe déjà")
        
        # Vérifier si l'école existe
        school = await db.schools.find_one({"id": student_update.school_id})
        if not school:
            raise HTTPException(status_code=404, detail="École non trouvée")
        
        # Mettre à jour l'étudiant
        update_data = {
            **student_update.dict(),
            "updated_at": datetime.utcnow()
        }
        
        await db.students.update_one(
            {"id": student_id},
            {"$set": update_data}
        )
        
        updated_student = await db.students.find_one({"id": student_id})
        return StudentDB(**updated_student)
    
    @router.delete("/{student_id}")
    async def delete_student(student_id: str):
        """Supprimer un étudiant"""
        db = get_database()
        
        # Vérifier si l'étudiant existe
        existing = await db.students.find_one({"id": student_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Étudiant non trouvé")
        
        # Vérifier si des contrats sont associés à cet étudiant
        contract_count = await db.contracts.count_documents({"student_id": student_id})
        if contract_count > 0:
            raise HTTPException(
                status_code=400, 
                detail=f"Impossible de supprimer l'étudiant car il est associé à {contract_count} contrats"
            )
        
        # Vérifier si des fiches de pré-contrat sont associées à cet étudiant
        precontract_count = await db.precontracts.count_documents({"student_id": student_id})
        if precontract_count > 0:
            raise HTTPException(
                status_code=400, 
                detail=f"Impossible de supprimer l'étudiant car il est associé à {precontract_count} fiches de pré-contrat"
            )
        
        # Supprimer l'étudiant
        await db.students.delete_one({"id": student_id})
        
        return {"message": "Étudiant supprimé avec succès"}
    
    return router

def get_contracts_router():
    router = APIRouter()
    
    @router.post("/", response_model=ContractDB)
    async def create_contract(contract: ContractCreate):
        """Créer un nouveau contrat"""
        db = get_database()
        
        # Vérifier si l'étudiant existe
        student = await db.students.find_one({"id": contract.student_id})
        if not student:
            raise HTTPException(status_code=404, detail="Étudiant non trouvé")
        
        contract_dict = contract.dict()
        contract_db = ContractDB(**contract_dict)
        
        # Par défaut, initialiser preview_data à la même valeur que form_data
        contract_db.preview_data = contract.form_data.copy() if contract.form_data else {}
        
        result = await db.contracts.insert_one(contract_db.dict())
        
        created_contract = await db.contracts.find_one({"_id": result.inserted_id})
        return ContractDB(**created_contract)
    
    @router.get("/", response_model=PaginatedResponse)
    async def get_contracts(
        skip: int = Query(0, ge=0),
        limit: int = Query(10, ge=1, le=100),
        search: Optional[str] = None,
        status: Optional[ContractStatus] = None,
        student_id: Optional[str] = None,
        school_id: Optional[str] = None
    ):
        """
        Récupérer la liste des contrats avec pagination, recherche et filtrage
        """
        db = get_database()
        
        # Construire le filtre de recherche
        query = {}
        
        if status:
            query["status"] = status
        
        if student_id:
            query["student_id"] = student_id
        
        # Si on filtre par école, il faut d'abord récupérer les étudiants de cette école
        students_in_school = []
        if school_id:
            cursor = db.students.find({"school_id": school_id})
            students = await cursor.to_list(length=1000)
            students_in_school = [student["id"] for student in students]
            if students_in_school:
                query["student_id"] = {"$in": students_in_school}
            else:
                # Si aucun étudiant n'est trouvé pour cette école, retourner une liste vide
                return {
                    "items": [],
                    "total": 0,
                    "page": 1,
                    "size": limit,
                    "pages": 0
                }
        
        if search:
            # Recherche dans les données du formulaire (supposant que company_name pourrait être stocké dedans)
            # Aussi, on recherche les étudiants correspondants pour inclure leurs contrats
            student_cursor = db.students.find({"$or": [
                {"name": {"$regex": search, "$options": "i"}},
                {"first_name": {"$regex": search, "$options": "i"}}
            ]})
            matching_students = await student_cursor.to_list(length=100)
            matching_student_ids = [student["id"] for student in matching_students]
            
            search_conditions = [
                {"company_name": {"$regex": search, "$options": "i"}},
                {"company_email": {"$regex": search, "$options": "i"}}
            ]
            
            if matching_student_ids:
                search_conditions.append({"student_id": {"$in": matching_student_ids}})
            
            if "student_id" in query and query["student_id"] in matching_student_ids:
                # Si on filtre déjà par étudiant et qu'il correspond à la recherche, 
                # on peut supprimer cette partie de la requête car elle est redondante
                del query["student_id"]
                
            query["$or"] = search_conditions
        
        # Compter le nombre total de contrats correspondant à la requête
        total = await db.contracts.count_documents(query)
        
        # Calculer le nombre de pages
        page = skip // limit + 1
        pages = math.ceil(total / limit) if total > 0 else 0
        
        # Récupérer les contrats avec pagination
        cursor = db.contracts.find(query).sort("created_at", -1).skip(skip).limit(limit)
        contracts = await cursor.to_list(length=limit)
        
        # Récupérer les détails des étudiants pour chaque contrat
        contracts_with_details = []
        
        for contract in contracts:
            contract_data = ContractDB(**contract)
            
            # Récupérer les détails de l'étudiant
            student = await db.students.find_one({"id": contract_data.student_id})
            if not student:
                # Si l'étudiant n'existe pas, on passe au contrat suivant
                continue
            
            student_data = StudentDB(**student)
            
            # Récupérer les détails de l'école de l'étudiant
            school = await db.schools.find_one({"id": student_data.school_id})
            if not school:
                # Si l'école n'existe pas, on passe au contrat suivant
                continue
            
            school_data = SchoolDB(**school)
            
            # Construire l'objet contrat avec les détails
            contract_with_details = {
                **contract_data.dict(),
                "student": student_data.dict(),
                "school": school_data.dict()
            }
            
            contracts_with_details.append(contract_with_details)
        
        return {
            "items": contracts_with_details,
            "total": total,
            "page": page,
            "size": limit,
            "pages": pages
        }
    
    @router.get("/{contract_id}", response_model=ContractWithDetails)
    async def get_contract(contract_id: str):
        """Récupérer un contrat par son ID avec les détails de l'étudiant et de l'école"""
        db = get_database()
        
        contract = await db.contracts.find_one({"id": contract_id})
        if not contract:
            raise HTTPException(status_code=404, detail="Contrat non trouvé")
        
        contract_data = ContractDB(**contract)
        
        # Récupérer les détails de l'étudiant
        student = await db.students.find_one({"id": contract_data.student_id})
        if not student:
            raise HTTPException(status_code=404, detail="Étudiant associé non trouvé")
        
        student_data = StudentDB(**student)
        
        # Récupérer les détails de l'école
        school = await db.schools.find_one({"id": student_data.school_id})
        if not school:
            raise HTTPException(status_code=404, detail="École associée non trouvée")
        
        school_data = SchoolDB(**school)
        
        # Construire l'objet contrat avec les détails
        contract_with_details = {
            **contract_data.dict(),
            "student": student_data.dict(),
            "school": school_data.dict()
        }
        
        return contract_with_details
    
    @router.put("/{contract_id}", response_model=ContractDB)
    async def update_contract(contract_id: str, contract_update: ContractUpdate):
        """Mettre à jour un contrat"""
        db = get_database()
        
        # Vérifier si le contrat existe
        existing = await db.contracts.find_one({"id": contract_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Contrat non trouvé")
        
        # Préparer les données de mise à jour
        update_data = {k: v for k, v in contract_update.dict().items() if v is not None}
        update_data["updated_at"] = datetime.utcnow()
        
        # Si le statut est mis à jour à "sent", enregistrer la date d'envoi
        if "status" in update_data and update_data["status"] == ContractStatus.SENT:
            update_data["sent_at"] = datetime.utcnow()
        
        # Mettre à jour le contrat
        await db.contracts.update_one(
            {"id": contract_id},
            {"$set": update_data}
        )
        
        updated_contract = await db.contracts.find_one({"id": contract_id})
        return ContractDB(**updated_contract)
    
    @router.put("/{contract_id}/preview", response_model=ContractDB)
    async def update_contract_preview(
        contract_id: str, 
        preview_data: dict = Body(...)
    ):
        """Mettre à jour l'aperçu du contrat"""
        db = get_database()
        
        # Vérifier si le contrat existe
        existing = await db.contracts.find_one({"id": contract_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Contrat non trouvé")
        
        # Mettre à jour l'aperçu du contrat
        update_data = {
            "preview_data": preview_data,
            "updated_at": datetime.utcnow()
        }
        
        await db.contracts.update_one(
            {"id": contract_id},
            {"$set": update_data}
        )
        
        updated_contract = await db.contracts.find_one({"id": contract_id})
        return ContractDB(**updated_contract)
    
    @router.delete("/{contract_id}")
    async def delete_contract(contract_id: str):
        """Supprimer un contrat"""
        db = get_database()
        
        # Vérifier si le contrat existe
        existing = await db.contracts.find_one({"id": contract_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Contrat non trouvé")
        
        # Supprimer le contrat
        await db.contracts.delete_one({"id": contract_id})
        
        return {"message": "Contrat supprimé avec succès"}
    
    return router

def get_precontracts_router():
    router = APIRouter()
    
    @router.post("/", response_model=PreContractDB)
    async def create_precontract(precontract: PreContractCreate):
        """Créer une nouvelle fiche de pré-contrat"""
        db = get_database()
        
        # Vérifier si l'étudiant existe
        student = await db.students.find_one({"id": precontract.student_id})
        if not student:
            raise HTTPException(status_code=404, detail="Étudiant non trouvé")
        
        precontract_dict = precontract.dict()
        precontract_db = PreContractDB(**precontract_dict)
        
        # Initialiser preview_data si nécessaire
        precontract_db.preview_data = {}
        
        result = await db.precontracts.insert_one(precontract_db.dict())
        
        created_precontract = await db.precontracts.find_one({"_id": result.inserted_id})
        return PreContractDB(**created_precontract)
    
    @router.get("/", response_model=PaginatedResponse)
    async def get_precontracts(
        skip: int = Query(0, ge=0),
        limit: int = Query(10, ge=1, le=100),
        search: Optional[str] = None,
        status: Optional[ContractStatus] = None,
        student_id: Optional[str] = None,
        school_id: Optional[str] = None
    ):
        """
        Récupérer la liste des fiches de pré-contrat avec pagination, recherche et filtrage
        """
        db = get_database()
        
        # Construire le filtre de recherche
        query = {}
        
        if status:
            query["status"] = status
        
        if student_id:
            query["student_id"] = student_id
        
        # Si on filtre par école, il faut d'abord récupérer les étudiants de cette école
        students_in_school = []
        if school_id:
            cursor = db.students.find({"school_id": school_id})
            students = await cursor.to_list(length=1000)
            students_in_school = [student["id"] for student in students]
            if students_in_school:
                query["student_id"] = {"$in": students_in_school}
            else:
                # Si aucun étudiant n'est trouvé pour cette école, retourner une liste vide
                return {
                    "items": [],
                    "total": 0,
                    "page": 1,
                    "size": limit,
                    "pages": 0
                }
        
        if search:
            # Recherche dans les noms d'étudiants, noms d'entreprises, etc.
            student_cursor = db.students.find({"$or": [
                {"name": {"$regex": search, "$options": "i"}},
                {"first_name": {"$regex": search, "$options": "i"}}
            ]})
            matching_students = await student_cursor.to_list(length=100)
            matching_student_ids = [student["id"] for student in matching_students]
            
            search_conditions = [
                {"company_name": {"$regex": search, "$options": "i"}},
                {"company_email": {"$regex": search, "$options": "i"}},
                {"student_name": {"$regex": search, "$options": "i"}},
                {"student_first_name": {"$regex": search, "$options": "i"}}
            ]
            
            if matching_student_ids:
                search_conditions.append({"student_id": {"$in": matching_student_ids}})
            
            if "student_id" in query and query["student_id"] in matching_student_ids:
                del query["student_id"]
                
            query["$or"] = search_conditions
        
        # Compter le nombre total de fiches de pré-contrat correspondant à la requête
        total = await db.precontracts.count_documents(query)
        
        # Calculer le nombre de pages
        page = skip // limit + 1
        pages = math.ceil(total / limit) if total > 0 else 0
        
        # Récupérer les fiches de pré-contrat avec pagination
        cursor = db.precontracts.find(query).sort("created_at", -1).skip(skip).limit(limit)
        precontracts = await cursor.to_list(length=limit)
        
        # Récupérer les détails des étudiants pour chaque fiche de pré-contrat
        precontracts_with_details = []
        
        for precontract in precontracts:
            precontract_data = PreContractDB(**precontract)
            
            # Récupérer les détails de l'étudiant
            student = await db.students.find_one({"id": precontract_data.student_id})
            if not student:
                continue
            
            student_data = StudentDB(**student)
            
            # Récupérer les détails de l'école
            school = await db.schools.find_one({"id": student_data.school_id})
            if not school:
                continue
            
            school_data = SchoolDB(**school)
            
            # Construire l'objet fiche de pré-contrat avec les détails
            precontract_with_details = {
                **precontract_data.dict(),
                "student": student_data.dict(),
                "school": school_data.dict()
            }
            
            precontracts_with_details.append(precontract_with_details)
        
        return {
            "items": precontracts_with_details,
            "total": total,
            "page": page,
            "size": limit,
            "pages": pages
        }
    
    @router.get("/{precontract_id}", response_model=PreContractWithDetails)
    async def get_precontract(precontract_id: str):
        """Récupérer une fiche de pré-contrat par son ID avec les détails de l'étudiant et de l'école"""
        db = get_database()
        
        precontract = await db.precontracts.find_one({"id": precontract_id})
        if not precontract:
            raise HTTPException(status_code=404, detail="Fiche de pré-contrat non trouvée")
        
        precontract_data = PreContractDB(**precontract)
        
        # Récupérer les détails de l'étudiant
        student = await db.students.find_one({"id": precontract_data.student_id})
        if not student:
            raise HTTPException(status_code=404, detail="Étudiant associé non trouvé")
        
        student_data = StudentDB(**student)
        
        # Récupérer les détails de l'école
        school = await db.schools.find_one({"id": student_data.school_id})
        if not school:
            raise HTTPException(status_code=404, detail="École associée non trouvée")
        
        school_data = SchoolDB(**school)
        
        # Construire l'objet fiche de pré-contrat avec les détails
        precontract_with_details = {
            **precontract_data.dict(),
            "student": student_data.dict(),
            "school": school_data.dict()
        }
        
        return precontract_with_details
    
    @router.put("/{precontract_id}", response_model=PreContractDB)
    async def update_precontract(precontract_id: str, precontract_update: PreContractUpdate):
        """Mettre à jour une fiche de pré-contrat"""
        db = get_database()
        
        # Vérifier si la fiche de pré-contrat existe
        existing = await db.precontracts.find_one({"id": precontract_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Fiche de pré-contrat non trouvée")
        
        # Préparer les données de mise à jour
        update_data = {k: v for k, v in precontract_update.dict().items() if v is not None}
        update_data["updated_at"] = datetime.utcnow()
        
        # Si le statut est mis à jour à "sent", enregistrer la date d'envoi
        if "status" in update_data and update_data["status"] == ContractStatus.SENT:
            update_data["sent_at"] = datetime.utcnow()
        
        # Mettre à jour la fiche de pré-contrat
        await db.precontracts.update_one(
            {"id": precontract_id},
            {"$set": update_data}
        )
        
        updated_precontract = await db.precontracts.find_one({"id": precontract_id})
        return PreContractDB(**updated_precontract)
    
    @router.put("/{precontract_id}/preview", response_model=PreContractDB)
    async def update_precontract_preview(
        precontract_id: str, 
        preview_data: dict = Body(...)
    ):
        """Mettre à jour l'aperçu de la fiche de pré-contrat"""
        db = get_database()
        
        # Vérifier si la fiche de pré-contrat existe
        existing = await db.precontracts.find_one({"id": precontract_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Fiche de pré-contrat non trouvée")
        
        # Mettre à jour l'aperçu de la fiche de pré-contrat
        update_data = {
            "preview_data": preview_data,
            "updated_at": datetime.utcnow()
        }
        
        await db.precontracts.update_one(
            {"id": precontract_id},
            {"$set": update_data}
        )
        
        updated_precontract = await db.precontracts.find_one({"id": precontract_id})
        return PreContractDB(**updated_precontract)
    
    @router.delete("/{precontract_id}")
    async def delete_precontract(precontract_id: str):
        """Supprimer une fiche de pré-contrat"""
        db = get_database()
        
        # Vérifier si la fiche de pré-contrat existe
        existing = await db.precontracts.find_one({"id": precontract_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Fiche de pré-contrat non trouvée")
        
        # Supprimer la fiche de pré-contrat
        await db.precontracts.delete_one({"id": precontract_id})
        
        return {"message": "Fiche de pré-contrat supprimée avec succès"}
    
    return router
