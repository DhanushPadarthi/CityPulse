// Issue model structure and validation
const issueSchema = {
  issueId: {
    type: 'string',
    required: true,
    description: 'Unique issue identifier'
  },
  userId: {
    type: 'string',
    required: true,
    description: 'UID of user who reported the issue'
  },
  location: {
    type: 'object',
    required: true,
    properties: {
      lat: { type: 'number', required: true },
      lng: { type: 'number', required: true },
      address: { type: 'string', required: false }
    },
    description: 'Geographic location of the issue'
  },
  severity: {
    type: 'string',
    required: true,
    enum: ['low', 'medium', 'high', 'critical'],
    description: 'Issue severity level'
  },
  description: {
    type: 'string',
    required: true,
    minLength: 10,
    maxLength: 1000,
    description: 'Detailed description of the issue'
  },
  category: {
    type: 'string',
    required: true,
    enum: ['infrastructure', 'utilities', 'safety', 'environment', 'other'],
    description: 'Issue category'
  },
  status: {
    type: 'string',
    required: true,
    enum: ['pending', 'in_progress', 'resolved', 'rejected'],
    default: 'pending',
    description: 'Current status of the issue'
  },
  assignedTo: {
    type: 'string',
    required: false,
    description: 'UID of assigned staff member'
  },
  images: {
    type: 'array',
    items: { type: 'string' },
    description: 'Array of image URLs from Firebase Storage'
  },
  createdAt: {
    type: 'timestamp',
    required: true,
    description: 'Issue creation timestamp'
  },
  updatedAt: {
    type: 'timestamp',
    required: true,
    description: 'Last update timestamp'
  },
  resolvedAt: {
    type: 'timestamp',
    required: false,
    description: 'Resolution timestamp'
  },
  priority: {
    type: 'number',
    default: 1,
    min: 1,
    max: 5,
    description: 'Priority score (1-5)'
  },
  comments: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        commentId: { type: 'string', required: true },
        userId: { type: 'string', required: true },
        text: { type: 'string', required: true },
        createdAt: { type: 'timestamp', required: true }
      }
    },
    description: 'Array of comments on the issue'
  },
  isEmergency: {
    type: 'boolean',
    default: false,
    description: 'Whether this is marked as an emergency'
  }
};

// Generate unique issue ID
const generateIssueId = () => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `ISSUE_${timestamp}_${random}`;
};

// Create issue data object
const createIssueData = (issueData, userId) => {
  const now = new Date();
  
  return {
    issueId: generateIssueId(),
    userId: userId,
    location: {
      lat: parseFloat(issueData.location.lat),
      lng: parseFloat(issueData.location.lng),
      address: issueData.location.address || null
    },
    severity: issueData.severity,
    description: issueData.description.trim(),
    category: issueData.category,
    status: 'pending',
    assignedTo: null,
    images: issueData.images || [],
    createdAt: now,
    updatedAt: now,
    resolvedAt: null,
    priority: calculatePriority(issueData.severity),
    comments: [],
    isEmergency: false
  };
};

// Update issue data object
const updateIssueData = (updates) => {
  const allowedUpdates = [
    'status', 'assignedTo', 'description', 'severity', 
    'category', 'priority', 'isEmergency', 'images'
  ];
  
  const filteredUpdates = {};
  
  Object.keys(updates).forEach(key => {
    if (allowedUpdates.includes(key)) {
      filteredUpdates[key] = updates[key];
    }
  });
  
  filteredUpdates.updatedAt = new Date();
  
  // Set resolved timestamp if status is resolved
  if (updates.status === 'resolved') {
    filteredUpdates.resolvedAt = new Date();
  }
  
  return filteredUpdates;
};

// Calculate priority based on severity
const calculatePriority = (severity) => {
  const priorityMap = {
    'low': 1,
    'medium': 2,
    'high': 3,
    'critical': 4
  };
  return priorityMap[severity] || 1;
};

// Add comment to issue
const createComment = (text, userId) => {
  return {
    commentId: `COMMENT_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    userId: userId,
    text: text.trim(),
    createdAt: new Date()
  };
};

// Issue validation functions
const validateIssueData = (issueData, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || issueData.location !== undefined) {
    if (!issueData.location) {
      errors.push('Location is required');
    } else {
      if (!issueData.location.lat || !issueData.location.lng) {
        errors.push('Location must include valid latitude and longitude');
      }
      
      if (Math.abs(issueData.location.lat) > 90) {
        errors.push('Latitude must be between -90 and 90');
      }
      
      if (Math.abs(issueData.location.lng) > 180) {
        errors.push('Longitude must be between -180 and 180');
      }
    }
  }

  if (!isUpdate || issueData.severity !== undefined) {
    if (!['low', 'medium', 'high', 'critical'].includes(issueData.severity)) {
      errors.push('Severity must be low, medium, high, or critical');
    }
  }

  if (!isUpdate || issueData.description !== undefined) {
    if (!issueData.description || issueData.description.trim().length < 10) {
      errors.push('Description must be at least 10 characters long');
    }
    
    if (issueData.description && issueData.description.length > 1000) {
      errors.push('Description cannot exceed 1000 characters');
    }
  }

  if (!isUpdate || issueData.category !== undefined) {
    if (!['infrastructure', 'utilities', 'safety', 'environment', 'other'].includes(issueData.category)) {
      errors.push('Category must be infrastructure, utilities, safety, environment, or other');
    }
  }

  if (issueData.status !== undefined) {
    if (!['pending', 'in_progress', 'resolved', 'rejected'].includes(issueData.status)) {
      errors.push('Status must be pending, in_progress, resolved, or rejected');
    }
  }

  return errors;
};

module.exports = {
  issueSchema,
  generateIssueId,
  createIssueData,
  updateIssueData,
  createComment,
  validateIssueData,
  calculatePriority
};