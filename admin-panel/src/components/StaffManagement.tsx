import React, { useState, useEffect, useCallback } from 'react';
import { withRoleProtection } from '@/hooks/usePermissions';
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
  Users, 
  Clock,
  CheckCircle,
  XCircle,
  Upload,
  X,
  Save,
  Mail,
  Phone,
  Briefcase,
  Activity,
  AlertCircle,
  Award,
  BarChart3,
  TrendingUp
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
import { Progress } from '@/components/ui/progress';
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
interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  department: string;
  position: string;
  status: 'active' | 'inactive' | 'busy' | 'available' | 'on_leave';
  workload: {
    current: number;
    maximum: number;
  };
  location: {
    area?: string;
    coordinates?: { lat: number; lng: number };
  };
  skills: string[];
  experience: number; // years
  rating: number; // 1-5 scale
  assignedIssues: string[];
  completedIssues: number;
  joinDate: string;
  lastActive: string;
  contact: {
    emergency?: string;
    address?: string;
  };
  performance: {
    tasksCompleted: number;
    averageResolutionTime: number; // in hours
    customerRating: number;
    efficiency: number; // percentage
  };
}

interface Issue {
  id: string;
  description: string;
  severity: string;
  status: string;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
}

// Filter and sort options
const DEPARTMENT_OPTIONS = [
  { value: 'all', label: 'All Departments' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'environment', label: 'Environment' },
  { value: 'safety', label: 'Safety' },
  { value: 'transportation', label: 'Transportation' },
  { value: 'maintenance', label: 'Maintenance' }
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'busy', label: 'Busy' },
  { value: 'available', label: 'Available' },
  { value: 'on_leave', label: 'On Leave' },
  { value: 'inactive', label: 'Inactive' }
];

const SORT_OPTIONS = [
  { value: 'name_asc', label: 'Name A-Z' },
  { value: 'name_desc', label: 'Name Z-A' },
  { value: 'department_asc', label: 'Department A-Z' },
  { value: 'workload_desc', label: 'Highest Workload' },
  { value: 'rating_desc', label: 'Highest Rating' },
  { value: 'joinDate_desc', label: 'Newest First' },
  { value: 'experience_desc', label: 'Most Experienced' }
];

const SKILL_OPTIONS = [
  'Electrical', 'Plumbing', 'Construction', 'IT Support', 'Customer Service',
  'Emergency Response', 'Project Management', 'Quality Assurance', 'Safety Inspector',
  'Environmental Analysis', 'Traffic Management', 'Public Relations'
];

