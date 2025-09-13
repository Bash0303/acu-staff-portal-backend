// models/Department.js
const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Department name is required'],
    trim: true,
    unique: true
  },
  code: {
    type: String,
    required: [true, 'Department code is required'],
    uppercase: true,
    unique: true,
    maxlength: 10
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
  hod: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    default: null
  },
  hodName: {
    type: String,
    default: ''
  },
  totalStaff: {
    type: Number,
    default: 0
  },
  description: {
    type: String,
    maxlength: 500
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  }
}, {
  timestamps: true
});

// Index for better query performance
departmentSchema.index({ faculty: 1, name: 1 });
departmentSchema.index({ code: 1 }, { unique: true });

// Virtual for staff count (to be populated)
departmentSchema.virtual('staffCount', {
  ref: 'Staff',
  localField: '_id',
  foreignField: 'department',
  count: true
});

// Method to get department details
departmentSchema.methods.getDepartmentInfo = function() {
  return {
    id: this._id,
    name: this.name,
    code: this.code,
    faculty: this.facultyName,
    hod: this.hodName,
    totalStaff: this.totalStaff,
    isActive: this.isActive,
    createdAt: this.createdAt
  };
};

// Static method to find departments by faculty
departmentSchema.statics.findByFaculty = function(facultyId) {
  return this.find({ faculty: facultyId, isActive: true })
    .populate('hod', 'fullName title')
    .select('name code hodName totalStaff')
    .sort({ name: 1 });
};

// Pre-save middleware to update faculty name
departmentSchema.pre('save', async function(next) {
  if (this.isModified('faculty') && this.faculty) {
    const Faculty = mongoose.model('Faculty');
    const faculty = await Faculty.findById(this.faculty);
    if (faculty) {
      this.facultyName = faculty.name;
    }
  }
  next();
});

// Pre-save middleware to update HOD name
departmentSchema.pre('save', async function(next) {
  if (this.isModified('hod') && this.hod) {
    const Staff = mongoose.model('Staff');
    const staff = await Staff.findById(this.hod);
    if (staff) {
      this.hodName = `${staff.title} ${staff.fullName}`;
    }
  } else if (this.hod === null) {
    this.hodName = '';
  }
  next();
});

module.exports = mongoose.model('Department', departmentSchema);