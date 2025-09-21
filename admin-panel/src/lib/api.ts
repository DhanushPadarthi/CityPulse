import axios, { AxiosInstance, AxiosResponse } from 'axios';

// API configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API Response types
export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  message: string;
  data?: T;
  meta?: any;
  errors?: any[];
}

// Authentication API
export const authApi = {
  // Register new user
  register: async (userData: {
    email: string;
    password: string;
    name: string;
    role: 'admin' | 'staff';
  }): Promise<ApiResponse> => {
    const response = await apiClient.post('/auth/register', userData);
    return response.data;
  },

  // Login user
  login: async (credentials: {
    email: string;
    password: string;
  }): Promise<ApiResponse> => {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data;
  },

  // Logout user
  logout: async (): Promise<ApiResponse> => {
    const response = await apiClient.post('/auth/logout');
    return response.data;
  },

  // Get current user profile
  getProfile: async (): Promise<ApiResponse> => {
    const response = await apiClient.get('/auth/profile');
    return response.data;
  },

  // Update user profile
  updateProfile: async (updates: { name?: string }): Promise<ApiResponse> => {
    const response = await apiClient.patch('/auth/profile', updates);
    return response.data;
  },

  // Verify token
  verifyToken: async (): Promise<ApiResponse> => {
    const response = await apiClient.get('/auth/verify');
    return response.data;
  },

  // Get all users (Admin only)
  getUsers: async (): Promise<ApiResponse> => {
    const response = await apiClient.get('/auth/users');
    return response.data;
  },

  // Update user role/status (Admin only)
  updateUser: async (uid: string, updates: {
    role?: 'admin' | 'staff';
    isActive?: boolean;
  }): Promise<ApiResponse> => {
    const response = await apiClient.patch(`/auth/users/${uid}`, updates);
    return response.data;
  },
};

// Issues API
export const issuesApi = {
  // Get all issues with filtering and pagination
  getIssues: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    severity?: string;
    category?: string;
    assignedTo?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<ApiResponse> => {
    const response = await apiClient.get('/issues', { params });
    return response.data;
  },

  // Get issue statistics
  getIssueStats: async (): Promise<ApiResponse> => {
    const response = await apiClient.get('/issues/stats');
    return response.data;
  },

  // Get issue by ID
  getIssue: async (id: string): Promise<ApiResponse> => {
    const response = await apiClient.get(`/issues/${id}`);
    return response.data;
  },

  // Create new issue
  createIssue: async (issueData: {
    location: { lat: number; lng: number; address?: string };
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    category: 'infrastructure' | 'utilities' | 'safety' | 'environment' | 'other';
    images?: string[];
  }): Promise<ApiResponse> => {
    const response = await apiClient.post('/issues', issueData);
    return response.data;
  },

  // Update issue
  updateIssue: async (id: string, updates: {
    status?: 'pending' | 'in_progress' | 'resolved' | 'rejected';
    severity?: 'low' | 'medium' | 'high' | 'critical';
    description?: string;
    category?: 'infrastructure' | 'utilities' | 'safety' | 'environment' | 'other';
    assignedTo?: string;
    priority?: number;
  }): Promise<ApiResponse> => {
    const response = await apiClient.patch(`/issues/${id}`, updates);
    return response.data;
  },

  // Upload images to issue
  uploadImages: async (id: string, images: FileList): Promise<ApiResponse> => {
    const formData = new FormData();
    Array.from(images).forEach(image => {
      formData.append('images', image);
    });

    const response = await apiClient.post(`/issues/${id}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Remove image from issue
  removeImage: async (id: string, imageIndex: number): Promise<ApiResponse> => {
    const response = await apiClient.delete(`/issues/${id}/images/${imageIndex}`);
    return response.data;
  },

  // Add comment to issue
  addComment: async (id: string, text: string): Promise<ApiResponse> => {
    const response = await apiClient.post(`/issues/${id}/comments`, { text });
    return response.data;
  },

  // Assign issue to staff
  assignIssue: async (id: string, staffId: string): Promise<ApiResponse> => {
    const response = await apiClient.patch(`/issues/${id}/assign`, { staffId });
    return response.data;
  },

  // Toggle emergency status
  toggleEmergency: async (id: string, isEmergency: boolean): Promise<ApiResponse> => {
    const response = await apiClient.patch(`/issues/${id}/emergency`, { isEmergency });
    return response.data;
  },

  // Delete issue
  deleteIssue: async (id: string): Promise<ApiResponse> => {
    const response = await apiClient.delete(`/issues/${id}`);
    return response.data;
  },
};

// Staff API
export const staffApi = {
  // Get all staff with filtering and pagination
  getStaff: async (params?: {
    page?: number;
    limit?: number;
    department?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<ApiResponse> => {
    const response = await apiClient.get('/staff', { params });
    return response.data;
  },

  // Get available staff for assignment
  getAvailableStaff: async (params?: {
    department?: string;
    maxDistance?: number;
    lat?: number;
    lng?: number;
  }): Promise<ApiResponse> => {
    const response = await apiClient.get('/staff/available', { params });
    return response.data;
  },

  // Get staff statistics
  getStaffStats: async (): Promise<ApiResponse> => {
    const response = await apiClient.get('/staff/stats');
    return response.data;
  },

  // Get current staff profile (for staff users)
  getMyProfile: async (): Promise<ApiResponse> => {
    const response = await apiClient.get('/staff/my-profile');
    return response.data;
  },

  // Get staff member by ID
  getStaffMember: async (id: string): Promise<ApiResponse> => {
    const response = await apiClient.get(`/staff/${id}`);
    return response.data;
  },

  // Create staff profile
  createStaff: async (staffData: {
    userId: string;
    name: string;
    email: string;
    phone?: string;
    department: 'infrastructure' | 'utilities' | 'safety' | 'environment' | 'general';
    location?: { lat: number; lng: number; area?: string };
    maxWorkload?: number;
  }): Promise<ApiResponse> => {
    const response = await apiClient.post('/staff', staffData);
    return response.data;
  },

  // Update staff profile (Admin)
  updateStaff: async (id: string, updates: {
    name?: string;
    phone?: string;
    department?: 'infrastructure' | 'utilities' | 'safety' | 'environment' | 'general';
    status?: 'available' | 'busy' | 'offline';
    location?: { lat: number; lng: number; area?: string };
    workload?: { maximum: number };
    isActive?: boolean;
  }): Promise<ApiResponse> => {
    const response = await apiClient.patch(`/staff/${id}`, updates);
    return response.data;
  },

  // Update own profile (Staff)
  updateMyProfile: async (updates: {
    phone?: string;
    location?: { lat: number; lng: number; area?: string };
    status?: 'available' | 'busy' | 'offline';
  }): Promise<ApiResponse> => {
    const response = await apiClient.patch('/staff/my-profile', updates);
    return response.data;
  },

  // Get staff workload
  getWorkload: async (id: string): Promise<ApiResponse> => {
    const response = await apiClient.get(`/staff/${id}/workload`);
    return response.data;
  },

  // Delete staff profile
  deleteStaff: async (id: string): Promise<ApiResponse> => {
    const response = await apiClient.delete(`/staff/${id}`);
    return response.data;
  },
};

// Emergency API (placeholder for future implementation)
export const emergencyApi = {
  // Get all emergencies
  getEmergencies: async (): Promise<ApiResponse> => {
    const response = await apiClient.get('/emergency');
    return response.data;
  },
};

// Export the main API client for custom requests
export default apiClient;