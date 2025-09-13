// models/HODAdmin.js
const mongoose = require('mongoose');
const User = require('./User');

const hodAdminSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    maxlength: 100
  },
  faculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty',
    required: [true, 'Faculty reference is required']
  },
  facultyName: {
    type: String,
    required: [true, 'Faculty name is required']
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: [true, 'Department reference is required']
  },
  departmentName: {
    type: String,
    required: [true, 'Department name is required']
  },
  position: {
    type: String,
    default: 'Head of Department',
    enum: ['Head of Department', 'Acting HOD', 'Department Coordinator'],
    required: true
  },
  officeAddress: {
    type: String,
    maxlength: 200
  },
  officePhone: {
    type: String,
    maxlength: 15
  },
  profileImage: {
    type: String,
    default: ''
  },
  permissions: {
    type: [String],
    enum: [
      'manage_department_staff', 
      'approve_leave', 
      'allocate_courses', 
      'manage_courses', 
      'view_department_reports',
      'update_department_info'
    ],
    default: ['manage_department_staff', 'approve_leave', 'allocate_courses', 'manage_courses']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for better query performance
hodAdminSchema.index({ department: 1, isActive: 1 });
hodAdminSchema.index({ faculty: 1, isActive: 1 });
hodAdminSchema.index({ email: 1 }, { unique: true });

// Virtual for department staff
hodAdminSchema.virtual('staff', {
  ref: 'Staff',
  localField: 'department',
  foreignField: 'department',
  match: { isActive: true }
});

// Virtual for department courses
hodAdminSchema.virtual('courses', {
  ref: 'Course',
  localField: 'department',
  foreignField: 'department',
  match: { isActive: true }
});

// Method to get HOD profile
hodAdminSchema.methods.getProfile = function() {
  return {
    id: this._id,
    fullName: this.fullName,
    email: this.email,
    faculty: this.facultyName,
    department: this.departmentName,
    position: this.position,
    officeAddress: this.officeAddress,
    officePhone: this.officePhone,
    permissions: this.permissions,
    lastLogin: this.lastLogin,
    lastActivity: this.lastActivity,
    isActive: this.isActive
  };
};

// Method to check permission
hodAdminSchema.methods.hasPermission = function(permission) {
  return this.permissions.includes(permission);
};

// Method to update last activity
hodAdminSchema.methods.updateActivity = function() {
  this.lastActivity = new Date();
  return this.save();
};

// Static method to find by department
hodAdminSchema.statics.findByDepartment = function(departmentId) {
  return this.find({ department: departmentId, isActive: true })
    .populate('department', 'name code')
    .populate('faculty', 'name code')
    .select('fullName email position officePhone lastActivity');
};

// Static method to find by faculty
hodAdminSchema.statics.findByFaculty = function(facultyId) {
  return this.find({ faculty: facultyId, isActive: true })
    .populate('department', 'name code')
    .select('fullName email departmentName position');
};

// Pre-save middleware to update faculty and department names
hodAdminSchema.pre('save', async function(next) {
  if (this.isModified('faculty') && this.faculty) {
    const Faculty = mongoose.model('Faculty');
    const faculty = await Faculty.findById(this.faculty);
    if (faculty) {
      this.facultyName = faculty.name;
    }
  }
  
  if (this.isModified('department') && this.department) {
    const Department = mongoose.model('Department');
    const department = await Department.findById(this.department);
    if (department) {
      this.departmentName = department.name;
    }
  }
  next();
});

// Pre-save middleware to set email from user
hodAdminSchema.pre('save', async function(next) {
  if (this.isNew) {
    const User = mongoose.model('User');
    const user = await User.findById(this._id);
    if (user) {
      this.email = user.email;
    }
  }
  next();
});

// Pre-save middleware to validate department belongs to faculty
hodAdminSchema.pre('save', async function(next) {
  if (this.faculty && this.department) {
    const Department = mongoose.model('Department');
    const department = await Department.findById(this.department);
    
    if (department && department.faculty.toString() !== this.faculty.toString()) {
      next(new Error('Department does not belong to the specified faculty'));
    }
  }
  next();
});

module.exports = User.discriminator('HODAdmin', hodAdminSchema);