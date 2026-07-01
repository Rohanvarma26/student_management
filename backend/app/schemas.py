from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    is_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class TokenData(BaseModel):
    email: Optional[str] = None
    is_admin: Optional[bool] = False

# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=50)
    last_name: str = Field(..., min_length=1, max_length=50)
    email: EmailStr
    phone: Optional[str] = Field(None, max_length=20)
    enrollment_number: str = Field(..., min_length=3, max_length=50)
    department: str = Field(..., min_length=2, max_length=100)
    status: str = Field("Active", max_length=50)
    gpa: float = Field(0.0, ge=0.0, le=4.0)

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=50)
    last_name: Optional[str] = Field(None, min_length=1, max_length=50)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=20)
    enrollment_number: Optional[str] = Field(None, min_length=3, max_length=50)
    department: Optional[str] = Field(None, min_length=2, max_length=100)
    status: Optional[str] = Field(None, max_length=50)
    gpa: Optional[float] = Field(None, ge=0.0, le=4.0)

class StudentResponse(StudentBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class PaginatedStudentResponse(BaseModel):
    total: int
    page: int
    size: int
    pages: int
    items: List[StudentResponse]

# Dashboard Stats Schemas
class DepartmentStat(BaseModel):
    department: str
    count: int

class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    graduated_students: int
    average_gpa: float
    department_stats: List[DepartmentStat]
