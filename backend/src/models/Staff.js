// Staff model structure and validation
const staffSchema = {
  staffId: {
    type: 'string',
    required: true,
    description: 'Unique staff identifier (same as userId)'
  },
  userId: {
    type: 'string',
    required: true,
    description: 'Reference to user UID'
  },
  name: {
    type: 'string',
    required: true,
    description: 'Staff member name'
  },
  email: {
    type: 'string',
    required: true,
    description: 'Staff member email'
  },
  phone: {
    type: 'string',
    required: false,
    description: 'Staff member phone number'
  },
  department: {
    type: 'string',
    required: true,
    enum: ['infrastructure', 'utilities', 'safety', 'environment', 'general'],
    description: 'Department/specialization'
  },
  activeIssues: {
    type: 'array',
    items: { type: 'string' },
    description: 'Array of active issue IDs assigned to staff'
  },
  completedIssues: {
    type: 'array',
    items: { type: 'string' },
    description: 'Array of completed issue IDs'
  },
  status: {
    type: 'string',
    enum: ['available', 'busy', 'offline'],
    default: 'available',
    description: 'Current availability status'
  },
  workload: {
    type: 'object',
    properties: {
      current: { type: 'number', default: 0 },
      maximum: { type: 'number', default: 5 },
      efficiency: { type: 'number', default: 100 }
    },
    description: 'Workload tracking'
  },
  location: {
    type: 'object',
    properties: {
      lat: { type: 'number', required: false },
      lng: { type: 'number', required: false },
      area: { type: 'string', required: false }
    },
    description: 'Staff location/area coverage'
  },
  createdAt: {
    type: 'timestamp',
    required: true,
    description: 'Staff profile creation timestamp'
  },
  updatedAt: {
    type: 'timestamp',
    required: true,
    description: 'Last update timestamp'
  },
  isActive: {
    type: 'boolean',
    default: true,
    description: 'Whether staff is active'
  }
};

// Create staff data object
const createStaffData = (staffData, userId) => {
  const now = new Date();
  
  return {
    staffId: userId, // Use userId as staffId
    userId: userId,
    name: staffData.name.trim(),
    email: staffData.email.toLowerCase(),
    phone: staffData.phone || null,
    department: staffData.department,
    activeIssues: [],
    completedIssues: [],
    status: 'available',
    workload: {
      current: 0,
      maximum: staffData.maxWorkload || 5,
      efficiency: 100
    },
    location: {
      lat: staffData.location?.lat || null,
      lng: staffData.location?.lng || null,
      area: staffData.location?.area || null
    },
    createdAt: now,
    updatedAt: now,
    isActive: true
  };
};

// Update staff data object
const updateStaffData = (updates) => {
  const allowedUpdates = [
    'name', 'phone', 'department', 'status', 'location', 
    'workload', 'isActive'
  ];
  
  const filteredUpdates = {};
  
  Object.keys(updates).forEach(key => {
    if (allowedUpdates.includes(key)) {
      filteredUpdates[key] = updates[key];
    }
  });
  
  filteredUpdates.updatedAt = new Date();
  return filteredUpdates;
};

// Assign issue to staff
const assignIssue = (staffData, issueId) => {
  const updatedActiveIssues = [...(staffData.activeIssues || [])];
  
  if (!updatedActiveIssues.includes(issueId)) {
    updatedActiveIssues.push(issueId);
  }
  
  return {
    activeIssues: updatedActiveIssues,
    workload: {
      ...staffData.workload,
      current: updatedActiveIssues.length
    },
    status: updatedActiveIssues.length >= staffData.workload.maximum ? 'busy' : 'available',
    updatedAt: new Date()
  };
};

// Complete issue for staff
const completeIssue = (staffData, issueId) => {
  const updatedActiveIssues = (staffData.activeIssues || []).filter(id => id !== issueId);
  const updatedCompletedIssues = [...(staffData.completedIssues || [])];
  
  if (!updatedCompletedIssues.includes(issueId)) {
    updatedCompletedIssues.push(issueId);
  }
  
  return {
    activeIssues: updatedActiveIssues,
    completedIssues: updatedCompletedIssues,
    workload: {
      ...staffData.workload,
      current: updatedActiveIssues.length
    },
    status: 'available',
    updatedAt: new Date()
  };
};

// Calculate staff efficiency
const calculateEfficiency = (completedCount, totalAssigned, timeframe = 30) => {
  if (totalAssigned === 0) return 100;
  
  const completionRate = (completedCount / totalAssigned) * 100;
  return Math.min(Math.max(completionRate, 0), 100);
};

// Staff validation functions
const validateStaffData = (staffData, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || staffData.name !== undefined) {
    if (!staffData.name || staffData.name.trim().length < 2) {
      errors.push('Name must be at least 2 characters long');
    }
  }

  if (!isUpdate || staffData.email !== undefined) {
    if (!staffData.email || !isValidEmail(staffData.email)) {
      errors.push('Valid email is required');
    }
  }

  if (!isUpdate || staffData.department !== undefined) {
    const validDepartments = ['infrastructure', 'utilities', 'safety', 'environment', 'general'];
    if (!staffData.department || !validDepartments.includes(staffData.department)) {
      errors.push('Department must be one of: infrastructure, utilities, safety, environment, general');
    }
  }

  if (staffData.phone !== undefined && staffData.phone) {
    if (!/^\+?[\d\s\-\(\)]+$/.test(staffData.phone)) {
      errors.push('Invalid phone number format');
    }
  }

  if (staffData.status !== undefined) {
    if (!['available', 'busy', 'offline'].includes(staffData.status)) {
      errors.push('Status must be available, busy, or offline');
    }
  }

  return errors;
};

const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

module.exports = {
  staffSchema,
  createStaffData,
  updateStaffData,
  assignIssue,
  completeIssue,
  calculateEfficiency,
  validateStaffData
};