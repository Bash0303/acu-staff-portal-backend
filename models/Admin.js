// const mongoose = require('mongoose');

// const adminSchema = new mongoose.Schema({
//   email: {
//     type: String,
//     required: true,
//     unique: true
//   },
//   password: {
//     type: String,
//     required: true
//   },
//   adminType: {
//     type: String,
//     enum: ['general', 'faculty', 'hod'],
//     required: true
//   },
//   faculty: {
//     type: String,
//     required: function() {
//       return this.adminType === 'faculty';
//     }
//   },
//   department: {
//     type: String,
//     required: function() {
//       return this.adminType === 'hod';
//     }
//   }
// }, {
//   timestamps: true
// });

// module.exports = mongoose.model('Admin', adminSchema);

const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  adminType: {
    type: String,
    enum: ['general', 'faculty', 'hod'],
    required: true
  },
  faculty: {
    type: String,
    required: function() {
      return this.adminType === 'faculty';
    }
  },
  department: {
    type: String,
    required: function() {
      return this.adminType === 'hod';
    }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Admin', adminSchema);