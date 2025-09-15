const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/database');
const jwt = require('jsonwebtoken');

// Load env vars - ONLY ONCE at the top
dotenv.config();

// Connect to database
connectDB();

// Import models
const Admin = require('./models/Admin');
const User = require('./models/User');
const Leave = require('./models/Leave');
const ApprovalRequest = require('./models/ApprovalRequest');
const errorHandler = require('./middleware/errorMiddleware');

const app = express();

const whitelist = [
  'http://localhost:5173',  // Vite frontend in dev
  'https://acu-staff-portal-frontend.onrender.com', // Add this line
  'http://127.0.0.1:5173',  // Another local variation
];

if (process.env.FRONTEND_URL) {
  whitelist.push(process.env.FRONTEND_URL); // Production frontend URL
}

const corsOptions = {
  origin: function(origin, callback) {
    // Allow requests with no origin (like Postman) or whitelisted origins
    if (!origin || whitelist.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/staff', require('./routes/staffRoutes'));
app.use('/api/faculty-admin', require('./routes/facultyAdminRoutes'));
app.use('/api/hod-admin', require('./routes/hodAdminRoutes'));

// Basic route for testing
app.get('/', (req, res) => {
  res.json({ 
    message: 'ACU Staff Portal API is running!',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Health check endpoint for Render
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// Test token endpoint
app.get('/api/test-token', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided or invalid format'
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    res.json({
      success: true,
      decoded,
      message: 'Token is valid'
    });
  } catch (error) {
    console.error('Token test error:', error);
    res.status(401).json({
      success: false,
      message: 'Token verification failed',
      error: error.message
    });
  }
});

// Debug route to check admin info
app.get('/api/debug/admin-info', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Decoded token:', decoded);
    
    // Check if admin exists
    let admin;
    if (decoded.adminType === 'general') {
      admin = await Admin.findById(decoded.id);
    } else {
      admin = await User.findById(decoded.id);
    }
    
    console.log('Found admin:', admin);
    
    res.json({
      success: true,
      admin: {
        id: admin._id,
        email: admin.email,
        adminType: admin.adminType,
        exists: !!admin
      }
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({
      success: false,
      message: 'Debug failed',
      error: error.message
    });
  }
});

// Simple test endpoint without database calls
app.put('/api/test-approve/:id', async (req, res) => {
  try {
    console.log('Test approve endpoint called');
    console.log('Params:', req.params);
    console.log('Headers:', req.headers);
    
    // Check authorization header
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }
    
    // Verify token but don't use database
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Decoded token:', decoded);
    
    // Simulate a successful response
    res.json({
      success: true,
      message: 'Test approval successful',
      data: { 
        id: req.params.id,
        admin: {
          id: decoded.id,
          type: decoded.type,
          adminType: decoded.adminType
        }
      }
    });
  } catch (error) {
    console.error('Test error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Test failed',
      error: error.message 
    });
  }
});

// Debug route to check all leave requests
app.get('/api/debug/leave-requests', async (req, res) => {
  try {
    const leaveRequests = await Leave.find()
      .populate('staffId', 'title fullName email faculty department position')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: leaveRequests.length,
      data: leaveRequests
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({
      success: false,
      message: 'Debug failed',
      error: error.message
    });
  }
});

// Debug route to check faculty admin data
app.get('/api/debug/faculty-admin', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Faculty Admin decoded token:', decoded);
    
    const facultyAdmin = await User.findById(decoded.id);
    console.log('Faculty Admin data:', facultyAdmin);
    
    res.json({
      success: true,
      facultyAdmin: {
        id: facultyAdmin._id,
        fullName: facultyAdmin.fullName,
        email: facultyAdmin.email,
        faculty: facultyAdmin.faculty,
        department: facultyAdmin.department,
        adminType: facultyAdmin.adminType
      }
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({
      success: false,
      message: 'Debug failed',
      error: error.message
    });
  }
});


// Error handling middleware (should be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});