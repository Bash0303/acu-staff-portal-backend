const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema({
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  leaveType: {
    type: String,
    enum: ['Annual Leave', 'Maternity Leave', 'Holiday Leave', 'Visiting Leave'],
    required: true
  },
  reason: {
    type: String,
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  days: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  approvedByHOD: {
    type: Boolean,
    default: false
  },
  approvedByDean: {
    type: Boolean,
    default: false
  },
  approvedByAdmin: {
    type: Boolean,
    default: false
  },
  comments: {
    type: String
  }
}, {
  timestamps: true
});

// Calculate days automatically
leaveSchema.pre('save', function(next) {
  if (this.startDate && this.endDate) {
    const diffTime = Math.abs(this.endDate - this.startDate);
    this.days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end dates
  }
  next();
});

module.exports = mongoose.model('Leave', leaveSchema);