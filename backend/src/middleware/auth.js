const jwt = require('jsonwebtoken');
const { auth, db } = require('../config/firebase');
const { doc, getDoc } = require('firebase/firestore');

// Verify JWT token and Firebase auth
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'Access token required'
      });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user data from Firestore
    const userRef = doc(db, 'Users', decoded.uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    const userData = userDoc.data();
    
    // Attach user data to request
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      role: userData.role,
      ...userData
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(403).json({
        status: 'error',
        message: 'Invalid token'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(403).json({
        status: 'error',
        message: 'Token expired'
      });
    }

    res.status(500).json({
      status: 'error',
      message: 'Authentication failed'
    });
  }
};

// Role-based authorization middleware
const authorizeRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'Insufficient permissions'
      });
    }

    next();
  };
};

// Admin only middleware
const adminOnly = authorizeRole(['admin']);

// Admin or Staff middleware
const adminOrStaff = authorizeRole(['admin', 'staff']);

module.exports = {
  authenticateToken,
  authorizeRole,
  adminOnly,
  adminOrStaff
};