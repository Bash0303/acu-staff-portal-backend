const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  courseCode: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  courseTitle: {
    type: String,
    required: true,
    trim: true
  },
  level: {
    type: String,
    required: true,
    enum: ['100', '200', '300', '400', '500']
  },
  courseUnit: {
    type: Number,
    required: true,
    min: 1,
    max: 4
  },
  department: {
    type: String,
    required: true
  },
  allocatedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  allocatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  dateAllocated: {
    type: Date
  }
}, {
  timestamps: true
});

// Add index for better query performance
courseSchema.index({ department: 1, courseCode: 1 }, { unique: true });

module.exports = mongoose.model('Course', courseSchema);