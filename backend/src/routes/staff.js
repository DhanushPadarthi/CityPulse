const express = require('express');
const { body, validationResult } = require('express-validator');
const { db } = require('../config/firebase');
const { authenticateToken, adminOnly, adminOrStaff } = require('../middleware/auth');
const { staffService, usersService } = require('../services/firestoreService');
const { 
  createStaffData, 
  updateStaffData, 
  validateStaffData,
  assignIssue,
  completeIssue,
  calculateEfficiency 
} = require('../models/Staff');
const { 
  successResponse, 
  errorResponse, 
  parseQueryParams,
  sanitizeInput 
} = require('../utils/helpers');

const router = express.Router();

// Validation rules
const createStaffValidation = [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('phone').optional().isMobilePhone().withMessage('Valid phone number required'),
  body('department').isIn(['infrastructure', 'utilities', 'safety', 'environment', 'general']).withMessage('Invalid department'),
  body('location.lat').optional().isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
  body('location.lng').optional().isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  body('location.area').optional().isString().trim()
];

// GET /api/staff - Get all staff with filtering and pagination
router.get('/', authenticateToken, adminOnly, async (req, res, next) => {
  try {
    const queryParams = parseQueryParams(req.query);
    
    const result = await staffService.getPaginated(
      queryParams.page,
      queryParams.limit,
      queryParams.sortBy,
      queryParams.sortOrder
    );

    res.json(successResponse(
      'Staff members retrieved successfully',
      result.documents,
      {
        pagination: result.pagination,
        filters: queryParams.filters
      }
    ));

  } catch (error) {
    console.error('Error fetching staff:', error);
    next(error);
  }
});

// GET /api/staff/available - Get available staff for assignment
router.get('/available', authenticateToken, adminOnly, async (req, res, next) => {
  try {
    const { department, maxDistance, lat, lng } = req.query;
    
    let filters = [
      { field: 'status', operator: '==', value: 'available' },
      { field: 'isActive', operator: '==', value: true }
    ];

    if (department) {
      filters.push({ field: 'department', operator: '==', value: department });
    }

    const availableStaff = await staffService.getAll(filters);
    
    // Filter by workload capacity
    const capacityStaff = availableStaff.filter(staff => 
      staff.workload.current < staff.workload.maximum
    );

    // If location provided, calculate distances and sort by proximity
    let resultStaff = capacityStaff;
    if (lat && lng && maxDistance) {
      const { findNearestStaff } = require('../utils/helpers');
      const issueLocation = { lat: parseFloat(lat), lng: parseFloat(lng) };
      resultStaff = findNearestStaff(issueLocation, capacityStaff, parseFloat(maxDistance));
    }

    res.json(successResponse(
      'Available staff retrieved successfully',
      resultStaff,
      { 
        totalAvailable: resultStaff.length,
        filters: { department, maxDistance, location: lat && lng ? { lat, lng } : null }
      }
    ));

  } catch (error) {
    console.error('Error fetching available staff:', error);
    next(error);
  }
});

// GET /api/staff/stats - Get staff statistics
router.get('/stats', authenticateToken, adminOnly, async (req, res, next) => {
  try {
    const allStaff = await staffService.getAll();
    
    const stats = {
      total: allStaff.length,
      active: allStaff.filter(staff => staff.isActive).length,
      available: allStaff.filter(staff => staff.status === 'available' && staff.isActive).length,
      busy: allStaff.filter(staff => staff.status === 'busy').length,
      offline: allStaff.filter(staff => staff.status === 'offline').length,
      by_department: {
        infrastructure: allStaff.filter(staff => staff.department === 'infrastructure').length,
        utilities: allStaff.filter(staff => staff.department === 'utilities').length,
        safety: allStaff.filter(staff => staff.department === 'safety').length,
        environment: allStaff.filter(staff => staff.department === 'environment').length,
        general: allStaff.filter(staff => staff.department === 'general').length
      },
      workload: {
        totalCapacity: allStaff.reduce((sum, staff) => sum + staff.workload.maximum, 0),
        currentLoad: allStaff.reduce((sum, staff) => sum + staff.workload.current, 0),
        averageEfficiency: allStaff.reduce((sum, staff) => sum + staff.workload.efficiency, 0) / allStaff.length || 0
      }
    };

    stats.workload.utilizationRate = stats.workload.totalCapacity > 0 
      ? (stats.workload.currentLoad / stats.workload.totalCapacity * 100).toFixed(2)
      : 0;

    res.json(successResponse('Staff statistics retrieved successfully', stats));

  } catch (error) {
    console.error('Error fetching staff stats:', error);
    next(error);
  }
});

module.exports = router;