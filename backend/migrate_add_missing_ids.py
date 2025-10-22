#!/usr/bin/env python3
"""
Migration script to add missing 'id' field to students who don't have it.
This fixes the issue where bulk-imported students are missing the UUID 'id' field.
"""
import asyncio
import os
import sys
import uuid
from datetime import datetime
from dotenv import load_dotenv
from pathlib import Path

# Add the current directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Load environment variables 
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from database import connect_to_mongo, close_mongo_connection, DatabaseOperations

async def migrate_students_missing_ids():
    """Add missing 'id' field to students who don't have it"""
    
    print("🔄 Starting migration to add missing 'id' fields to students...")
    
    try:
        # Find all students that don't have an 'id' field
        students_without_id = await DatabaseOperations.find_many(
            "students",
            {"id": {"$exists": False}},
            limit=None  # Get all students without id field
        )
        
        print(f"📊 Found {len(students_without_id)} students without 'id' field")
        
        if len(students_without_id) == 0:
            print("✅ All students already have 'id' field. No migration needed.")
            return
        
        # Update each student with a new UUID
        updated_count = 0
        for student in students_without_id:
            try:
                # Generate new UUID for the student
                new_id = str(uuid.uuid4())
                
                # Update the student document
                result = await DatabaseOperations.update_one(
                    "students",
                    {"_id": student["_id"]},  # Use MongoDB _id for update
                    {"$set": {"id": new_id}}
                )
                
                if result:
                    updated_count += 1
                    print(f"✅ Added id field to student: {student.get('name', 'Unknown')} ({student.get('reg_number', 'Unknown')})")
                else:
                    print(f"❌ Failed to update student: {student.get('name', 'Unknown')} ({student.get('reg_number', 'Unknown')})")
                    
            except Exception as e:
                print(f"❌ Error updating student {student.get('reg_number', 'Unknown')}: {e}")
        
        print(f"\n📊 Migration Summary:")
        print(f"   - Students processed: {len(students_without_id)}")
        print(f"   - Successfully updated: {updated_count}")
        print(f"   - Failed updates: {len(students_without_id) - updated_count}")
        
        if updated_count > 0:
            print(f"\n✅ Migration completed successfully! {updated_count} students now have 'id' fields.")
        else:
            print(f"\n⚠️  No students were updated. Please check the error messages above.")
            
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        raise

async def verify_migration():
    """Verify that all students now have 'id' fields"""
    
    print("\n🔍 Verifying migration results...")
    
    try:
        # Count students without id field
        students_without_id = await DatabaseOperations.count_documents(
            "students",
            {"id": {"$exists": False}}
        )
        
        # Count total active students
        total_active_students = await DatabaseOperations.count_documents(
            "students",
            {"is_active": True}
        )
        
        print(f"📊 Verification Results:")
        print(f"   - Students without 'id' field: {students_without_id}")
        print(f"   - Total active students: {total_active_students}")
        
        if students_without_id == 0:
            print("✅ All students now have 'id' fields!")
        else:
            print(f"⚠️  {students_without_id} students still missing 'id' field")
            
    except Exception as e:
        print(f"❌ Verification failed: {e}")

async def main():
    """Main migration function"""
    
    print("🚀 Student ID Migration Script")
    print("=" * 50)
    
    try:
        # Connect to database
        await connect_to_mongo()
        print("✅ Connected to database")
        
        # Run migration
        await migrate_students_missing_ids()
        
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

