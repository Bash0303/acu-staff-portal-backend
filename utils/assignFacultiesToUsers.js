const mongoose = require('mongoose');
const User = require('../models/User');
const Faculty = require('../models/Faculty');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

// Sample faculty assignment logic - modify based on your user data
const assignFaculties = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Assigning faculties to users...');

    const faculties = await Faculty.find();
    const users = await User.find({ 
      isApproved: true, 
      isActive: true,
      $or: [{ faculty: { $exists: false } }, { faculty: '' }, { faculty: null }]
    });

    console.log(`Found ${users.length} users without faculty assignment`);

    if (users.length === 0) {
      console.log('All users already have faculty assignments');
      process.exit(0);
    }

    // Simple assignment logic - you might want to customize this
    for (const user of users) {
      // Assign based on some logic, or randomly
      const randomFaculty = faculties[Math.floor(Math.random() * faculties.length)];
      user.faculty = randomFaculty.name;
      await user.save();
      console.log(`Assigned ${user.email} to ${randomFaculty.name}`);
    }

    console.log('Faculty assignment completed');
    process.exit(0);

  } catch (error) {
    console.error('Error assigning faculties:', error);
    process.exit(1);
  }
};

assignFaculties();