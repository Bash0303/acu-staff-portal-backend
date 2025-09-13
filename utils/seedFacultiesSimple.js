const mongoose = require('mongoose');
const Faculty = require('../models/Faculty');

// Use your MongoDB connection string directly
const MONGO_URI = 'mongodb://localhost:27017/acu-staff-portal'; // Change this if needed

const faculties = [
  {
    name: 'Faculty of Humanities',
    departments: ['English', 'History and International Relations', 'Christian Religious Studies'],
    dean: 'Prof. James Adeyemi',
    status: 'active'
  },
  {
    name: 'Faculty of Management Sciences',
    departments: ['Accountancy', 'Business Administration', 'Public Administration'],
    dean: 'Dr. Grace Okonkwo',
    status: 'active'
  },
  {
    name: 'Faculty of Natural Sciences',
    departments: ['Computer Sciences', 'Geological Sciences', 'Statistics', 'Physics', 'Microbiology', 'Biochemistry', 'Chemical Sciences', 'Biotechnology Sciences'],
    dean: 'Prof. Michael Johnson',
    status: 'active'
  },
  {
    name: 'Faculty of Engineering',
    departments: ['Electrical & Electronic Engineering', 'Mechanical Engineering', 'Civil Engineering'],
    dean: 'Dr. Sarah Williams',
    status: 'active'
  },
  {
    name: 'Faculty of Environmental Sciences',
    departments: ['Architectural Sciences', 'Building Technology', 'Quantity Surveying', 'Estate Management'],
    dean: 'Prof. David Brown',
    status: 'active'
  },
  {
    name: 'Faculty of Basic Medical Sciences',
    departments: ['Nursing Sciences'],
    dean: 'Dr. Emily Chen',
    status: 'active'
  },
  {
    name: 'Faculty of Law',
    departments: ['Common Law'],
    dean: 'Prof. Robert Wilson',
    status: 'active'
  }
];

const seedFaculties = async () => {
  try {
    console.log('Connecting to MongoDB...');
    
    // Connect to MongoDB
    await mongoose.connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('MongoDB Connected');

    // Clear existing faculties
    await Faculty.deleteMany({});
    console.log('Cleared existing faculties');

    // Add new faculties
    await Faculty.insertMany(faculties);
    console.log('Faculties seeded successfully');

    // Display the seeded faculties
    const seededFaculties = await Faculty.find();
    console.log('\nSeeded Faculties:');
    seededFaculties.forEach(faculty => {
      console.log(`- ${faculty.name} (${faculty.departments.length} departments)`);
    });

    console.log(`\nTotal faculties seeded: ${seededFaculties.length}`);
    process.exit(0);
  } catch (error) {
    console.error('Error seeding faculties:', error.message);
    process.exit(1);
  }
};

// Run the seed function
seedFaculties();