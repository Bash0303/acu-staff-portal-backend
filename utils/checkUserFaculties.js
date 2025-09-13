const mongoose = require('mongoose');
const User = require('../models/User');
const Faculty = require('../models/Faculty');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

const checkUserFaculties = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('MongoDB Connected');

    // Get all faculties
    const faculties = await Faculty.find();
    const facultyNames = faculties.map(f => f.name.toLowerCase());
    
    console.log('Available faculties:', facultyNames);

    // Get all users
    const users = await User.find({ isApproved: true });
    console.log('Total approved users:', users.length);

    let mismatchCount = 0;
    const facultyCount = {};

    users.forEach(user => {
      if (user.faculty) {
        const userFacultyLower = user.faculty.toLowerCase();
        
        // Check if user's faculty exists in the faculties list
        if (!facultyNames.includes(userFacultyLower)) {
          console.log(`Mismatch found: User ${user.email} has faculty "${user.faculty}" which doesn't match any known faculty`);
          mismatchCount++;
        }

        // Count users by faculty
        facultyCount[user.faculty] = (facultyCount[user.faculty] || 0) + 1;
      }
    });

    console.log('\nFaculty distribution in users:');
    Object.entries(facultyCount).forEach(([faculty, count]) => {
      console.log(`- ${faculty}: ${count} users`);
    });

    console.log(`\nTotal faculty mismatches: ${mismatchCount}`);

    process.exit(0);
  } catch (error) {
    console.error('Error checking user faculties:', error);
    process.exit(1);
  }
};

// Run the check function if this script is executed directly
if (require.main === module) {
  checkUserFaculties();
}

module.exports = checkUserFaculties;