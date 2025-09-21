const express = require('express');
const { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail
} = require('firebase/auth');
const { doc, setDoc, getDoc, updateDoc } = require('firebase/firestore');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

const { auth, db } = require('../config/firebase');
const { createUserData, validateUserData } = require('../models/User');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const { auth: authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Apply rate limiting to all auth routes
router.use(authLimiter);

// Validation middleware
const registerValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('role').isIn(['admin', 'staff']).withMessage('Role must be admin or staff')
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
];

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { 
      uid: user.uid,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Register new user
router.post('/register', registerValidation, async (req, res, next) => {
  try {
    // Check validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password, name, role } = req.body;

    // Validate user data
    const validationErrors = validateUserData({ email, name, role });
    if (validationErrors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    // Create Firebase Auth user
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    // Create user document in Firestore
    const userData = createUserData({
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      name,
      role
    });

    await setDoc(doc(db, 'Users', firebaseUser.uid), userData);

    // Generate JWT token
    const token = generateToken(userData);

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        user: {
          uid: userData.uid,
          email: userData.email,
          name: userData.name,
          role: userData.role
        },
        token
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    next(error);
  }
});

// Login user
router.post('/login', loginValidation, async (req, res, next) => {
  try {
    // Check validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Sign in with Firebase Auth
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    // Get user data from Firestore
    const userRef = doc(db, 'Users', firebaseUser.uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return res.status(404).json({
        status: 'error',
        message: 'User profile not found'
      });
    }

    const userData = userDoc.data();

    // Check if user is active
    if (!userData.isActive) {
      return res.status(403).json({
        status: 'error',
        message: 'Account is disabled'
      });
    }

    // Update last login time
    await updateDoc(userRef, {
      lastLoginAt: new Date()
    });

    // Generate JWT token
    const token = generateToken(userData);

    res.json({
      status: 'success',
      message: 'Login successful',
      data: {
        user: {
          uid: userData.uid,
          email: userData.email,
          name: userData.name,
          role: userData.role,
          lastLoginAt: userData.lastLoginAt
        },
        token
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    next(error);
  }
});

// Logout user
router.post('/logout', authenticateToken, async (req, res, next) => {
  try {
    await signOut(auth);

    res.json({
      status: 'success',
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Logout error:', error);
    next(error);
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    const userRef = doc(db, 'Users', req.user.uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    const userData = userDoc.data();

    res.json({
      status: 'success',
      data: {
        user: {
          uid: userData.uid,
          email: userData.email,
          name: userData.name,
          role: userData.role,
          isActive: userData.isActive,
          createdAt: userData.createdAt,
          lastLoginAt: userData.lastLoginAt,
          profileImage: userData.profileImage
        }
      }
    });

  } catch (error) {
    console.error('Profile fetch error:', error);
    next(error);
  }
});

// Update user profile
router.patch('/profile', authenticateToken, [
  body('name').optional().trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name } = req.body;
    const updates = {};

    if (name) updates.name = name.trim();
    
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No valid fields to update'
      });
    }

    updates.updatedAt = new Date();

    // Update user document in Firestore
    const userRef = doc(db, 'Users', req.user.uid);
    await updateDoc(userRef, updates);

    res.json({
      status: 'success',
      message: 'Profile updated successfully',
      data: { updates }
    });

  } catch (error) {
    console.error('Profile update error:', error);
    next(error);
  }
});

// Forgot password
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email } = req.body;

    await sendPasswordResetEmail(auth, email);

    res.json({
      status: 'success',
      message: 'Password reset email sent'
    });

  } catch (error) {
    console.error('Password reset error:', error);
    next(error);
  }
});

// Admin: Get all users
router.get('/users', authenticateToken, adminOnly, async (req, res, next) => {
  try {
    const { collection, getDocs } = require('firebase/firestore');
    
    const usersSnapshot = await getDocs(collection(db, 'Users'));
    const users = [];

    usersSnapshot.forEach((doc) => {
      const userData = doc.data();
      users.push({
        uid: userData.uid,
        email: userData.email,
        name: userData.name,
        role: userData.role,
        isActive: userData.isActive,
        createdAt: userData.createdAt,
        lastLoginAt: userData.lastLoginAt
      });
    });

    res.json({
      status: 'success',
      data: { users, count: users.length }
    });

  } catch (error) {
    console.error('Users fetch error:', error);
    next(error);
  }
});

// Admin: Update user role/status
router.patch('/users/:uid', authenticateToken, adminOnly, [
  body('role').optional().isIn(['admin', 'staff']).withMessage('Role must be admin or staff'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { uid } = req.params;
    const { role, isActive } = req.body;

    // Prevent admin from deactivating themselves
    if (uid === req.user.uid && isActive === false) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot deactivate your own account'
      });
    }

    const updates = {};
    if (role) updates.role = role;
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No valid fields to update'
      });
    }

    updates.updatedAt = new Date();

    const userRef = doc(db, 'Users', uid);
    await updateDoc(userRef, updates);

    res.json({
      status: 'success',
      message: 'User updated successfully',
      data: { updates }
    });

  } catch (error) {
    console.error('User update error:', error);
    next(error);
  }
});

// Verify token endpoint
router.get('/verify', authenticateToken, (req, res) => {
  res.json({
    status: 'success',
    message: 'Token is valid',
    data: {
      user: {
        uid: req.user.uid,
        email: req.user.email,
        role: req.user.role
      }
    }
  });
});

module.exports = router;