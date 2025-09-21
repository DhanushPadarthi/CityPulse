import React, { useState, useEffect, useCallback } from 'react';
import { usePermissions, RoleGuard } from '@/hooks/usePermissions';
import { 
  Plus, 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Edit, 
  Trash2, 
  MapPin, 
  Calendar, 
  User, 
  AlertTriangle, 
  Clock,
  CheckCircle,
  XCircle,
  Upload,
  X,
  Save,
  Users
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { db } from '@/lib/firebase';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  where, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp 
} from 'firebase/firestore';
import { formatDistanceToNow, format } from 'date-fns';

// Types
interface Issue {
  id: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'resolved' | 'rejected';
  category: string;
  location: {
    address?: string;
    coordinates?: { lat: number; lng: number };
  };
  reportedBy: string;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  images?: string[];
  estimatedResolution?: string;
  actualResolution?: string;
  priority: number;
}

interface Staff {
  id: string;
  name: string;
  department: string;
  status: string;
}

// Filter and sort options
const SEVERITY_OPTIONS = [
  { value: 'all', label: 'All Severities' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' }
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' }
];

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'environment', label: 'Environment' },
  { value: 'safety', label: 'Safety' },
  { value: 'transportation', label: 'Transportation' },
  { value: 'other', label: 'Other' }
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'severity', label: 'By Severity' },
  { value: 'status', label: 'By Status' }
];

