const mongoose = require('mongoose');
const User = require('../models/User');
const Faculty = require('../models/Faculty');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

const normalizeFaculties = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Normalizing faculty names...');

    const faculties = await Faculty.find();
    const facultyMap = {};

    // Create a mapping of lowercase faculty names to correct faculty names
    faculties.forEach(faculty => {
      facultyMap[faculty.name.toLowerCase()] = faculty.name;
    });

    const users = await User.find({ 
      isApproved: true, 
      isActive: true,
      faculty: { $exists: true, $ne: '' }
    });

    console.log(`Found ${users.length} users with faculty assignments`);

    let updatedCount = 0;

    for (const user of users) {
      const userFacultyLower = user.faculty.toLowerCase();
      
      if (facultyMap[userFacultyLower] && facultyMap[userFacultyLower] !== user.faculty) {
        console.log(`Normalizing: "${user.faculty}" -> "${facultyMap[userFacultyLower]}"`);
        user.faculty = facultyMap[userFacultyLower];
        await user.save();
        updatedCount++;
      }
    }

    console.log(`Normalized ${updatedCount} user faculty assignments`);
    process.exit(0);

  } catch (error) {
    console.error('Error normalizing faculties:', error);
    process.exit(1);
  }
};

normalizeFaculties();