const StaffManagement = () => {
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [filteredStaff, setFilteredStaff] = useState<StaffMember[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [sortBy, setSortBy] = useState('name_asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(8);

  // Dialog states
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: 'infrastructure',
    position: '',
    status: 'active' as StaffMember['status'],
    workload: { current: 0, maximum: 5 },
    location: { area: '' },
    skills: [] as string[],
    experience: 0,
    contact: { emergency: '', address: '' }
  });

  // Statistics
  const [stats, setStats] = useState({
    totalStaff: 0,
    activeStaff: 0,
    busyStaff: 0,
    availableStaff: 0,
    averageWorkload: 0,
    topPerformers: [] as StaffMember[]
  });

  // Utility functions
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 border-green-200';
      case 'busy': return 'bg-red-100 text-red-800 border-red-200';
      case 'available': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'on_leave': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'inactive': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="w-4 h-4" />;
      case 'busy': return <AlertCircle className="w-4 h-4" />;
      case 'available': return <Clock className="w-4 h-4" />;
      case 'on_leave': return <Calendar className="w-4 h-4" />;
      case 'inactive': return <XCircle className="w-4 h-4" />;
      default: return <User className="w-4 h-4" />;
    }
  };

  const getWorkloadColor = (current: number, maximum: number) => {
    const percentage = (current / maximum) * 100;
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 70) return 'bg-yellow-500';
    if (percentage >= 40) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <span key={i} className={i < rating ? 'text-yellow-400' : 'text-gray-300'}>
        ★
      </span>
    ));
  };

  // Setup real-time listeners
  useEffect(() => {
    const unsubscribers: (() => void)[] = [];

    // Staff listener - remove orderBy to avoid index requirements
    const staffQuery = collection(db, 'Staff');
    const unsubscribeStaff = onSnapshot(
      staffQuery, 
      (snapshot) => {
        try {
          const staffData: StaffMember[] = [];
          snapshot.forEach((doc) => {
        const data = doc.data();
        staffData.push({
          id: doc.id,
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
          department: data.department || 'infrastructure',
          position: data.position || 'Staff Member',
          status: data.status || 'active',
          workload: {
            current: data.workload?.current || 0,
            maximum: data.workload?.maximum || 5
          },
          location: {
            area: data.location?.area || data.area || '',
            coordinates: data.location?.coordinates
          },
          skills: data.skills || [],
          experience: data.experience || 0,
          rating: data.rating || 4.0,
          assignedIssues: data.assignedIssues || [],
          completedIssues: data.completedIssues || 0,
          joinDate: data.joinDate?.toDate?.()?.toISOString() || data.joinDate || new Date().toISOString(),
          lastActive: data.lastActive?.toDate?.()?.toISOString() || data.lastActive || new Date().toISOString(),
          contact: {
            emergency: data.contact?.emergency || '',
            address: data.contact?.address || ''
          },
          performance: {
            tasksCompleted: data.performance?.tasksCompleted || 0,
            averageResolutionTime: data.performance?.averageResolutionTime || 24,
            customerRating: data.performance?.customerRating || 4.0,
            efficiency: data.performance?.efficiency || 85
          }
        });
      });
      
      // Sort staff data client-side by name
      staffData.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      
      // Debug log to check if new staff are being received
      console.log('StaffManagement: Received staff data:', staffData.length, 'members');
      
      setStaffMembers(staffData);
      
      // Calculate statistics
      const totalStaff = staffData.length;
      const activeStaff = staffData.filter(s => s.status === 'active' || s.status === 'busy' || s.status === 'available').length;
      const busyStaff = staffData.filter(s => s.status === 'busy').length;
      const availableStaff = staffData.filter(s => s.status === 'available').length;
      const averageWorkload = totalStaff > 0 ? 
        staffData.reduce((acc, s) => acc + (s.workload.current / s.workload.maximum), 0) / totalStaff * 100 : 0;
      const topPerformers = staffData
        .filter(s => s.status === 'active' || s.status === 'busy' || s.status === 'available')
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 3);

      setStats({
        totalStaff,
        activeStaff,
        busyStaff,
        availableStaff,
        averageWorkload,
        topPerformers
      });

          setLoading(false);
        } catch (error) {
          console.error('Error processing staff data:', error);
          setLoading(false);
        }
      },
      (error) => {
        console.error('Staff listener error:', error);
        setLoading(false);
      }
    );

    // Issues listener for workload calculation
    const issuesQuery = query(collection(db, 'Issues'));
    const unsubscribeIssues = onSnapshot(issuesQuery, (snapshot) => {
      const issuesData: Issue[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        issuesData.push({
          id: doc.id,
          description: data.description || '',
          severity: data.severity || 'medium',
          status: data.status || 'pending',
          assignedTo: data.assignedTo,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt || new Date().toISOString()
        });
      });
      setIssues(issuesData);
    });

    unsubscribers.push(unsubscribeStaff, unsubscribeIssues);

    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, []);

  // Filter and sort staff
  useEffect(() => {
    let filtered = [...staffMembers];

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(staff =>
        staff.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.skills.some(skill => skill.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Apply department filter
    if (selectedDepartment !== 'all') {
      filtered = filtered.filter(staff => staff.department === selectedDepartment);
    }

    // Apply status filter
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(staff => staff.status === selectedStatus);
    }

    // Apply sorting
    const [sortField, sortDirection] = sortBy.split('_');
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (sortField) {
        case 'name':
        case 'department':
        case 'position':
          aValue = a[sortField as keyof StaffMember];
          bValue = b[sortField as keyof StaffMember];
          break;
        case 'workload':
          aValue = a.workload.current / a.workload.maximum;
          bValue = b.workload.current / b.workload.maximum;
          break;
        case 'rating':
        case 'experience':
          aValue = a[sortField as keyof StaffMember];
          bValue = b[sortField as keyof StaffMember];
          break;
        case 'joinDate':
          aValue = new Date(a.joinDate).getTime();
          bValue = new Date(b.joinDate).getTime();
          break;
        default:
          aValue = a.name;
          bValue = b.name;
      }

      if (sortDirection === 'desc') {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      } else {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      }
    });

    setFilteredStaff(filtered);
    setCurrentPage(1); // Reset to first page when filters change
  }, [staffMembers, searchTerm, selectedDepartment, selectedStatus, sortBy]);

  // Pagination
  const totalPages = Math.ceil(filteredStaff.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedStaff = filteredStaff.slice(startIndex, startIndex + itemsPerPage);

  // Handle form submission
  const handleCreateStaff = async () => {
    try {
      console.log('Creating new staff member with data:', formData);
      const docRef = await addDoc(collection(db, 'Staff'), {
        ...formData,
        rating: 4.0, // Default rating for new staff
        assignedIssues: [],
        completedIssues: 0,
        joinDate: serverTimestamp(),
        lastActive: serverTimestamp(),
        performance: {
          tasksCompleted: 0,
          averageResolutionTime: 24,
          customerRating: 4.0,
          efficiency: 85
        }
      });
      console.log('Staff member created successfully with ID:', docRef.id);
      setIsCreateDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error creating staff member:', error);
    }
  };

  const handleUpdateStaff = async () => {
    if (!selectedStaff) return;

    try {
      await updateDoc(doc(db, 'Staff', selectedStaff.id), {
        ...formData,
        lastActive: serverTimestamp()
      });
      setIsEditDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error updating staff member:', error);
    }
  };

  const handleDeleteStaff = async (staffId: string) => {
    if (confirm('Are you sure you want to delete this staff member?')) {
      try {
        await deleteDoc(doc(db, 'Staff', staffId));
      } catch (error) {
        console.error('Error deleting staff member:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      department: 'infrastructure',
      position: '',
      status: 'active',
      workload: { current: 0, maximum: 5 },
      location: { area: '' },
      skills: [],
      experience: 0,
      contact: { emergency: '', address: '' }
    });
  };

  const openEditDialog = (staff: StaffMember) => {
    setSelectedStaff(staff);
    setFormData({
      name: staff.name,
      email: staff.email,
      phone: staff.phone || '',
      department: staff.department,
      position: staff.position,
      status: staff.status,
      workload: staff.workload,
      location: { area: staff.location.area || '' },
      skills: staff.skills,
      experience: staff.experience,
      contact: { 
        emergency: staff.contact.emergency || '', 
        address: staff.contact.address || '' 
      }
    });
    setIsEditDialogOpen(true);
  };

  const openViewDialog = (staff: StaffMember) => {
    setSelectedStaff(staff);
    setIsViewDialogOpen(true);
  };

  const toggleSkill = (skill: string) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter(s => s !== skill)
        : [...prev.skills, skill]
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff Management</h1>
          <p className="text-muted-foreground">
            Manage staff members, workloads, and performance ({filteredStaff.length} staff members)
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Staff Member
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Staff</p>
                <p className="text-2xl font-bold">{stats.totalStaff}</p>
              </div>
              <Users className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Staff</p>
                <p className="text-2xl font-bold text-green-600">{stats.activeStaff}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Available</p>
                <p className="text-2xl font-bold text-blue-600">{stats.availableStaff}</p>
              </div>
              <Clock className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg. Workload</p>
                <p className="text-2xl font-bold">{stats.averageWorkload.toFixed(1)}%</p>
              </div>
              <BarChart3 className="w-8 h-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Performers */}
      {stats.topPerformers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="w-5 h-5 text-yellow-500" />
              Top Performers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {stats.topPerformers.map((staff, index) => (
                <div key={staff.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                  <div className="flex-shrink-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : 'bg-orange-400'}`}>
                      {index + 1}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{staff.name}</p>
                    <p className="text-sm text-muted-foreground">{staff.department}</p>
                    <div className="flex items-center mt-1">
                      {getRatingStars(Math.round(staff.rating))}
                      <span className="ml-1 text-sm">{staff.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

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
            <div className="lg:col-span-2">
              <Label htmlFor="search">Search Staff</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="search"
                  placeholder="Search by name, email, department, skills..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label>Department</Label>
              <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENT_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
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
              <Label>Sort By</Label>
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

      {/* Results Summary */}
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">
          Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredStaff.length)} of {filteredStaff.length} staff members
        </p>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="w-4 h-4" />
          Export
        </Button>
      </div>

      {/* Staff Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-full flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          paginatedStaff.map((staff) => {
            const assignedIssuesCount = issues.filter(issue => issue.assignedTo === staff.id && issue.status !== 'resolved').length;
            const workloadPercentage = (staff.workload.current / staff.workload.maximum) * 100;
            
            return (
              <Card key={staff.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium text-lg">
                        {staff.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">{staff.name}</h3>
                        <p className="text-sm text-muted-foreground">{staff.position}</p>
                        <Badge className={getStatusColor(staff.status)}>
                          <span className="flex items-center gap-1">
                            {getStatusIcon(staff.status)}
                            {staff.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openViewDialog(staff)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openEditDialog(staff)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDeleteStaff(staff.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Department:</span>
                      <span className="capitalize font-medium">{staff.department}</span>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Experience:</span>
                      <span className="font-medium">{staff.experience} years</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Rating:</span>
                      <div className="flex items-center">
                        {getRatingStars(Math.round(staff.rating))}
                        <span className="ml-1 font-medium">{staff.rating.toFixed(1)}</span>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Workload:</span>
                        <span className="font-medium">{staff.workload.current}/{staff.workload.maximum}</span>
                      </div>
                      <Progress 
                        value={workloadPercentage} 
                        className="h-2"
                      />
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Active Issues:</span>
                      <Badge variant="outline">{assignedIssuesCount}</Badge>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Location:</span>
                      <span className="font-medium">{staff.location.area || 'Not set'}</span>
                    </div>

                    {staff.skills.length > 0 && (
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Skills:</p>
                        <div className="flex flex-wrap gap-1">
                          {staff.skills.slice(0, 3).map(skill => (
                            <Badge key={skill} variant="secondary" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                          {staff.skills.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{staff.skills.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                      <span>Joined {format(new Date(staff.joinDate), 'MMM yyyy')}</span>
                      <span>Active {formatDistanceToNow(new Date(staff.lastActive), { addSuffix: true })}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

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

      {/* Create/Edit Staff Dialog */}
      <Dialog open={isCreateDialogOpen || isEditDialogOpen} onOpenChange={(open) => {
        if (!open) {
          setIsCreateDialogOpen(false);
          setIsEditDialogOpen(false);
          resetForm();
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isCreateDialogOpen ? 'Add New Staff Member' : 'Edit Staff Member'}
            </DialogTitle>
            <DialogDescription>
              {isCreateDialogOpen 
                ? 'Fill in the details to add a new staff member.'
                : 'Update the staff member details below.'
              }
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  placeholder="Enter full name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="department">Department</Label>
                  <Select 
                    value={formData.department} 
                    onValueChange={(value) => setFormData({ ...formData, department: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="infrastructure">Infrastructure</SelectItem>
                      <SelectItem value="utilities">Utilities</SelectItem>
                      <SelectItem value="environment">Environment</SelectItem>
                      <SelectItem value="safety">Safety</SelectItem>
                      <SelectItem value="transportation">Transportation</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select 
                    value={formData.status} 
                    onValueChange={(value) => setFormData({ ...formData, status: value as StaffMember['status'] })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="available">Available</SelectItem>
                      <SelectItem value="busy">Busy</SelectItem>
                      <SelectItem value="on_leave">On Leave</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="position">Position/Title</Label>
                <Input
                  id="position"
                  placeholder="e.g., Senior Technician"
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="location">Work Area/Location</Label>
                <Input
                  id="location"
                  placeholder="Enter work area or location"
                  value={formData.location.area}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    location: { ...formData.location, area: e.target.value }
                  })}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="experience">Experience (Years)</Label>
                  <Input
                    id="experience"
                    type="number"
                    min="0"
                    max="50"
                    value={formData.experience}
                    onChange={(e) => setFormData({ ...formData, experience: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <Label htmlFor="maxWorkload">Max Workload</Label>
                  <Input
                    id="maxWorkload"
                    type="number"
                    min="1"
                    max="20"
                    value={formData.workload.maximum}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      workload: { ...formData.workload, maximum: parseInt(e.target.value) || 5 }
                    })}
                  />
                </div>
              </div>
              
              <div>
                <Label>Skills</Label>
                <div className="grid grid-cols-3 gap-2 mt-2 max-h-32 overflow-y-auto border rounded p-2">
                  {SKILL_OPTIONS.map(skill => (
                    <label key={skill} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.skills.includes(skill)}
                        onChange={() => toggleSkill(skill)}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">{skill}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="emergency">Emergency Contact</Label>
                <Input
                  id="emergency"
                  placeholder="Emergency contact number"
                  value={formData.contact.emergency}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    contact: { ...formData.contact, emergency: e.target.value }
                  })}
                />
              </div>

              <div>
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  placeholder="Enter residential address"
                  value={formData.contact.address}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    contact: { ...formData.contact, address: e.target.value }
                  })}
                  rows={3}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsCreateDialogOpen(false);
              setIsEditDialogOpen(false);
              resetForm();
            }}>
              Cancel
            </Button>
            <Button onClick={isCreateDialogOpen ? handleCreateStaff : handleUpdateStaff}>
              <Save className="w-4 h-4 mr-2" />
              {isCreateDialogOpen ? 'Add Staff Member' : 'Update Staff Member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Staff Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedStaff && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium text-lg">
                      {selectedStaff.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                    </div>
                    {selectedStaff.name}
                  </span>
                  <Badge className={getStatusColor(selectedStaff.status)}>
                    <span className="flex items-center gap-1">
                      {getStatusIcon(selectedStaff.status)}
                      {selectedStaff.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  {selectedStaff.position} • {selectedStaff.department}
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label>Contact Information</Label>
                    <div className="space-y-2 mt-2 p-3 bg-muted rounded-md">
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        <span>{selectedStaff.email}</span>
                      </div>
                      {selectedStaff.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4" />
                          <span>{selectedStaff.phone}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        <span>{selectedStaff.location.area || 'Location not set'}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label>Professional Details</Label>
                    <div className="space-y-2 mt-2 p-3 bg-muted rounded-md">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Experience:</span>
                        <span>{selectedStaff.experience} years</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Rating:</span>
                        <div className="flex items-center">
                          {getRatingStars(Math.round(selectedStaff.rating))}
                          <span className="ml-1">{selectedStaff.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Completed Issues:</span>
                        <span>{selectedStaff.completedIssues}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Join Date:</span>
                        <span>{format(new Date(selectedStaff.joinDate), 'MMM dd, yyyy')}</span>
                      </div>
                    </div>
                  </div>

                  {selectedStaff.skills.length > 0 && (
                    <div>
                      <Label>Skills</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {selectedStaff.skills.map(skill => (
                          <Badge key={skill} variant="secondary">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <Label>Workload</Label>
                    <div className="mt-2 p-3 bg-muted rounded-md">
                      <div className="flex justify-between mb-2">
                        <span className="text-muted-foreground">Current Load:</span>
                        <span>{selectedStaff.workload.current}/{selectedStaff.workload.maximum}</span>
                      </div>
                      <Progress 
                        value={(selectedStaff.workload.current / selectedStaff.workload.maximum) * 100} 
                        className="h-3"
                      />
                      <p className="text-sm text-muted-foreground mt-2">
                        {issues.filter(issue => issue.assignedTo === selectedStaff.id && issue.status !== 'resolved').length} active issues assigned
                      </p>
                    </div>
                  </div>

                  <div>
                    <Label>Performance Metrics</Label>
                    <div className="space-y-3 mt-2 p-3 bg-muted rounded-md">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tasks Completed:</span>
                        <span>{selectedStaff.performance.tasksCompleted}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Avg. Resolution:</span>
                        <span>{selectedStaff.performance.averageResolutionTime}h</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Customer Rating:</span>
                        <div className="flex items-center">
                          {getRatingStars(Math.round(selectedStaff.performance.customerRating))}
                          <span className="ml-1">{selectedStaff.performance.customerRating.toFixed(1)}</span>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Efficiency:</span>
                        <span>{selectedStaff.performance.efficiency}%</span>
                      </div>
                    </div>
                  </div>

                  {(selectedStaff.contact.emergency || selectedStaff.contact.address) && (
                    <div>
                      <Label>Emergency Contact & Address</Label>
                      <div className="space-y-2 mt-2 p-3 bg-muted rounded-md">
                        {selectedStaff.contact.emergency && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Emergency Contact:</span>
                            <span>{selectedStaff.contact.emergency}</span>
                          </div>
                        )}
                        {selectedStaff.contact.address && (
                          <div>
                            <span className="text-muted-foreground">Address:</span>
                            <p className="mt-1">{selectedStaff.contact.address}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
                  Close
                </Button>
                <Button onClick={() => {
                  setIsViewDialogOpen(false);
                  openEditDialog(selectedStaff);
                }}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Staff Member
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Protect the component - only admins can access full staff management
export default withRoleProtection(StaffManagement, 'VIEW_ALL_STAFF');