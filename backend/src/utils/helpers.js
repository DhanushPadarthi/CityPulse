/**
 * Common utility functions
 */

/**
 * Generate unique IDs
 */
const generateId = (prefix = 'ID') => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}_${timestamp}_${random}`;
};

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in kilometers
  
  return distance;
};

const toRadians = (degrees) => {
  return degrees * (Math.PI / 180);
};

/**
 * Find nearest staff based on location
 */
const findNearestStaff = (issueLocation, staffList, maxDistance = 10) => {
  return staffList
    .filter(staff => 
      staff.location && 
      staff.location.lat && 
      staff.location.lng && 
      staff.status === 'available' &&
      staff.workload.current < staff.workload.maximum
    )
    .map(staff => ({
      ...staff,
      distance: calculateDistance(
        issueLocation.lat,
        issueLocation.lng,
        staff.location.lat,
        staff.location.lng
      )
    }))
    .filter(staff => staff.distance <= maxDistance)
    .sort((a, b) => a.distance - b.distance);
};

/**
 * Auto-assign staff to issue based on department and location
 */
const autoAssignStaff = (issue, staffList) => {
  // Filter staff by department
  const departmentStaff = staffList.filter(staff => 
    staff.department === issue.category && 
    staff.status === 'available' &&
    staff.workload.current < staff.workload.maximum
  );

  if (departmentStaff.length === 0) {
    // If no department match, look for general staff
    const generalStaff = staffList.filter(staff => 
      staff.department === 'general' && 
      staff.status === 'available' &&
      staff.workload.current < staff.workload.maximum
    );
    
    if (generalStaff.length === 0) return null;
    
    // Find nearest general staff
    const nearestStaff = findNearestStaff(issue.location, generalStaff, 20);
    return nearestStaff.length > 0 ? nearestStaff[0] : null;
  }

  // Find nearest staff from department
  const nearestStaff = findNearestStaff(issue.location, departmentStaff, 15);
  return nearestStaff.length > 0 ? nearestStaff[0] : null;
};

/**
 * Format response data
 */
const formatResponse = (status, message, data = null, meta = null) => {
  const response = {
    status,
    message,
    timestamp: new Date().toISOString()
  };

  if (data !== null) {
    response.data = data;
  }

  if (meta !== null) {
    response.meta = meta;
  }

  return response;
};

/**
 * Success response helper
 */
const successResponse = (message, data = null, meta = null) => {
  return formatResponse('success', message, data, meta);
};

/**
 * Error response helper
 */
const errorResponse = (message, data = null) => {
  return formatResponse('error', message, data);
};

/**
 * Sanitize input data
 */
const sanitizeInput = (input) => {
  if (typeof input === 'string') {
    return input.trim().replace(/[<>]/g, ''); // Basic XSS prevention
  }
  
  if (typeof input === 'object' && input !== null) {
    const sanitized = {};
    for (const key in input) {
      if (input.hasOwnProperty(key)) {
        sanitized[key] = sanitizeInput(input[key]);
      }
    }
    return sanitized;
  }
  
  return input;
};

/**
 * Validate coordinates
 */
const isValidCoordinates = (lat, lng) => {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
};

/**
 * Parse query parameters for filtering and pagination
 */
const parseQueryParams = (query) => {
  const params = {
    page: parseInt(query.page) || 1,
    limit: Math.min(parseInt(query.limit) || 10, 100), // Max 100 items per page
    sortBy: query.sortBy || 'createdAt',
    sortOrder: query.sortOrder === 'asc' ? 'asc' : 'desc',
    filters: []
  };

  // Parse filters (format: field:operator:value)
  if (query.filter) {
    const filters = Array.isArray(query.filter) ? query.filter : [query.filter];
    
    filters.forEach(filter => {
      const parts = filter.split(':');
      if (parts.length === 3) {
        params.filters.push({
          field: parts[0],
          operator: parts[1],
          value: parts[2]
        });
      }
    });
  }

  // Parse specific common filters
  if (query.status) {
    params.filters.push({
      field: 'status',
      operator: '==',
      value: query.status
    });
  }

  if (query.severity) {
    params.filters.push({
      field: 'severity',
      operator: '==',
      value: query.severity
    });
  }

  if (query.category) {
    params.filters.push({
      field: 'category',
      operator: '==',
      value: query.category
    });
  }

  if (query.assignedTo) {
    params.filters.push({
      field: 'assignedTo',
      operator: '==',
      value: query.assignedTo
    });
  }

  return params;
};

/**
 * Calculate issue priority based on multiple factors
 */
const calculateIssuePriority = (severity, age, emergencyFlag = false) => {
  let priority = 1;
  
  // Base priority from severity
  const severityPriority = {
    'low': 1,
    'medium': 2,
    'high': 3,
    'critical': 4
  };
  
  priority = severityPriority[severity] || 1;
  
  // Increase priority based on age (days)
  const ageInDays = age / (1000 * 60 * 60 * 24);
  if (ageInDays > 7) priority += 1;
  if (ageInDays > 30) priority += 1;
  
  // Emergency flag adds highest priority
  if (emergencyFlag) priority += 3;
  
  return Math.min(priority, 5); // Cap at 5
};

/**
 * Generate search keywords for better search functionality
 */
const generateSearchKeywords = (text) => {
  if (!text || typeof text !== 'string') return [];
  
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, '') // Remove special characters
    .split(/\s+/)
    .filter(word => word.length > 2); // Only words with more than 2 characters
  
  const keywords = [...words];
  
  // Add partial matches
  words.forEach(word => {
    for (let i = 3; i <= word.length; i++) {
      keywords.push(word.substring(0, i));
    }
  });
  
  return [...new Set(keywords)]; // Remove duplicates
};

/**
 * Async retry utility
 */
const retryAsync = async (fn, retries = 3, delay = 1000) => {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) {
      throw error;
    }
    
    console.log(`Retry attempt remaining: ${retries}`);
    await new Promise(resolve => setTimeout(resolve, delay));
    return retryAsync(fn, retries - 1, delay * 2); // Exponential backoff
  }
};

module.exports = {
  generateId,
  calculateDistance,
  findNearestStaff,
  autoAssignStaff,
  formatResponse,
  successResponse,
  errorResponse,
  sanitizeInput,
  isValidCoordinates,
  parseQueryParams,
  calculateIssuePriority,
  generateSearchKeywords,
  retryAsync
};