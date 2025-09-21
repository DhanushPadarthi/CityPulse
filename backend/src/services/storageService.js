const { 
  ref, 
  uploadBytes, 
  getDownloadURL, 
  deleteObject, 
  listAll 
} = require('firebase/storage');
const { storage } = require('../config/firebase');
const multer = require('multer');
const path = require('path');

/**
 * Firebase Storage service for handling file operations
 */
class StorageService {
  constructor() {
    this.storage = storage;
  }

  /**
   * Upload a file to Firebase Storage
   */
  async uploadFile(file, folder, fileName = null) {
    try {
      const timestamp = Date.now();
      const ext = path.extname(file.originalname);
      const finalFileName = fileName || `${timestamp}_${Math.random().toString(36).substring(2, 8)}${ext}`;
      
      const storageRef = ref(this.storage, `${folder}/${finalFileName}`);
      const snapshot = await uploadBytes(storageRef, file.buffer, {
        contentType: file.mimetype,
      });

      const downloadURL = await getDownloadURL(snapshot.ref);
      
      return {
        fileName: finalFileName,
        url: downloadURL,
        fullPath: snapshot.ref.fullPath,
        size: snapshot.metadata.size,
        contentType: snapshot.metadata.contentType
      };
    } catch (error) {
      console.error('Error uploading file to Firebase Storage:', error);
      throw error;
    }
  }

  /**
   * Upload multiple files
   */
  async uploadMultipleFiles(files, folder) {
    try {
      const uploadPromises = files.map(file => this.uploadFile(file, folder));
      const results = await Promise.all(uploadPromises);
      return results;
    } catch (error) {
      console.error('Error uploading multiple files:', error);
      throw error;
    }
  }

  /**
   * Delete a file from Firebase Storage
   */
  async deleteFile(filePath) {
    try {
      const fileRef = ref(this.storage, filePath);
      await deleteObject(fileRef);
      return { success: true, message: 'File deleted successfully' };
    } catch (error) {
      console.error('Error deleting file from Firebase Storage:', error);
      throw error;
    }
  }

  /**
   * Delete multiple files
   */
  async deleteMultipleFiles(filePaths) {
    try {
      const deletePromises = filePaths.map(path => this.deleteFile(path));
      const results = await Promise.all(deletePromises);
      return results;
    } catch (error) {
      console.error('Error deleting multiple files:', error);
      throw error;
    }
  }

  /**
   * List all files in a folder
   */
  async listFiles(folder) {
    try {
      const folderRef = ref(this.storage, folder);
      const result = await listAll(folderRef);
      
      const files = await Promise.all(
        result.items.map(async (itemRef) => {
          const url = await getDownloadURL(itemRef);
          return {
            name: itemRef.name,
            fullPath: itemRef.fullPath,
            url: url
          };
        })
      );

      return files;
    } catch (error) {
      console.error('Error listing files:', error);
      throw error;
    }
  }

  /**
   * Get download URL for a file
   */
  async getFileURL(filePath) {
    try {
      const fileRef = ref(this.storage, filePath);
      const url = await getDownloadURL(fileRef);
      return url;
    } catch (error) {
      console.error('Error getting file URL:', error);
      throw error;
    }
  }
}

// Configure Multer for memory storage
const multerStorage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  // Check file type
  const allowedTypes = process.env.ALLOWED_FILE_TYPES?.split(',') || [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only images are allowed.'), false);
  }
};

const upload = multer({
  storage: multerStorage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB default
    files: 10 // Maximum 10 files per request
  },
  fileFilter: fileFilter
});

// Middleware configurations
const uploadMiddleware = {
  single: (fieldName) => upload.single(fieldName),
  multiple: (fieldName, maxCount = 5) => upload.array(fieldName, maxCount),
  fields: (fields) => upload.fields(fields),
  any: () => upload.any()
};

// Error handler for multer
const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        status: 'error',
        message: 'File size too large'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        status: 'error',
        message: 'Too many files'
      });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        status: 'error',
        message: 'Unexpected file field'
      });
    }
  }

  if (error.message === 'Invalid file type. Only images are allowed.') {
    return res.status(400).json({
      status: 'error',
      message: error.message
    });
  }

  next(error);
};

// Create storage service instance
const storageService = new StorageService();

module.exports = {
  StorageService,
  storageService,
  uploadMiddleware,
  handleUploadError
};