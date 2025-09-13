// const mongoose = require('mongoose');

// const approvalRequestSchema = new mongoose.Schema({
//   staffId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true
//   },
//   requestedAdminType: {
//     type: String,
//     enum: ['faculty', 'hod'],
//     required: true
//   },
//   status: {
//     type: String,
//     enum: ['pending', 'approved', 'rejected'],
//     default: 'pending'
//   },
//   reviewedBy: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'Admin'
//   },
//   reviewDate: {
//     type: Date
//   },
//   comments: {
//     type: String
//   }
// }, {
//   timestamps: true
// });

// module.exports = mongoose.model('ApprovalRequest', approvalRequestSchema);
// models/ApprovalRequest.js
const mongoose = require('mongoose');

const approvalRequestSchema = new mongoose.Schema({
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  requestedAdminType: {
    type: String,
    enum: ['faculty', 'hod'],
    required: true
  },
  faculty: {
    type: String,
    required: function() {
      return this.requestedAdminType === 'faculty';
    }
  },
  department: {
    type: String,
    required: function() {
      return this.requestedAdminType === 'hod';
    }
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'deactivated'],
    default: 'pending'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  reviewDate: {
    type: Date
  },
  comments: {
    type: String
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Add index for better query performance
approvalRequestSchema.index({ staffId: 1 });
approvalRequestSchema.index({ requestedAdminType: 1 });
approvalRequestSchema.index({ status: 1 });

module.exports = mongoose.model('ApprovalRequest', approvalRequestSchema);