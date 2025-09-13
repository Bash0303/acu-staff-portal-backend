

const jwt = require('jsonwebtoken');

const generateToken = (id, type, adminType = '') => {
  const payload = {
    id,
    type  // This should be 'admin' or 'staff'
  };
  
  // Only add adminType if it's provided and not empty
  if (adminType) {
    payload.adminType = adminType;
  }
  
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

module.exports = generateToken;