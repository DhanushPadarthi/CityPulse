// User model structure and validation
const userSchema = {
  uid: {
    type: 'string',
    required: true,
    description: 'Firebase Auth UID'
  },
  email: {
    type: 'string',
    required: true,
    format: 'email',
    description: 'User email address'
  },
  name: {
    type: 'string',
    required: true,
    minLength: 2,
    maxLength: 100,
    description: 'Full name of the user'
  },
  role: {
    type: 'string',
    required: true,
    enum: ['admin', 'staff'],
    description: 'User role - admin or staff'
  },
  createdAt: {
    type: 'timestamp',
    required: true,
    description: 'Account creation timestamp'
  },
  updatedAt: {
    type: 'timestamp',
    required: true,
    description: 'Last update timestamp'
  },
  isActive: {
    type: 'boolean',
    default: true,
    description: 'Whether user account is active'
  },
  profileImage: {
    type: 'string',
    required: false,
    description: 'Profile image URL from Firebase Storage'
  },
  lastLoginAt: {
    type: 'timestamp',
    required: false,
    description: 'Last login timestamp'
  }
};

// Create user data object
const createUserData = (userData) => {
  const now = new Date();
  
  return {
    uid: userData.uid,
    email: userData.email.toLowerCase(),
    name: userData.name.trim(),
    role: userData.role,
    createdAt: now,
    updatedAt: now,
    isActive: true,
    profileImage: userData.profileImage || null,
    lastLoginAt: null
  };
};

// Update user data object
const updateUserData = (updates) => {
  const allowedUpdates = ['name', 'role', 'isActive', 'profileImage'];
  const filteredUpdates = {};
  
  Object.keys(updates).forEach(key => {
    if (allowedUpdates.includes(key)) {
      filteredUpdates[key] = updates[key];
    }
  });
  
  filteredUpdates.updatedAt = new Date();
  return filteredUpdates;
};

// User validation functions
const validateUserData = (userData, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || userData.email !== undefined) {
    if (!userData.email || !isValidEmail(userData.email)) {
      errors.push('Valid email is required');
    }
  }

  if (!isUpdate || userData.name !== undefined) {
    if (!userData.name || userData.name.trim().length < 2) {
      errors.push('Name must be at least 2 characters long');
    }
  }

  if (!isUpdate || userData.role !== undefined) {
    if (!userData.role || !['admin', 'staff'].includes(userData.role)) {
      errors.push('Role must be either admin or staff');
    }
  }

  return errors;
};

const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

module.exports = {
  userSchema,
  createUserData,
  updateUserData,
  validateUserData,
  isValidEmail
};