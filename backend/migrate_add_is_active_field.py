#!/usr/bin/env python3
"""
Migration script to add missing 'is_active: true' field to students who don't have it.
This fixes the issue where bulk-imported students are missing the is_active field.
"""
import asyncio
import os
import sys
from datetime import datetime
from dotenv import load_dotenv
from pathlib import Path

# Add the current directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Load environment variables 
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from database import connect_to_mongo, close_mongo_connection, DatabaseOperations

async def migrate_students_missing_is_active():
    """Add missing 'is_active: true' field to students who don't have it"""
    
    print("🔄 Starting migration to add missing 'is_active' fields to students...")
    
    try:
        # Find all students that don't have an 'is_active' field
        students_without_is_active = await DatabaseOperations.find_many(
            "students",
            {"is_active": {"$exists": False}},
            limit=None  # Get all students without is_active field
        )
        
        print(f"📊 Found {len(students_without_is_active)} students without 'is_active' field")
        
        if len(students_without_is_active) == 0:
            print("✅ All students already have 'is_active' field. No migration needed.")
            return
        
        # Update each student with is_active: true
        updated_count = 0
        for student in students_without_is_active:
            try:
                # Update the student document with is_active: true
                result = await DatabaseOperations.update_one(
                    "students",
                    {"_id": student["_id"]},  # Use MongoDB _id for update
                    {"$set": {"is_active": True}}
                )
                
                if result:
                    updated_count += 1
                    print(f"✅ Added is_active field to student: {student.get('name', 'Unknown')} ({student.get('reg_number', 'Unknown')})")
                else:
                    print(f"❌ Failed to update student: {student.get('name', 'Unknown')} ({student.get('reg_number', 'Unknown')})")
                    
            except Exception as e:
                print(f"❌ Error updating student {student.get('reg_number', 'Unknown')}: {e}")
        
        print(f"\n📊 Migration Summary:")
        print(f"   - Students processed: {len(students_without_is_active)}")
        print(f"   - Successfully updated: {updated_count}")
        print(f"   - Failed updates: {len(students_without_is_active) - updated_count}")
        
        if updated_count > 0:
            print(f"\n✅ Migration completed successfully! {updated_count} students now have 'is_active: true' field.")
        else:
            print(f"\n⚠️  No students were updated. Please check the error messages above.")
            
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        raise

async def verify_migration():
    """Verify that all students now have 'is_active' fields"""
    
    print("\n🔍 Verifying migration results...")
    
    try:
        # Count students without is_active field
        students_without_is_active = await DatabaseOperations.count_documents(
            "students",
            {"is_active": {"$exists": False}}
        )
        
        # Count total students
        total_students = await DatabaseOperations.count_documents("students", {})
        
        # Count active students
        active_students = await DatabaseOperations.count_documents(
            "students",
            {"is_active": True}
        )
        
        print(f"📊 Verification Results:")
        print(f"   - Students without 'is_active' field: {students_without_is_active}")
        print(f"   - Total students: {total_students}")
        print(f"   - Active students: {active_students}")
        
        if students_without_is_active == 0:
            print("✅ All students now have 'is_active' field!")
        else:
            print(f"⚠️  {students_without_is_active} students still missing 'is_active' field")
            
    except Exception as e:
        print(f"❌ Verification failed: {e}")

async def main():
    """Main migration function"""
    
    print("🚀 Student is_active Field Migration Script")
    print("=" * 50)
    
    try:
        # Connect to database
        await connect_to_mongo()
        print("✅ Connected to database")
        
        # Run migration
        await migrate_students_missing_is_active()
        
        # Verify results
        await verify_migration()
        
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        return 1
    
    finally:
        # Close database connection
        await close_mongo_connection()
        print("✅ Database connection closed")
    
    return 0

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)

