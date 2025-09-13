// models/Staff.js
const mongoose = require('mongoose');
const User = require('./User');

const staffSchema = new mongoose.Schema({
  title: {
    type: String,
    enum: ['Mr.', 'Miss','Mrs.', 'Dr.', 'Prof.'],
    required: true
  },
  fullName: {
    type: String,
    required: true
  },
  staffNumber: {
    type: String,
    required: true,
    unique: true
  },
  phoneNumber: {
    type: String,
    required: true
  },
  address: {
    type: String,
    required: true
  },
  position: {
    type: String,
    enum: [
      'Laboratory Assistant', 'Senior Lab Assistant', 'Assistant Lecturer',
      'Lecturer II', 'Lecturer I', 'Senior Lecturer', 
      'Principal Lecturer', 'Chief Lecturer'
    ],
    required: true
  },
  faculty: {
    type: String,
    required: true
  },
  department: {
    type: String,
    required: true
  },
  rank: {
    type: String,
    enum: ['Dean', 'HOD', 'Exam Officer', ''],
    default: ''
  },
  profileImage: {
    type: String,
    default: ''
  },
  leaveBalance: {
    type: Number,
    default: 21
  }
});

module.exports = User.discriminator('Staff', staffSchema);