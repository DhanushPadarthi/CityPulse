const express = require('express');
const { body, validationResult } = require('express-validator');
const { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy 
} = require('firebase/firestore');

const { db } = require('../config/firebase');
const { authenticateToken, adminOnly, adminOrStaff } = require('../middleware/auth');
const { upload: uploadLimiter } = require('../middleware/rateLimiter');
const { uploadMiddleware, handleUploadError, storageService } = require('../services/storageService');
const { issuesService } = require('../services/firestoreService');
const { 
  createIssueData, 
  updateIssueData, 
  validateIssueData, 
  createComment 
} = require('../models/Issue');
const { 
  successResponse, 
  errorResponse, 
  parseQueryParams, 
  autoAssignStaff,
  sanitizeInput 
} = require('../utils/helpers');

const router = express.Router();

// Validation rules
const createIssueValidation = [
  body('location.lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
  body('location.lng').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  body('location.address').optional().isString().trim(),
  body('severity').isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid severity'),
  body('description').isLength({ min: 10, max: 1000 }).withMessage('Description must be 10-1000 characters'),
  body('category').isIn(['infrastructure', 'utilities', 'safety', 'environment', 'other']).withMessage('Invalid category')
];

const updateIssueValidation = [
  body('status').optional().isIn(['pending', 'in_progress', 'resolved', 'rejected']).withMessage('Invalid status'),
  body('severity').optional().isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid severity'),
  body('description').optional().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10-1000 characters'),
  body('category').optional().isIn(['infrastructure', 'utilities', 'safety', 'environment', 'other']).withMessage('Invalid category'),
  body('assignedTo').optional().isString(),
  body('priority').optional().isInt({ min: 1, max: 5 }).withMessage('Priority must be 1-5')
];

// GET /api/issues - Get all issues with filtering and pagination
router.get('/', authenticateToken, adminOrStaff, async (req, res, next) => {
  try {
    const queryParams = parseQueryParams(req.query);
    
    // Staff can only see their assigned issues
    if (req.user.role === 'staff') {
      queryParams.filters.push({
        field: 'assignedTo',
        operator: '==',
        value: req.user.uid
      });
    }

    const result = await issuesService.getPaginated(
      queryParams.page,
      queryParams.limit,
      queryParams.sortBy,
      queryParams.sortOrder
    );

    res.json(successResponse(
      'Issues retrieved successfully',
      result.documents,
      {
        pagination: result.pagination,
        filters: queryParams.filters
      }
    ));

  } catch (error) {
    console.error('Error fetching issues:', error);
    next(error);
  }
});

// GET /api/issues/stats - Get issue statistics
router.get('/stats', authenticateToken, adminOnly, async (req, res, next) => {
  try {
    const allIssues = await issuesService.getAll();
    
    const stats = {
      total: allIssues.length,
      pending: allIssues.filter(issue => issue.status === 'pending').length,
      in_progress: allIssues.filter(issue => issue.status === 'in_progress').length,
      resolved: allIssues.filter(issue => issue.status === 'resolved').length,
      rejected: allIssues.filter(issue => issue.status === 'rejected').length,
      emergency: allIssues.filter(issue => issue.isEmergency).length,
      by_severity: {
        low: allIssues.filter(issue => issue.severity === 'low').length,
        medium: allIssues.filter(issue => issue.severity === 'medium').length,
        high: allIssues.filter(issue => issue.severity === 'high').length,
        critical: allIssues.filter(issue => issue.severity === 'critical').length
      },
      by_category: {
        infrastructure: allIssues.filter(issue => issue.category === 'infrastructure').length,
        utilities: allIssues.filter(issue => issue.category === 'utilities').length,
        safety: allIssues.filter(issue => issue.category === 'safety').length,
        environment: allIssues.filter(issue => issue.category === 'environment').length,
        other: allIssues.filter(issue => issue.category === 'other').length
      }
    };

    res.json(successResponse('Issue statistics retrieved successfully', stats));

  } catch (error) {
    console.error('Error fetching issue stats:', error);
    next(error);
  }
});

// GET /api/issues/:id - Get issue by ID
router.get('/:id', authenticateToken, adminOrStaff, async (req, res, next) => {
  try {
    const { id } = req.params;
    const issue = await issuesService.getById(id);

    if (!issue) {
      return res.status(404).json(errorResponse('Issue not found'));
    }

    // Staff can only view their assigned issues
    if (req.user.role === 'staff' && issue.assignedTo !== req.user.uid) {
      return res.status(403).json(errorResponse('Access denied'));
    }

    res.json(successResponse('Issue retrieved successfully', issue));

  } catch (error) {
    console.error('Error fetching issue:', error);
    next(error);
  }
});

// POST /api/issues - Create new issue
router.post('/', authenticateToken, createIssueValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json(errorResponse('Validation failed', errors.array()));
    }

    const issueData = sanitizeInput(req.body);
    
    // Validate issue data
    const validationErrors = validateIssueData(issueData);
    if (validationErrors.length > 0) {
      return res.status(400).json(errorResponse('Validation failed', validationErrors));
    }

    // Create issue
    const newIssueData = createIssueData(issueData, req.user.uid);
    
    // Auto-assign staff if available (implement this later with staff data)
    // For now, leave assignedTo as null
    
    const issue = await issuesService.create(newIssueData, newIssueData.issueId);

    res.status(201).json(successResponse('Issue created successfully', issue));

  } catch (error) {
    console.error('Error creating issue:', error);
    next(error);
  }
});

