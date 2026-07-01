from app.database import Base, engine, SessionLocal
from app.models import User, Student
from app.auth import hash_password

def init_database():
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if users exist
        admin_user = db.query(User).filter(User.email == "admin@example.com").first()
        if not admin_user:
            print("Seeding administrative accounts...")
            admin = User(
                email="admin@example.com",
                full_name="System Administrator",
                hashed_password=hash_password("admin123"),
                is_admin=True
            )
            staff = User(
                email="staff@example.com",
                full_name="Registrar Staff",
                hashed_password=hash_password("staff123"),
                is_admin=False
            )
            db.add(admin)
            db.add(staff)
            
        # Check if students exist
        student_count = db.query(Student).count()
        if student_count == 0:
            print("Seeding sample student list...")
            students = [
                Student(
                    first_name="Alice",
                    last_name="Johnson",
                    email="alice.j@example.com",
                    phone="555-0199",
                    enrollment_number="CS-2025-001",
                    department="Computer Science",
                    status="Active",
                    gpa=3.82
                ),
                Student(
                    first_name="Bob",
                    last_name="Smith",
                    email="bob.s@example.com",
                    phone="555-0122",
                    enrollment_number="ME-2025-002",
                    department="Mechanical Engineering",
                    status="Active",
                    gpa=3.12
                ),
                Student(
                    first_name="Charlie",
                    last_name="Davis",
                    email="charlie.d@example.com",
                    phone="555-0134",
                    enrollment_number="EE-2025-003",
                    department="Electrical Engineering",
                    status="Graduated",
                    gpa=3.95
                ),
                Student(
                    first_name="Diana",
                    last_name="Miller",
                    email="diana.m@example.com",
                    phone="555-0145",
                    enrollment_number="CS-2025-004",
                    department="Computer Science",
                    status="Active",
                    gpa=2.85
                ),
                Student(
                    first_name="Ethan",
                    last_name="Wilson",
                    email="ethan.w@example.com",
                    phone="555-0156",
                    enrollment_number="CE-2025-005",
                    department="Civil Engineering",
                    status="Suspended",
                    gpa=2.10
                ),
                Student(
                    first_name="Fiona",
                    last_name="Clark",
                    email="fiona.c@example.com",
                    phone="555-0167",
                    enrollment_number="CS-2025-006",
                    department="Computer Science",
                    status="Active",
                    gpa=3.65
                ),
                Student(
                    first_name="George",
                    last_name="Harris",
                    email="george.h@example.com",
                    phone="555-0178",
                    enrollment_number="ME-2025-007",
                    department="Mechanical Engineering",
                    status="Graduated",
                    gpa=3.40
                ),
                Student(
                    first_name="Hannah",
                    last_name="Lewis",
                    email="hannah.l@example.com",
                    phone="555-0189",
                    enrollment_number="EE-2025-008",
                    department="Electrical Engineering",
                    status="Active",
                    gpa=3.75
                ),
                Student(
                    first_name="Ian",
                    last_name="Martin",
                    email="ian.m@example.com",
                    phone="555-0190",
                    enrollment_number="CE-2025-009",
                    department="Civil Engineering",
                    status="Active",
                    gpa=2.90
                ),
                Student(
                    first_name="Julia",
                    last_name="Roberts",
                    email="julia.r@example.com",
                    phone="555-0210",
                    enrollment_number="CS-2025-010",
                    department="Computer Science",
                    status="Graduated",
                    gpa=3.88
                ),
                Student(
                    first_name="Kevin",
                    last_name="Thomas",
                    email="kevin.t@example.com",
                    phone="555-0220",
                    enrollment_number="ME-2025-011",
                    department="Mechanical Engineering",
                    status="Active",
                    gpa=3.25
                ),
                Student(
                    first_name="Laura",
                    last_name="White",
                    email="laura.w@example.com",
                    phone="555-0230",
                    enrollment_number="EE-2025-012",
                    department="Electrical Engineering",
                    status="Active",
                    gpa=3.50
                )
            ]
            for s in students:
                db.add(s)
                
        db.commit()
        print("Database initialization and seeding completed successfully.")
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    init_database()
