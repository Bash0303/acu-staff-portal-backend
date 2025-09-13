// migrations/fixApprovalRequests.js
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const ApprovalRequest = require('../models/ApprovalRequest');
const User = require('../models/User');

// Load environment variables
dotenv.config();

const fixApprovalRequests = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Find all approval requests missing faculty/department
    const requests = await ApprovalRequest.find({
      $or: [
        { faculty: { $exists: false }, requestedAdminType: 'faculty' },
        { department: { $exists: false }, requestedAdminType: 'hod' }
      ]
    }).populate('staffId');

    console.log(`Found ${requests.length} approval requests to fix`);

    for (const request of requests) {
      if (request.requestedAdminType === 'faculty' && !request.faculty && request.staffId) {
        request.faculty = request.staffId.faculty;
        await request.save();
        console.log(`Fixed faculty for request ${request._id}: ${request.faculty}`);
      } else if (request.requestedAdminType === 'hod' && !request.department && request.staffId) {
        request.department = request.staffId.department;
        await request.save();
        console.log(`Fixed department for request ${request._id}: ${request.department}`);
      }
    }

    console.log('Migration completed successfully');
    process.exit(0); // Exit successfully
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1); // Exit with error
  }
};

// Run the migration if this file is executed directly
if (require.main === module) {
  fixApprovalRequests();
}

module.exports = fixApprovalRequests;