// PATCH /api/issues/:id - Update issue
router.patch('/:id', authenticateToken, adminOrStaff, updateIssueValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json(errorResponse('Validation failed', errors.array()));
    }

    const { id } = req.params;
    const updates = sanitizeInput(req.body);

    // Get existing issue
    const existingIssue = await issuesService.getById(id);
    if (!existingIssue) {
      return res.status(404).json(errorResponse('Issue not found'));
    }

    // Staff can only update their assigned issues and limited fields
    if (req.user.role === 'staff') {
      if (existingIssue.assignedTo !== req.user.uid) {
        return res.status(403).json(errorResponse('Access denied'));
      }
      
      // Staff can only update status and add comments
      const allowedUpdates = ['status'];
      const filteredUpdates = {};
      allowedUpdates.forEach(field => {
        if (updates[field] !== undefined) {
          filteredUpdates[field] = updates[field];
        }
      });
      updates = filteredUpdates;
    }

    // Validate updates
    const validationErrors = validateIssueData(updates, true);
    if (validationErrors.length > 0) {
      return res.status(400).json(errorResponse('Validation failed', validationErrors));
    }

    const updateData = updateIssueData(updates);
    await issuesService.update(id, updateData);

    const updatedIssue = await issuesService.getById(id);
    res.json(successResponse('Issue updated successfully', updatedIssue));

  } catch (error) {
    console.error('Error updating issue:', error);
    next(error);
  }
});

// POST /api/issues/:id/images - Upload images to issue
router.post('/:id/images', 
  authenticateToken, 
  adminOrStaff,
  uploadLimiter,
  uploadMiddleware.multiple('images', 5),
  handleUploadError,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      if (!req.files || req.files.length === 0) {
        return res.status(400).json(errorResponse('No images provided'));
      }

      // Get existing issue
      const existingIssue = await issuesService.getById(id);
      if (!existingIssue) {
        return res.status(404).json(errorResponse('Issue not found'));
      }

      // Staff can only upload to their assigned issues
      if (req.user.role === 'staff' && existingIssue.assignedTo !== req.user.uid) {
        return res.status(403).json(errorResponse('Access denied'));
      }

      // Upload images to Firebase Storage
      const folderPath = `issues/${id}`;
      const uploadResults = await storageService.uploadMultipleFiles(req.files, folderPath);

      // Update issue with new image URLs
      const newImageUrls = uploadResults.map(result => result.url);
      const existingImages = existingIssue.images || [];
      const updatedImages = [...existingImages, ...newImageUrls];

      await issuesService.update(id, {
        images: updatedImages,
        updatedAt: new Date()
      });

      res.json(successResponse('Images uploaded successfully', {
        uploadedImages: uploadResults,
        totalImages: updatedImages.length
      }));

    } catch (error) {
      console.error('Error uploading images:', error);
      next(error);
    }
  }
);

// DELETE /api/issues/:id/images/:imageIndex - Remove image from issue
router.delete('/:id/images/:imageIndex', authenticateToken, adminOnly, async (req, res, next) => {
  try {
    const { id, imageIndex } = req.params;
    const index = parseInt(imageIndex);

    const existingIssue = await issuesService.getById(id);
    if (!existingIssue) {
      return res.status(404).json(errorResponse('Issue not found'));
    }

    if (!existingIssue.images || index >= existingIssue.images.length || index < 0) {
      return res.status(400).json(errorResponse('Invalid image index'));
    }

    // Remove image from Firebase Storage
    const imageUrl = existingIssue.images[index];
    try {
      // Extract file path from URL
      const urlParts = imageUrl.split('/o/')[1]?.split('?')[0];
      if (urlParts) {
        const filePath = decodeURIComponent(urlParts);
        await storageService.deleteFile(filePath);
      }
    } catch (storageError) {
      console.warn('Failed to delete image from storage:', storageError);
    }

    // Update issue by removing image URL
    const updatedImages = existingIssue.images.filter((_, i) => i !== index);
    await issuesService.update(id, {
      images: updatedImages,
      updatedAt: new Date()
    });

    res.json(successResponse('Image removed successfully', { remainingImages: updatedImages.length }));

  } catch (error) {
    console.error('Error removing image:', error);
    next(error);
  }
});

