
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Admin = require('../models/Admin');
const generateToken = require('../utils/generateToken');
const ApprovalRequest = require('../models/ApprovalRequest');
const { sendEmail, EMAIL_TEMPLATES } = require('../utils/emailService'); // Add this

// @desc    Register a new staff
// @route   POST /api/auth/register
// @access  Public
const registerStaff = async (req, res) => {
  try {
    const {
      title,
      fullName,
      address,
      phoneNumber,
      email,
      position,
      faculty,
      department,
      rank,
      staffNumber,
      password
    } = req.body;

    // Check if staff already exists with same email or staff number
    const existingStaff = await User.findOne({ 
      $or: [{ email }, { staffNumber }] 
    });

    if (existingStaff) {
      // If staff exists and is active, prevent registration
      if (existingStaff.isActive) {
        return res.status(400).json({ 
          success: false,
          message: 'Staff already exists with this email or staff number' 
        });
      }
      
      // If staff exists but is inactive, reactivate with new data
      const updateData = {
        title,
        fullName,
        address,
        phoneNumber,
        position,
        faculty,
        department,
        rank,
        isActive: true,
        isApproved: false // Reset approval status
      };

      // Update password only if provided
      if (password) {
        updateData.password = password;
      }

      const updatedStaff = await User.findByIdAndUpdate(
        existingStaff._id,
        updateData,
        { new: true, runValidators: true }
      );

      // Remove any existing approval requests
      await ApprovalRequest.deleteMany({ staffId: existingStaff._id });

      // Create approval request for Dean/HOD roles
      if (['Dean', 'HOD'].includes(rank)) {
        const adminType = rank === 'Dean' ? 'faculty' : 'hod';
        
        const approvalRequest = await ApprovalRequest.create({
          staffId: updatedStaff._id,
          requestedAdminType: adminType,
          faculty: adminType === 'faculty' ? faculty : null,
          department: adminType === 'hod' ? department : null,
          status: 'pending'
        });
        
        updatedStaff.approvalRequest = approvalRequest._id;
        await updatedStaff.save();
      }

      return res.status(200).json({
        success: true,
        message: 'Staff account reactivated successfully. Waiting for approval.',
        data: {
          _id: updatedStaff._id,
          title: updatedStaff.title,
          fullName: updatedStaff.fullName,
          email: updatedStaff.email,
          staffNumber: updatedStaff.staffNumber
        }
      });
    }

    // Create new staff (initially not approved)
    const staff = await User.create({
      title,
      fullName,
      address,
      phoneNumber,
      email,
      position,
      faculty,
      department,
      rank,
      staffNumber,
      password,
      isApproved: false,
      isActive: true
    });

    // Create approval request for Deans and HODs
    if (['Dean', 'HOD'].includes(rank)) {
      const adminType = rank === 'Dean' ? 'faculty' : 'hod';
      
      const approvalRequest = await ApprovalRequest.create({
        staffId: staff._id,
        requestedAdminType: adminType,
        faculty: adminType === 'faculty' ? faculty : null,
        department: adminType === 'hod' ? department : null,
        status: 'pending'
      });
      
      // Update staff with approval request reference
      staff.approvalRequest = approvalRequest._id;
      await staff.save();
    }

    // Send welcome email
    const emailParams = {
      to_email: email,
      staff_name: `${title} ${fullName}`,
      staff_number: staffNumber
    };

    await sendEmail(EMAIL_TEMPLATES.WELCOME_EMAIL, emailParams);

    res.status(201).json({
      success: true,
      message: 'Staff registered successfully. Waiting for approval.',
      data: {
        _id: staff._id,
        title: staff.title,
        fullName: staff.fullName,
        email: staff.email,
        staffNumber: staff.staffNumber
      }
    });
  } catch (error) {
    console.error('Register Staff Error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during registration',
      error: error.message
    });
  }
};
// @desc    Authenticate staff & get token
// @route   POST /api/auth/staff-login
// @access  Public
const loginStaff = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for user
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Your account has been deactivated. Please contact administrator.'
        });
      }

      // Check if user is approved
      if (!user.isApproved) {
        return res.status(401).json({
          success: false,
          message: 'Your account is pending approval. Please contact administrator.'
        });
      }

      // If user is an active admin, redirect to admin login
      if (user.isAdmin && user.isActiveAdmin) {
        return res.status(401).json({
          success: false,
          message: 'Please use the admin login portal'
        });
      }

      // Regular staff login
      res.json({
        success: true,
        message: 'Login successful',
        data: {
          _id: user._id,
          title: user.title,
          fullName: user.fullName,
          email: user.email,
          staffNumber: user.staffNumber,
          faculty: user.faculty,
          department: user.department,
          position: user.position,
          rank: user.rank,
          isAdmin: user.isAdmin,
          adminType: user.adminType,
          type: 'staff',
          token: generateToken(user._id, 'staff')
        }
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
  } catch (error) {
    console.error('Login Staff Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
};

// @desc    Authenticate admin & get token
// @route   POST /api/auth/admin-login
// @access  Public
const loginAdmin = async (req, res) => {
  try {
    const { email, password, adminType } = req.body;

    // For general admin, use the predefined credentials
    if (email === 'acuadmin.edu.ng@gmail.com' && password === 'acuadmin@123') {
      let generalAdmin = await Admin.findOne({ email });
      
      if (!generalAdmin) {
        // Hash the password properly
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('acuadmin@123', salt);
        
        generalAdmin = await Admin.create({
          email,
          password: hashedPassword,
          adminType: 'general'
        });
      }

      // Verify password for general admin
      const isPasswordValid = await bcrypt.compare(password, generalAdmin.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid admin credentials'
        });
      }

      res.json({
        success: true,
        message: 'Admin login successful',
        data: {
          _id: generalAdmin._id,
          email: generalAdmin.email,
          adminType: generalAdmin.adminType,
          type: 'admin',
          token: generateToken(generalAdmin._id, 'admin', 'general')
        }
      });
      return;
    }

    // For faculty and HOD admins, check in User collection
    const adminUser = await User.findOne({ 
      email, 
      isAdmin: true, 
      isActiveAdmin: true,
      isApproved: true, 
      isActive: true 
    });

    if (adminUser && (await adminUser.matchPassword(password))) {
      // Check if admin type matches if specified
      if (adminType && adminUser.adminType !== adminType) {
        return res.status(401).json({
          success: false,
          message: 'Invalid admin type for this account'
        });
      }

      res.json({
        success: true,
        message: 'Admin login successful',
        data: {
          _id: adminUser._id,
          title: adminUser.title,
          fullName: adminUser.fullName,
          email: adminUser.email,
          staffNumber: adminUser.staffNumber,
          faculty: adminUser.faculty,
          department: adminUser.department,
          position: adminUser.position,
          rank: adminUser.rank,
          isAdmin: adminUser.isAdmin,
          adminType: adminUser.adminType,
          type: 'admin',
          token: generateToken(adminUser._id, 'admin', adminUser.adminType)
        }
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Invalid admin credentials or admin access not granted'
      });
    }
  } catch (error) {
    console.error('Login Admin Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during admin login'
    });
  }
};

module.exports = {
  registerStaff,
  loginStaff,
  loginAdmin
};
 