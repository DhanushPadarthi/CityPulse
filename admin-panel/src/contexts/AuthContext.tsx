import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authApi, ApiResponse } from '../lib/api';
import { toast } from 'sonner';

// User interface
export interface User {
  uid: string;
  email: string;
  name: string;
  role: 'admin' | 'staff';
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  profileImage?: string;
}

// Auth context interface
interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (userData: {
    email: string;
    password: string;
    name: string;
    role: 'admin' | 'staff';
  }) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (updates: { name?: string }) => Promise<boolean>;
  refreshUser: () => Promise<void>;
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth provider component
interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user && !!token;

  // Initialize authentication state
  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      const storedToken = localStorage.getItem('authToken');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));

        // Skip token verification to prevent rate limiting on every page load
        // Token will be verified when making actual API calls
        console.log('Auth initialized from stored credentials');
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
      clearAuthState();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response: ApiResponse = await authApi.login({ email, password });

      if (response.status === 'success' && response.data) {
        const { user: userData, token: authToken } = response.data;

        // Store auth data
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('user', JSON.stringify(userData));

        setToken(authToken);
        setUser(userData);

        toast.success('Login successful!');
        return true;
      } else {
        toast.error(response.message || 'Login failed');
        return false;
      }
    } catch (error: any) {
      console.error('Login error:', error);
      let errorMessage = 'Login failed. Please try again.';
      
      if (error.response?.status === 429) {
        errorMessage = 'Too many login attempts. Please wait a few minutes and try again.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Invalid email or password.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      toast.error(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: {
    email: string;
    password: string;
    name: string;
    role: 'admin' | 'staff';
  }): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response: ApiResponse = await authApi.register(userData);

      if (response.status === 'success' && response.data) {
        const { user: newUser, token: authToken } = response.data;

        // Store auth data
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('user', JSON.stringify(newUser));

        setToken(authToken);
        setUser(newUser);

        toast.success('Registration successful!');
        return true;
      } else {
        toast.error(response.message || 'Registration failed');
        return false;
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      const errorMessage = error.response?.data?.message || 'Registration failed. Please try again.';
      toast.error(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      setIsLoading(true);
      // Call logout endpoint
      try {
        await authApi.logout();
      } catch (error) {
        // Even if the logout endpoint fails, we still clear local state
        console.error('Logout endpoint error:', error);
      }
    } finally {
      clearAuthState();
      setIsLoading(false);
      toast.success('Logged out successfully');
      
      // Force navigation to login page
      window.location.href = '/login';
    }
  };

  const updateProfile = async (updates: { name?: string }): Promise<boolean> => {
    try {
      const response: ApiResponse = await authApi.updateProfile(updates);

      if (response.status === 'success') {
        // Update user state
        if (user) {
          const updatedUser = { ...user, ...updates };
          setUser(updatedUser);
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }

        toast.success('Profile updated successfully');
        return true;
      } else {
        toast.error(response.message || 'Profile update failed');
        return false;
      }
    } catch (error: any) {
      console.error('Profile update error:', error);
      const errorMessage = error.response?.data?.message || 'Profile update failed';
      toast.error(errorMessage);
      return false;
    }
  };

  const refreshUser = async (): Promise<void> => {
    try {
      const response: ApiResponse = await authApi.getProfile();

      if (response.status === 'success' && response.data?.user) {
        const userData = response.data.user;
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
      }
    } catch (error) {
      console.error('Failed to refresh user data:', error);
    }
  };

  const clearAuthState = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const contextValue: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    updateProfile,
    refreshUser,
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};

// Custom hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;