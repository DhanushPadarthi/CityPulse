// Emergency model structure and validation
const emergencySchema = {
  emergencyId: {
    type: 'string',
    required: true,
    description: 'Unique emergency identifier'
  },
  issueId: {
    type: 'string',
    required: true,
    description: 'Reference to the related issue'
  },
  userId: {
    type: 'string',
    required: true,
    description: 'UID of user who reported the emergency'
  },
  reportedBy: {
    type: 'string',
    required: true,
    description: 'Name of the person who reported'
  },
  emergencyType: {
    type: 'string',
    required: true,
    enum: ['fire', 'flood', 'accident', 'medical', 'security', 'infrastructure_collapse', 'other'],
    description: 'Type of emergency'
  },
  severity: {
    type: 'string',
    required: true,
    enum: ['medium', 'high', 'critical'],
    description: 'Emergency severity level'
  },
  status: {
    type: 'string',
    required: true,
    enum: ['reported', 'verified', 'responding', 'resolved', 'false_alarm'],
    default: 'reported',
    description: 'Current emergency status'
  },
  priority: {
    type: 'number',
    required: true,
    min: 1,
    max: 10,
    description: 'Priority score (1-10, 10 being highest)'
  },
  location: {
    type: 'object',
    required: true,
    properties: {
      lat: { type: 'number', required: true },
      lng: { type: 'number', required: true },
      address: { type: 'string', required: false }
    },
    description: 'Emergency location'
  },
  description: {
    type: 'string',
    required: true,
    minLength: 10,
    maxLength: 1000,
    description: 'Detailed description of the emergency'
  },
  assignedTo: {
    type: 'array',
    items: { type: 'string' },
    description: 'Array of staff/responder IDs assigned'
  },
  responseTime: {
    type: 'object',
    properties: {
      targetMinutes: { type: 'number', default: 15 },
      actualMinutes: { type: 'number', required: false },
      responseStarted: { type: 'timestamp', required: false },
      responseCompleted: { type: 'timestamp', required: false }
    },
    description: 'Response time tracking'
  },
  penalty: {
    type: 'object',
    properties: {
      applied: { type: 'boolean', default: false },
      reason: { type: 'string', required: false },
      amount: { type: 'number', default: 0 },
      appliedBy: { type: 'string', required: false },
      appliedAt: { type: 'timestamp', required: false }
    },
    description: 'Penalty information for false reports'
  },
  verification: {
    type: 'object',
    properties: {
      isVerified: { type: 'boolean', default: false },
      verifiedBy: { type: 'string', required: false },
      verifiedAt: { type: 'timestamp', required: false },
      verificationNotes: { type: 'string', required: false }
    },
    description: 'Emergency verification details'
  },
  images: {
    type: 'array',
    items: { type: 'string' },
    description: 'Array of emergency image URLs'
  },
  createdAt: {
    type: 'timestamp',
    required: true,
    description: 'Emergency creation timestamp'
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
  }
};

// Generate unique emergency ID
const generateEmergencyId = () => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `EMRG_${timestamp}_${random}`;
};

// Create emergency data object
const createEmergencyData = (emergencyData, userId, reportedBy, issueId) => {
  const now = new Date();
  const priority = calculateEmergencyPriority(emergencyData.emergencyType, emergencyData.severity);
  
  return {
    emergencyId: generateEmergencyId(),
    issueId: issueId,
    userId: userId,
    reportedBy: reportedBy,
    emergencyType: emergencyData.emergencyType,
    severity: emergencyData.severity,
    status: 'reported',
    priority: priority,
    location: {
      lat: parseFloat(emergencyData.location.lat),
      lng: parseFloat(emergencyData.location.lng),
      address: emergencyData.location.address || null
    },
    description: emergencyData.description.trim(),
    assignedTo: [],
    responseTime: {
      targetMinutes: getTargetResponseTime(emergencyData.severity),
      actualMinutes: null,
      responseStarted: null,
      responseCompleted: null
    },
    penalty: {
      applied: false,
      reason: null,
      amount: 0,
      appliedBy: null,
      appliedAt: null
    },
    verification: {
      isVerified: false,
      verifiedBy: null,
      verifiedAt: null,
      verificationNotes: null
    },
    images: emergencyData.images || [],
    createdAt: now,
    updatedAt: now,
    resolvedAt: null
  };
};

