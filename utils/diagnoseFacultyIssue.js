const mongoose = require('mongoose');
const User = require('../models/User');
const Faculty = require('../models/Faculty');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

const diagnoseFacultyIssue = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('=== DATABASE DIAGNOSIS ===\n');

    // Check if Faculty collection exists and has documents
    const facultyCount = await Faculty.countDocuments();
    console.log(`1. Faculties in database: ${facultyCount}`);

    if (facultyCount > 0) {
      const faculties = await Faculty.find().select('name departments');
      console.log('\nAvailable faculties:');
      faculties.forEach(faculty => {
        console.log(`   - ${faculty.name} (${faculty.departments.length} departments)`);
      });
    }

    // Check users
    const userCount = await User.countDocuments({ isApproved: true, isActive: true });
    console.log(`\n2. Approved active users: ${userCount}`);

    if (userCount > 0) {
      // Get unique faculty values from users
      const userFaculties = await User.aggregate([
        { $match: { isApproved: true, isActive: true, faculty: { $exists: true, $ne: '' } } },
        { $group: { _id: '$faculty', count: { $sum: 1 } } }
      ]);

      console.log('\nUser faculty distribution:');
      if (userFaculties.length > 0) {
        userFaculties.forEach(item => {
          console.log(`   - "${item._id}": ${item.count} users`);
        });
      } else {
        console.log('   - No users have faculty assignments');
      }

      // Check users without faculty
      const usersWithoutFaculty = await User.countDocuments({
        isApproved: true,
        isActive: true,
        $or: [{ faculty: { $exists: false } }, { faculty: '' }, { faculty: null }]
      });
      console.log(`\n3. Users without faculty assignment: ${usersWithoutFaculty}`);
    }

    // Test the staff statistics query
    if (facultyCount > 0) {
      console.log('\n4. Testing staff statistics query:');
      const faculties = await Faculty.find();
      const allStaff = await User.find({ isApproved: true, isActive: true }).select('faculty');
      
      console.log(`   Total approved staff: ${allStaff.length}`);
      
      for (const faculty of faculties) {
        const staffCount = allStaff.filter(user => 
          user.faculty && user.faculty.toLowerCase() === faculty.name.toLowerCase()
        ).length;
        
        console.log(`   - "${faculty.name}": ${staffCount} staff members`);
      }
    }

    console.log('\n=== DIAGNOSIS COMPLETE ===');
    process.exit(0);

  } catch (error) {
    console.error('Error during diagnosis:', error);
    process.exit(1);
  }
};

// Run the diagnosis
diagnoseFacultyIssue();