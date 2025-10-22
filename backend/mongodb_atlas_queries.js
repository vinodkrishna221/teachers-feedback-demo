// MongoDB Atlas Queries to fix missing is_active fields
// Run these queries directly in MongoDB Atlas Compass or MongoDB Shell

// 1. Check how many students are missing the is_active field
db.students.countDocuments({"is_active": {"$exists": false}})

// 2. See sample students without is_active field
db.students.find({"is_active": {"$exists": false}}).limit(5).pretty()

// 3. Add is_active: true to all students missing this field
db.students.updateMany(
  {"is_active": {"$exists": false}},
  {"$set": {"is_active": true}}
)

// 4. Verify the update worked
db.students.countDocuments({"is_active": {"$exists": false}})

// 5. Check total counts
db.students.countDocuments({})  // Total students
db.students.countDocuments({"is_active": true})  // Active students
db.students.countDocuments({"is_active": false})  // Inactive students

// 6. Sample query to see updated students
db.students.find({"is_active": true}).limit(3).pretty()

