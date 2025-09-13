const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Get user/admin from token based on type
        if (decoded.type === 'admin') {
          if (decoded.adminType === 'general') {
            req.admin = await Admin.findById(decoded.id).select('-password');
          } else {
            // For faculty/hod admins, check in User collection
            req.admin = await User.findOne({
              _id: decoded.id,
              isAdmin: true,
              isActiveAdmin: true
            }).select('-password');
            
            // Make sure they're still an active admin
            if (!req.admin || !req.admin.isAdmin || !req.admin.isActiveAdmin) {
              return res.status(401).json({ message: 'Admin access revoked' });
            }
          }
        } else if (decoded.type === 'staff') {
          req.user = await User.findOne({
            _id: decoded.id,
            isApproved: true,
            isActive: true
          }).select('-password');
          
          // Make sure staff users aren't trying to use admin routes
          if (!req.user || req.user.isAdmin) {
            return res.status(401).json({ message: 'Not authorized' });
          }
        }

        if ((decoded.type === 'admin' && !req.admin) || (decoded.type === 'staff' && !req.user)) {
          return res.status(401).json({ message: 'Not authorized, token failed' });
        }

        next();
      } catch (error) {
        console.error('Token verification error:', error);
        return res.status(401).json({ message: 'Not authorized, token failed' });
      }
    } else {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const admin = (req, res, next) => {
  if (req.admin && (req.admin.adminType === 'general' || req.admin.adminType === 'faculty' || req.admin.adminType === 'hod')) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as admin' });
  }
};

const generalAdmin = (req, res, next) => {
  if (req.admin && req.admin.adminType === 'general') {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as general admin' });
  }
};
const facultyAdmin = (req, res, next) => {
  if (req.admin && req.admin.adminType === 'faculty') {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as faculty admin' });
  }
};

const hodAdmin = (req, res, next) => {
  if (req.admin && req.admin.adminType === 'hod') {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as HOD admin' });
  }
};
const staff = (req, res, next) => {
  if (req.user && !req.user.isAdmin) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as staff' });
  }
};


module.exports = { protect, admin, generalAdmin, facultyAdmin, hodAdmin, staff,};