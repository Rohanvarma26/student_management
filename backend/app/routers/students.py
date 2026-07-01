from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from typing import Optional
from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/students", tags=["Students"])

@router.get("/stats/summary", response_model=schemas.DashboardStats)
def get_stats_summary(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    total_students = db.query(models.Student).count()
    active_students = db.query(models.Student).filter(models.Student.status == "Active").count()
    graduated_students = db.query(models.Student).filter(models.Student.status == "Graduated").count()
    
    # Calculate average GPA
    avg_gpa_result = db.query(func.avg(models.Student.gpa)).scalar()
    average_gpa = round(float(avg_gpa_result), 2) if avg_gpa_result is not None else 0.0

    # Department distribution
    dept_stats = (
        db.query(models.Student.department, func.count(models.Student.id))
        .group_by(models.Student.department)
        .all()
    )
    
    department_stats = [
        schemas.DepartmentStat(department=dept, count=count)
        for dept, count in dept_stats
    ]

    return schemas.DashboardStats(
        total_students=total_students,
        active_students=active_students,
        graduated_students=graduated_students,
        average_gpa=average_gpa,
        department_stats=department_stats
    )

@router.get("/", response_model=schemas.PaginatedStudentResponse)
def get_students(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Page size"),
    search: Optional[str] = Query(None, description="Search term for name, email or roll number"),
    department: Optional[str] = Query(None, description="Filter by department"),
    status: Optional[str] = Query(None, description="Filter by status"),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.Student)

    # Search filter
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                models.Student.first_name.like(search_filter),
                models.Student.last_name.like(search_filter),
                models.Student.email.like(search_filter),
                models.Student.enrollment_number.like(search_filter)
            )
        )

    # Department filter
    if department:
        query = query.filter(models.Student.department == department)

    # Status filter
    if status:
        query = query.filter(models.Student.status == status)

    total = query.count()
    
    # Compute pagination parameters
    offset = (page - 1) * size
    pages = (total + size - 1) // size if total > 0 else 0

    students = query.order_by(models.Student.created_at.desc()).offset(offset).limit(size).all()

    return schemas.PaginatedStudentResponse(
        total=total,
        page=page,
        size=size,
        pages=pages,
        items=students
    )

@router.get("/{student_id}", response_model=schemas.StudentResponse)
def get_student(
    student_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with ID {student_id} not found"
        )
    return student

@router.post("/", response_model=schemas.StudentResponse, status_code=status.HTTP_201_CREATED)
def create_student(
    request: schemas.StudentCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Check for duplicate email
    existing_email = db.query(models.Student).filter(models.Student.email == request.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student with this email already exists"
        )

    # Check for duplicate enrollment number
    existing_roll = db.query(models.Student).filter(models.Student.enrollment_number == request.enrollment_number).first()
    if existing_roll:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student with this enrollment number already exists"
        )

    db_student = models.Student(
        first_name=request.first_name,
        last_name=request.last_name,
        email=request.email,
        phone=request.phone,
        enrollment_number=request.enrollment_number,
        department=request.department,
        status=request.status,
        gpa=request.gpa
    )
    db.add(db_student)
    db.commit()
    db.refresh(db_student)
    return db_student

@router.put("/{student_id}", response_model=schemas.StudentResponse)
def update_student(
    student_id: int,
    request: schemas.StudentUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not db_student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with ID {student_id} not found"
        )

    update_data = request.model_dump(exclude_unset=True)

    # Check email uniqueness if modified
    if "email" in update_data and update_data["email"] != db_student.email:
        existing_email = db.query(models.Student).filter(models.Student.email == update_data["email"]).first()
        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Student with this email already exists"
            )

    # Check enrollment number uniqueness if modified
    if "enrollment_number" in update_data and update_data["enrollment_number"] != db_student.enrollment_number:
        existing_roll = db.query(models.Student).filter(models.Student.enrollment_number == update_data["enrollment_number"]).first()
        if existing_roll:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Student with this enrollment number already exists"
            )

    for key, value in update_data.items():
        setattr(db_student, key, value)

    db.commit()
    db.refresh(db_student)
    return db_student

@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(
    student_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not db_student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with ID {student_id} not found"
        )
    
    db.delete(db_student)
    db.commit()
    return None
