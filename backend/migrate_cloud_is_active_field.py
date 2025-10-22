#!/usr/bin/env python3
"""
Migration script to add missing 'is_active: true' field to students in cloud MongoDB Atlas.
This script can be run locally but connects to your cloud database.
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

async def migrate_cloud_students_missing_is_active():
    """Add missing 'is_active: true' field to students in cloud database"""
    
    print("🌐 Starting migration to add missing 'is_active' fields to cloud students...")
    print("📡 Connecting to MongoDB Atlas...")
    
    try:
        # Find all students that don't have an 'is_active' field
        students_without_is_active = await DatabaseOperations.find_many(
            "students",
            {"is_active": {"$exists": False}},
            limit=None  # Get all students without is_active field
        )
        
        print(f"📊 Found {len(students_without_is_active)} students without 'is_active' field in cloud database")
        
        if len(students_without_is_active) == 0:
            print("✅ All students already have 'is_active' field. No migration needed.")
            return
        
        # Show first few students that will be updated
        print(f"\n📋 Sample students to be updated:")
        for i, student in enumerate(students_without_is_active[:5]):
            print(f"   {i+1}. {student.get('name', 'Unknown')} ({student.get('reg_number', 'Unknown')})")
        
        if len(students_without_is_active) > 5:
            print(f"   ... and {len(students_without_is_active) - 5} more students")
        
        # Ask for confirmation
        print(f"\n⚠️  About to update {len(students_without_is_active)} students in cloud database.")
        print("   This will add 'is_active: true' to all students missing this field.")
        
        # Update each student with is_active: true
        updated_count = 0
        failed_count = 0
        
        print(f"\n🔄 Starting updates...")
        
        for i, student in enumerate(students_without_is_active):
            try:
                # Update the student document with is_active: true
                result = await DatabaseOperations.update_one(
                    "students",
                    {"_id": student["_id"]},  # Use MongoDB _id for update
                    {"$set": {"is_active": True}}
                )
                
                if result:
                    updated_count += 1
                    if updated_count % 10 == 0:  # Progress indicator every 10 updates
                        print(f"   ✅ Updated {updated_count}/{len(students_without_is_active)} students...")
                else:
                    failed_count += 1
                    print(f"   ❌ Failed to update: {student.get('name', 'Unknown')} ({student.get('reg_number', 'Unknown')})")
                    
            except Exception as e:
                failed_count += 1
                print(f"   ❌ Error updating {student.get('reg_number', 'Unknown')}: {e}")
        
        print(f"\n📊 Migration Summary:")
        print(f"   - Students processed: {len(students_without_is_active)}")
        print(f"   - Successfully updated: {updated_count}")
        print(f"   - Failed updates: {failed_count}")
        
        if updated_count > 0:
            print(f"\n✅ Migration completed successfully!")
            print(f"   🌐 {updated_count} students in cloud database now have 'is_active: true' field.")
        else:
            print(f"\n⚠️  No students were updated. Please check the error messages above.")
            
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        raise

async def verify_cloud_migration():
    """Verify that all students in cloud database now have 'is_active' fields"""
    
    print("\n🔍 Verifying migration results in cloud database...")
    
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
        
        print(f"📊 Cloud Database Verification Results:")
        print(f"   - Students without 'is_active' field: {students_without_is_active}")
        print(f"   - Total students: {total_students}")
        print(f"   - Active students: {active_students}")
        
        if students_without_is_active == 0:
            print("✅ All students in cloud database now have 'is_active' field!")
        else:
            print(f"⚠️  {students_without_is_active} students still missing 'is_active' field")
            
    except Exception as e:
        print(f"❌ Verification failed: {e}")

async def main():
    """Main migration function for cloud database"""
    
    print("🌐 Cloud Student is_active Field Migration Script")
    print("=" * 60)
    print("📡 This script will connect to your MongoDB Atlas cloud database")
    print("🔧 Make sure your .env file has the correct MongoDB connection string")
    print("=" * 60)
    
    try:
        # Connect to cloud database
        print("🔄 Connecting to MongoDB Atlas...")
        await connect_to_mongo()
        print("✅ Connected to cloud database")
        
        # Run migration
        await migrate_cloud_students_missing_is_active()
        
        # Verify results
        await verify_cloud_migration()
        
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        print("💡 Make sure your MongoDB connection string in .env is correct")
        return 1
    
    finally:
        # Close database connection
        await close_mongo_connection()
        print("✅ Cloud database connection closed")
    
    return 0

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)

