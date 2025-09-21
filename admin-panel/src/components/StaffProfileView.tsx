import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Briefcase, 
  Calendar, 
  Award,
  Save,
  Edit,
  Clock,
  CheckCircle,
  BarChart3,
  Activity
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  updateDoc, 
  doc, 
  serverTimestamp 
} from 'firebase/firestore';
import { formatDistanceToNow, format } from 'date-fns';
import { toast } from 'sonner';

interface StaffProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  department: string;
  position: string;
  status: string;
  workload: {
    current: number;
    maximum: number;
  };
  location: {
    area?: string;
  };
  skills: string[];
  experience: number;
  rating: number;
  completedIssues: number;
  joinDate: string;
  lastActive: string;
  contact: {
    emergency?: string;
    address?: string;
  };
  performance: {
    tasksCompleted: number;
    averageResolutionTime: number;
    customerRating: number;
    efficiency: number;
  };
}

interface Issue {
  id: string;
  description: string;
  severity: string;
  status: string;
  assignedTo?: string;
  createdAt: string;
  category: string;
}

const StaffProfileView = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [assignedIssues, setAssignedIssues] = useState<Issue[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    phone: '',
    location: { area: '' },
    contact: { emergency: '', address: '' }
  });

  // Setup real-time listeners for staff profile
  useEffect(() => {
    if (!user?.email) return;

    const unsubscribers: (() => void)[] = [];

    // Staff profile listener
    const staffQuery = query(
      collection(db, 'Staff'), 
      where('email', '==', user.email)
    );
    
    const unsubscribeStaff = onSnapshot(staffQuery, (snapshot) => {
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        const data = doc.data();
        const staffProfile: StaffProfile = {
          id: doc.id,
          name: data.name || user.name,
          email: data.email || user.email,
          phone: data.phone || '',
          department: data.department || 'general',
          position: data.position || 'Staff Member',
          status: data.status || 'active',
          workload: {
            current: data.workload?.current || 0,
            maximum: data.workload?.maximum || 5
          },
          location: {
            area: data.location?.area || data.area || ''
          },
          skills: data.skills || [],
          experience: data.experience || 0,
          rating: data.rating || 4.0,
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
        };
        
        setProfile(staffProfile);
        setFormData({
          phone: staffProfile.phone || '',
          location: { area: staffProfile.location.area || '' },
          contact: {
            emergency: staffProfile.contact.emergency || '',
            address: staffProfile.contact.address || ''
          }
        });
      } else {
        // No staff record found, create a default profile
        const defaultProfile: StaffProfile = {
          id: 'temp-id',
          name: user.name || 'Staff Member',
          email: user.email || '',
          phone: '',
          department: 'general',
          position: 'Staff Member',
          status: 'active',
          workload: {
            current: 0,
            maximum: 5
          },
          location: {
            area: ''
          },
          skills: [],
          experience: 0,
          rating: 4.0,
          completedIssues: 0,
          joinDate: new Date().toISOString(),
          lastActive: new Date().toISOString(),
          contact: {
            emergency: '',
            address: ''
          },
          performance: {
            tasksCompleted: 0,
            averageResolutionTime: 24,
            customerRating: 4.0,
            efficiency: 85
          }
        };
        
        setProfile(defaultProfile);
        setFormData({
          phone: '',
          location: { area: '' },
          contact: {
            emergency: '',
            address: ''
          }
        });
      }
      setLoading(false);
    });

    // Assigned issues listener - simplified query to avoid index requirements
    const issuesQuery = query(
      collection(db, 'Issues'),
      where('assignedTo', '==', user.email)
    );
    
    const unsubscribeIssues = onSnapshot(issuesQuery, (snapshot) => {
      const issues: Issue[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        issues.push({
          id: doc.id,
          description: data.description || '',
          severity: data.severity || 'medium',
          status: data.status || 'pending',
          assignedTo: data.assignedTo,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
          category: data.category || 'general'
        });
      });
      
      // Sort client-side to avoid index requirements
      issues.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setAssignedIssues(issues);
    });

    unsubscribers.push(unsubscribeStaff, unsubscribeIssues);

    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [user?.email]);

  const handleUpdateProfile = async () => {
    if (!profile) return;

    try {
      await updateDoc(doc(db, 'Staff', profile.id), {
        phone: formData.phone,
        location: formData.location,
        contact: formData.contact,
        lastActive: serverTimestamp()
      });

      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    }
  };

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

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <span key={i} className={i < rating ? 'text-yellow-400' : 'text-gray-300'}>
        ★
      </span>
    ));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <User className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-2xl font-semibold mb-2">Profile Not Found</h2>
          <p className="text-muted-foreground">
            Your staff profile hasn't been created yet. Please contact an administrator.
          </p>
        </div>
      </div>
    );
  }

  const workloadPercentage = (profile.workload.current / profile.workload.maximum) * 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
          <p className="text-muted-foreground">
            View and update your personal information
          </p>
        </div>
        <Button 
          onClick={() => isEditing ? handleUpdateProfile() : setIsEditing(true)}
          className="gap-2"
        >
          {isEditing ? <Save className="w-4 h-4" /> : <Edit className="w-4 h-4" />}
          {isEditing ? 'Save Changes' : 'Edit Profile'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium text-lg">
                {profile.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
              </div>
              <div>
                <h2 className="text-2xl">{profile.name}</h2>
                <p className="text-muted-foreground">{profile.position}</p>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label>Email</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span>{profile.email}</span>
                  </div>
                </div>

                <div>
                  <Label htmlFor="phone">Phone</Label>
                  {isEditing ? (
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="Enter phone number"
                    />
                  ) : (
                    <div className="flex items-center gap-2 mt-1">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      <span>{profile.phone || 'Not provided'}</span>
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="location">Work Location</Label>
                  {isEditing ? (
                    <Input
                      id="location"
                      value={formData.location.area}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        location: { area: e.target.value }
                      })}
                      placeholder="Enter work area"
                    />
                  ) : (
                    <div className="flex items-center gap-2 mt-1">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <span>{profile.location.area || 'Not specified'}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label>Department</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Briefcase className="w-4 h-4 text-muted-foreground" />
                    <span className="capitalize">{profile.department}</span>
                  </div>
                </div>

                <div>
                  <Label>Experience</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Award className="w-4 h-4 text-muted-foreground" />
                    <span>{profile.experience} years</span>
                  </div>
                </div>

                <div>
                  <Label>Join Date</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span>{format(new Date(profile.joinDate), 'MMM dd, yyyy')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="border-t pt-6">
              <h3 className="font-semibold mb-4">Emergency Contact & Address</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="emergency">Emergency Contact</Label>
                  {isEditing ? (
                    <Input
                      id="emergency"
                      value={formData.contact.emergency}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        contact: { ...formData.contact, emergency: e.target.value }
                      })}
                      placeholder="Emergency contact number"
                    />
                  ) : (
                    <p className="mt-1">{profile.contact.emergency || 'Not provided'}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="address">Address</Label>
                  {isEditing ? (
                    <Textarea
                      id="address"
                      value={formData.contact.address}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        contact: { ...formData.contact, address: e.target.value }
                      })}
                      placeholder="Residential address"
                      rows={3}
                    />
                  ) : (
                    <p className="mt-1">{profile.contact.address || 'Not provided'}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Skills */}
            {profile.skills.length > 0 && (
              <div className="border-t pt-6">
                <h3 className="font-semibold mb-4">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map(skill => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stats & Performance */}
        <div className="space-y-6">
          {/* Workload Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Current Workload
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span>Assigned Tasks:</span>
                  <span className="font-medium">{profile.workload.current}/{profile.workload.maximum}</span>
                </div>
                <Progress value={workloadPercentage} className="h-3" />
                <p className="text-sm text-muted-foreground">
                  {assignedIssues.filter(issue => issue.status !== 'resolved').length} active issues assigned
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Performance Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Rating:</span>
                  <div className="flex items-center">
                    {getRatingStars(Math.round(profile.rating))}
                    <span className="ml-1 font-medium">{profile.rating.toFixed(1)}</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Completed Tasks:</span>
                  <span className="font-medium">{profile.performance.tasksCompleted}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Avg. Resolution:</span>
                  <span className="font-medium">{profile.performance.averageResolutionTime}h</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Efficiency:</span>
                  <span className="font-medium">{profile.performance.efficiency}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Last active: {formatDistanceToNow(new Date(profile.lastActive), { addSuffix: true })}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Assigned Issues */}
      {assignedIssues.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>My Assigned Issues</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {assignedIssues
                .filter(issue => issue.status !== 'resolved')
                .slice(0, 5)
                .map((issue) => (
                  <div key={issue.id} className="flex items-start justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">
                        {issue.description.length > 60 
                          ? issue.description.substring(0, 60) + '...' 
                          : issue.description}
                      </h4>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge className={getSeverityColor(issue.severity)}>
                          {issue.severity.toUpperCase()}
                        </Badge>
                        <Badge className={getStatusColor(issue.status)}>
                          {issue.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              {assignedIssues.filter(issue => issue.status !== 'resolved').length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No active issues assigned</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StaffProfileView;