// Update emergency data object
const updateEmergencyData = (updates) => {
  const allowedUpdates = [
    'status', 'priority', 'assignedTo', 'description', 
    'responseTime', 'verification', 'images'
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

// Calculate emergency priority (1-10)
const calculateEmergencyPriority = (type, severity) => {
  const baseScores = {
    'fire': 9,
    'flood': 8,
    'infrastructure_collapse': 9,
    'medical': 8,
    'accident': 7,
    'security': 6,
    'other': 5
  };
  
  const severityMultiplier = {
    'medium': 0.7,
    'high': 0.9,
    'critical': 1.0
  };
  
  const baseScore = baseScores[type] || 5;
  const multiplier = severityMultiplier[severity] || 0.7;
  
  return Math.min(Math.ceil(baseScore * multiplier), 10);
};

// Get target response time based on severity (in minutes)
const getTargetResponseTime = (severity) => {
  const responseTimeMap = {
    'critical': 5,
    'high': 10,
    'medium': 15
  };
  
  return responseTimeMap[severity] || 15;
};

// Apply penalty for false report
const applyPenalty = (reason, amount, appliedBy) => {
  return {
    penalty: {
      applied: true,
      reason: reason,
      amount: amount,
      appliedBy: appliedBy,
      appliedAt: new Date()
    },
    updatedAt: new Date()
  };
};

// Verify emergency
const verifyEmergency = (verifiedBy, notes = '') => {
  return {
    verification: {
      isVerified: true,
      verifiedBy: verifiedBy,
      verifiedAt: new Date(),
      verificationNotes: notes
    },
    status: 'verified',
    updatedAt: new Date()
  };
};

// Start emergency response
const startResponse = (assignedStaffIds) => {
  return {
    assignedTo: assignedStaffIds,
    status: 'responding',
    responseTime: {
      responseStarted: new Date()
    },
    updatedAt: new Date()
  };
};

// Emergency validation functions
const validateEmergencyData = (emergencyData, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || emergencyData.emergencyType !== undefined) {
    const validTypes = ['fire', 'flood', 'accident', 'medical', 'security', 'infrastructure_collapse', 'other'];
    if (!emergencyData.emergencyType || !validTypes.includes(emergencyData.emergencyType)) {
      errors.push('Emergency type must be one of: fire, flood, accident, medical, security, infrastructure_collapse, other');
    }
  }

  if (!isUpdate || emergencyData.severity !== undefined) {
    if (!['medium', 'high', 'critical'].includes(emergencyData.severity)) {
      errors.push('Severity must be medium, high, or critical');
    }
  }

  if (!isUpdate || emergencyData.location !== undefined) {
    if (!emergencyData.location) {
      errors.push('Location is required');
    } else {
      if (!emergencyData.location.lat || !emergencyData.location.lng) {
        errors.push('Location must include valid latitude and longitude');
      }
    }
  }

  if (!isUpdate || emergencyData.description !== undefined) {
    if (!emergencyData.description || emergencyData.description.trim().length < 10) {
      errors.push('Description must be at least 10 characters long');
    }
  }

  if (emergencyData.priority !== undefined) {
    if (emergencyData.priority < 1 || emergencyData.priority > 10) {
      errors.push('Priority must be between 1 and 10');
    }
  }

  return errors;
};

module.exports = {
  emergencySchema,
  generateEmergencyId,
  createEmergencyData,
  updateEmergencyData,
  calculateEmergencyPriority,
  getTargetResponseTime,
  applyPenalty,
  verifyEmergency,
  startResponse,
  validateEmergencyData
};