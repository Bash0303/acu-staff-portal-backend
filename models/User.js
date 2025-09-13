const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    enum: ['Mr.', 'Miss','Mrs.', 'Dr.', 'Prof.']
  },
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    required: true
  },
  phoneNumber: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  position: {
    type: String,
    required: true,
    enum: [
      'Laboratory Assistant', 
      'Senior Lab Assistant', 
      'Assistant Lecturer', 
      'Lecturer II', 
      'Lecturer I', 
      'Senior Lecturer', 
      'Principal Lecturer', 
      'Chief Lecturer'
    ]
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
  staffNumber: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  adminType: {
    type: String,
    enum: ['general', 'faculty', 'hod', ''],
    default: ''
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isActiveAdmin: {
  type: Boolean,
  default: false
},
adminTenureEnd: {
  type: Date
},

  // Add to the userSchema
  approvalRequest: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ApprovalRequest'
  }

}, {
  timestamps: true
});


// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