// POST /api/issues/:id/comments - Add comment to issue
router.post('/:id/comments', 
  authenticateToken, 
  adminOrStaff,
  [body('text').isLength({ min: 1, max: 500 }).withMessage('Comment must be 1-500 characters')],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(errorResponse('Validation failed', errors.array()));
      }

      const { id } = req.params;
      const { text } = sanitizeInput(req.body);

      const existingIssue = await issuesService.getById(id);
      if (!existingIssue) {
        return res.status(404).json(errorResponse('Issue not found'));
      }

      // Staff can only comment on their assigned issues
      if (req.user.role === 'staff' && existingIssue.assignedTo !== req.user.uid) {
        return res.status(403).json(errorResponse('Access denied'));
      }

      const comment = createComment(text, req.user.uid);
      const existingComments = existingIssue.comments || [];
      const updatedComments = [...existingComments, comment];

      await issuesService.update(id, {
        comments: updatedComments,
        updatedAt: new Date()
      });

      res.json(successResponse('Comment added successfully', comment));

    } catch (error) {
      console.error('Error adding comment:', error);
      next(error);
    }
  }
);

// PATCH /api/issues/:id/assign - Assign issue to staff (Admin only)
router.patch('/:id/assign', 
  authenticateToken, 
  adminOnly,
  [body('staffId').isString().notEmpty().withMessage('Staff ID is required')],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(errorResponse('Validation failed', errors.array()));
      }

      const { id } = req.params;
      const { staffId } = req.body;

      const existingIssue = await issuesService.getById(id);
      if (!existingIssue) {
        return res.status(404).json(errorResponse('Issue not found'));
      }

      // Verify staff exists and is available
      // TODO: Add staff validation once staff routes are implemented

      await issuesService.update(id, {
        assignedTo: staffId,
        status: 'in_progress',
        updatedAt: new Date()
      });

      const updatedIssue = await issuesService.getById(id);
      res.json(successResponse('Issue assigned successfully', updatedIssue));

    } catch (error) {
      console.error('Error assigning issue:', error);
      next(error);
    }
  }
);

// PATCH /api/issues/:id/emergency - Toggle emergency status (Admin only)
router.patch('/:id/emergency', 
  authenticateToken, 
  adminOnly,
  [body('isEmergency').isBoolean().withMessage('isEmergency must be boolean')],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(errorResponse('Validation failed', errors.array()));
      }

      const { id } = req.params;
      const { isEmergency } = req.body;

      const existingIssue = await issuesService.getById(id);
      if (!existingIssue) {
        return res.status(404).json(errorResponse('Issue not found'));
      }

      await issuesService.update(id, {
        isEmergency: isEmergency,
        priority: isEmergency ? 5 : existingIssue.priority,
        updatedAt: new Date()
      });

      const updatedIssue = await issuesService.getById(id);
      res.json(successResponse(
        `Issue ${isEmergency ? 'marked as' : 'unmarked from'} emergency successfully`, 
        updatedIssue
      ));

    } catch (error) {
      console.error('Error toggling emergency status:', error);
      next(error);
    }
  }
);

// DELETE /api/issues/:id - Delete issue (Admin only)
router.delete('/:id', authenticateToken, adminOnly, async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingIssue = await issuesService.getById(id);
    if (!existingIssue) {
      return res.status(404).json(errorResponse('Issue not found'));
    }

    // Delete associated images from storage
    if (existingIssue.images && existingIssue.images.length > 0) {
      try {
        const folderPath = `issues/${id}`;
        const files = await storageService.listFiles(folderPath);
        if (files.length > 0) {
          const filePaths = files.map(file => file.fullPath);
          await storageService.deleteMultipleFiles(filePaths);
        }
      } catch (storageError) {
        console.warn('Failed to delete issue images from storage:', storageError);
      }
    }

    await issuesService.delete(id);

    res.json(successResponse('Issue deleted successfully', { deletedId: id }));

  } catch (error) {
    console.error('Error deleting issue:', error);
    next(error);
  }
});

module.exports = router;