const IssueManagementFull: React.FC = () => {
  // Hooks and permissions
  const { isAdmin, hasPermission } = usePermissions();
  
  // State management
  const [issues, setIssues] = useState<Issue[]>([]);
  const [staffMembers, setStaffMembers] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  
  // Dialog states
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  
  const itemsPerPage = 10;

  // Form states
  const [formData, setFormData] = useState({
    description: '',
    severity: 'medium' as Issue['severity'],
    category: 'infrastructure',
    location: { address: '' as string },
    assignedTo: '',
    estimatedResolution: '',
    priority: 1
  });

  // Utility functions
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'in_progress': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'resolved': return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'in_progress': return <AlertTriangle className="w-4 h-4" />;
      case 'resolved': return <CheckCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  // Setup real-time listeners
  useEffect(() => {
    const unsubscribers: (() => void)[] = [];
    
    // Initialize loading state
    setLoading(true);

    // Add error handling for Firebase queries
    const handleError = (error: any) => {
      console.error('Firebase query error:', error);
      setLoading(false);
      // Set empty array to prevent app crash
      setIssues([]);
    };

    // Issues listener - simplified queries to avoid index requirements
    let issuesQuery;
    if (isAdmin()) {
      // Admin can see all issues
      issuesQuery = query(collection(db, 'Issues'), orderBy('createdAt', 'desc'));
    } else {
      // Staff: Get all issues and filter client-side to avoid composite index
      // This is acceptable for smaller datasets and avoids Firebase index requirements
      issuesQuery = query(collection(db, 'Issues'));
    }
    
    const unsubscribeIssues = onSnapshot(
      issuesQuery, 
      (snapshot) => {
        try {
          const allIssues: Issue[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data();
            allIssues.push({
              id: doc.id,
              ...data,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString()
            } as Issue);
          });
          
          // Filter issues based on role (client-side filtering for staff)
          let filteredIssues = allIssues;
          if (!isAdmin()) {
            const userData = JSON.parse(localStorage.getItem('user') || '{}');
            const userEmail = userData.email || '';
            const userId = userData.uid || '';
            
            filteredIssues = allIssues.filter(issue => 
              issue.assignedTo === userEmail || 
              issue.assignedTo === userId ||
              issue.reportedBy === userEmail
            );
          }
          
          // Sort by creation date (client-side for staff)
          filteredIssues.sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          
          // Batch state updates to prevent flickering
          setIssues(prev => {
            // Only update if data actually changed
            if (JSON.stringify(prev) !== JSON.stringify(filteredIssues)) {
              return filteredIssues;
            }
            return prev;
          });
          setLoading(false);
        } catch (error) {
          handleError(error);
        }
      },
      handleError
    );
    unsubscribers.push(unsubscribeIssues);

    // Staff listener for assignment dropdown (Admin only)
    if (isAdmin()) {
      const staffQuery = collection(db, 'Staff'); // Simple query without orderBy to avoid index issues
      const unsubscribeStaff = onSnapshot(
        staffQuery, 
        (snapshot) => {
          try {
            const staffData: Staff[] = [];
            snapshot.forEach((doc) => {
              const data = doc.data();
              staffData.push({
                id: doc.id,
                ...data
              } as Staff);
            });
            
            // Sort client-side instead of server-side
            staffData.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            
            // Only update staff if data changed
            setStaffMembers(prev => {
              if (JSON.stringify(prev) !== JSON.stringify(staffData)) {
                return staffData;
              }
              return prev;
            });
          } catch (error) {
            console.error('Staff query error:', error);
          }
        },
        (error) => {
          console.error('Staff listener error:', error);
        }
      );
      unsubscribers.push(unsubscribeStaff);
    }

    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, []); // Remove isAdmin dependency to prevent re-initialization

  // Debounce search term to prevent excessive filtering
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Filter and sort issues with optimized memoization
  const filteredIssues = React.useMemo(() => {
    if (!issues.length) return [];
    
    let filtered = [...issues];

    // Apply text search with debounced term
    if (debouncedSearchTerm.trim()) {
      const term = debouncedSearchTerm.toLowerCase();
      filtered = filtered.filter(issue => 
        issue.description.toLowerCase().includes(term) ||
        issue.location.address?.toLowerCase().includes(term) ||
        issue.category.toLowerCase().includes(term) ||
        issue.reportedBy.toLowerCase().includes(term)
      );
    }

    // Apply filters
    if (selectedSeverity !== 'all') {
      filtered = filtered.filter(issue => issue.severity === selectedSeverity);
    }

    if (selectedStatus !== 'all') {
      filtered = filtered.filter(issue => issue.status === selectedStatus);
    }

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(issue => issue.category === selectedCategory);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'severity':
          const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
          return severityOrder[b.severity] - severityOrder[a.severity];
        case 'status':
          return a.status.localeCompare(b.status);
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    return filtered;
  }, [issues, debouncedSearchTerm, selectedSeverity, selectedStatus, selectedCategory, sortBy]);

  // Pagination with memoization
  const paginationData = React.useMemo(() => {
    const totalPages = Math.ceil(filteredIssues.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedIssues = filteredIssues.slice(startIndex, startIndex + itemsPerPage);
    
    return { totalPages, paginatedIssues };
  }, [filteredIssues, currentPage, itemsPerPage]);

  const { totalPages, paginatedIssues } = paginationData;

  // Handle form submission
  const handleCreateIssue = async () => {
    try {
      const dataToSave = {
        ...formData,
        assignedTo: formData.assignedTo === 'unassigned' ? '' : formData.assignedTo,
        status: 'pending',
        reportedBy: JSON.parse(localStorage.getItem('user') || '{}').email || 'Admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await addDoc(collection(db, 'Issues'), dataToSave);
      setIsCreateDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error creating issue:', error);
    }
  };

  const handleUpdateIssue = async () => {
    if (!selectedIssue) return;

    try {
      const dataToSave = {
        ...formData,
        assignedTo: formData.assignedTo === 'unassigned' ? '' : formData.assignedTo,
        updatedAt: serverTimestamp()
      };
      await updateDoc(doc(db, 'Issues', selectedIssue.id), dataToSave);
      setIsEditDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error updating issue:', error);
    }
  };

  const handleDeleteIssue = async (issueId: string) => {
    if (!confirm('Are you sure you want to delete this issue?')) return;

    try {
      await deleteDoc(doc(db, 'Issues', issueId));
    } catch (error) {
      console.error('Error deleting issue:', error);
    }
  };

  const handleEditIssue = useCallback((issue: Issue) => {
    setSelectedIssue(issue);
    setFormData({
      description: issue.description,
      severity: issue.severity,
      category: issue.category,
      location: { address: issue.location.address || '' },
      assignedTo: issue.assignedTo || 'unassigned',
      estimatedResolution: issue.estimatedResolution || '',
      priority: issue.priority
    });
    setIsEditDialogOpen(true);
  }, []);

  const handleViewIssue = useCallback((issue: Issue) => {
    setSelectedIssue(issue);
    setIsViewDialogOpen(true);
  }, []);

  const resetForm = useCallback(() => {
    setFormData({
      description: '',
      severity: 'medium',
      category: 'infrastructure',
      location: { address: '' },
      assignedTo: '',
      estimatedResolution: '',
      priority: 1
    });
    setSelectedIssue(null);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Header Skeleton */}
        <div className="flex justify-between items-center">
          <div>
            <div className="h-8 bg-gray-200 rounded w-64 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-48"></div>
          </div>
          <div className="h-10 bg-gray-200 rounded w-32"></div>
        </div>
        
        {/* Filters Skeleton */}
        <Card>
          <CardHeader>
            <div className="h-6 bg-gray-200 rounded w-32"></div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-20"></div>
                  <div className="h-10 bg-gray-200 rounded w-full"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Table Skeleton */}
        <Card>
          <CardContent className="p-0">
            <div className="space-y-4 p-6">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="h-16 bg-gray-200 rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Issue Management</h1>
          <p className="text-muted-foreground">
            Manage and track all reported issues ({filteredIssues.length} total)
          </p>
        </div>
        
        <div className="flex gap-2">
          <RoleGuard permission="CREATE_ISSUE">
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Issue
            </Button>
          </RoleGuard>
        </div>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <Input
                placeholder="Search issues..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            
            <div>
              <Select value={selectedSeverity} onValueChange={setSelectedSeverity}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITY_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Issues Table */}
      <Card>
        <CardHeader>
          <CardTitle>Issues ({paginatedIssues.length} of {filteredIssues.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {paginatedIssues.length === 0 ? (
            <div className="text-center py-12">
              <AlertTriangle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Issues Found</h3>
              <p className="text-muted-foreground">
                {issues.length === 0 
                  ? "No issues have been reported yet." 
                  : "No issues match your current filters."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Issue</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedIssues.map((issue) => (
                  <TableRow key={issue.id}>
                    <TableCell>
                      <div className="max-w-xs">
                        <p className="font-medium truncate">{issue.description}</p>
                        <p className="text-sm text-muted-foreground">
                          Priority: {issue.priority}/5
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getSeverityColor(issue.severity)}>
                        {issue.severity.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(issue.status)}
                        <Badge className={getStatusColor(issue.status)}>
                          {issue.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {issue.category.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm truncate max-w-xs">
                          {issue.location.address || 'No location'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        <span className="text-sm">
                          {issue.assignedTo || 'Unassigned'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span className="text-sm">
                          {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewIssue(issue)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <RoleGuard permission="EDIT_ALL_ISSUES">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditIssue(issue)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        </RoleGuard>
                        <RoleGuard permission="DELETE_ISSUES">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteIssue(issue.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </RoleGuard>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <Button
              key={page}
              variant={currentPage === page ? "default" : "outline"}
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </Button>
          ))}
          <Button
            variant="outline"
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </Button>
        </div>
      )}

      {/* Create Issue Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Create New Issue</DialogTitle>
            <DialogDescription>
              Report a new issue to be assigned and resolved.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the issue in detail..."
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="severity">Severity</Label>
                <Select value={formData.severity} onValueChange={(value) => 
                  setFormData({ ...formData, severity: value as Issue['severity'] })
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="category">Category</Label>
                <Select value={formData.category} onValueChange={(value) => 
                  setFormData({ ...formData, category: value })
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="infrastructure">Infrastructure</SelectItem>
                    <SelectItem value="utilities">Utilities</SelectItem>
                    <SelectItem value="environment">Environment</SelectItem>
                    <SelectItem value="safety">Safety</SelectItem>
                    <SelectItem value="transportation">Transportation</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location.address}
                onChange={(e) => setFormData({ 
                  ...formData, 
                  location: { ...formData.location, address: e.target.value } 
                })}
                placeholder="Enter address or location description..."
              />
            </div>
            
            <RoleGuard permission="ASSIGN_ISSUES">
              <div>
                <Label htmlFor="assignedTo">Assign To</Label>
                <Select 
                  value={formData.assignedTo} 
                  onValueChange={(value) => setFormData({ ...formData, assignedTo: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select staff member" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {staffMembers.map(staff => (
                      <SelectItem key={staff.id} value={staff.id}>
                        {staff.name} ({staff.department})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </RoleGuard>
            
            <div>
              <Label htmlFor="priority">Priority (1-5)</Label>
              <Input
                id="priority"
                type="number"
                min="1"
                max="5"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateIssue}>Create Issue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Issue Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Issue</DialogTitle>
            <DialogDescription>
              Update issue details and assignment.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-severity">Severity</Label>
                <Select value={formData.severity} onValueChange={(value) => 
                  setFormData({ ...formData, severity: value as Issue['severity'] })
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="edit-category">Category</Label>
                <Select value={formData.category} onValueChange={(value) => 
                  setFormData({ ...formData, category: value })
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="infrastructure">Infrastructure</SelectItem>
                    <SelectItem value="utilities">Utilities</SelectItem>
                    <SelectItem value="environment">Environment</SelectItem>
                    <SelectItem value="safety">Safety</SelectItem>
                    <SelectItem value="transportation">Transportation</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <RoleGuard permission="ASSIGN_ISSUES">
              <div>
                <Label htmlFor="edit-assignedTo">Assign To</Label>
                <Select 
                  value={formData.assignedTo} 
                  onValueChange={(value) => setFormData({ ...formData, assignedTo: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select staff member" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {staffMembers.map(staff => (
                      <SelectItem key={staff.id} value={staff.id}>
                        {staff.name} ({staff.department})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </RoleGuard>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateIssue}>Update Issue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Issue Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Issue Details</DialogTitle>
          </DialogHeader>
          
          {selectedIssue && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <Badge className={getSeverityColor(selectedIssue.severity)}>
                  {selectedIssue.severity.toUpperCase()}
                </Badge>
                <Badge className={getStatusColor(selectedIssue.status)}>
                  {selectedIssue.status.replace('_', ' ').toUpperCase()}
                </Badge>
                <Badge variant="outline">
                  {selectedIssue.category.toUpperCase()}
                </Badge>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-muted-foreground">{selectedIssue.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold mb-1">Location</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedIssue.location.address || 'No location provided'}
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Priority</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedIssue.priority}/5
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold mb-1">Reported By</h3>
                  <p className="text-sm text-muted-foreground">{selectedIssue.reportedBy}</p>
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Assigned To</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedIssue.assignedTo || 'Unassigned'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold mb-1">Created</h3>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(selectedIssue.createdAt), 'PPpp')}
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Last Updated</h3>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(selectedIssue.updatedAt), 'PPpp')}
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Memoize the component to prevent unnecessary re-renders
const MemoizedIssueManagementFull = React.memo(IssueManagementFull);
MemoizedIssueManagementFull.displayName = 'IssueManagementFull';

export default MemoizedIssueManagementFull;