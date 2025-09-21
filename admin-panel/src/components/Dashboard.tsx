import { AlertTriangle, Clock, CheckCircle, Users, MapPin, TrendingUp, Activity, BarChart3, PieChart, RefreshCw } from 'lucide-react';
import MetricCard from './MetricCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useEffect, useState, useCallback } from 'react';
import { issuesApi, staffApi } from '@/lib/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { formatDistanceToNow } from 'date-fns';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, limit, where } from 'firebase/firestore';
import { usePermissions } from '@/hooks/usePermissions';

// Types for dashboard data
interface DashboardStats {
  totalIssues: number;
  pendingIssues: number;
  resolvedToday: number;
  activeStaff: number;
  emergencyIssues: number;
}

interface Issue {
  id: string;
  description: string;
  severity: string;
  location: { address?: string };
  status: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  assignedTo?: string;
  isEmergency?: boolean;
}

interface StaffMember {
  id: string;
  name: string;
  status: string;
  department: string;
  currentWorkload: number;
  maxWorkload: number;
  location?: { area?: string };
}

interface DashboardProps {
  onNavigate?: (section: string) => void;
}

const Dashboard = ({ onNavigate }: DashboardProps) => {
  const { isAdmin, user } = usePermissions();
  const [stats, setStats] = useState<DashboardStats>({
    totalIssues: 0,
    pendingIssues: 0,
    resolvedToday: 0,
    activeStaff: 0,
    emergencyIssues: 0
  });
  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [staffActivity, setStaffActivity] = useState<StaffMember[]>([]);
  const [issueChartData, setIssueChartData] = useState<any[]>([]);
  const [severityChartData, setSeverityChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // Color constants for charts
  const SEVERITY_COLORS = {
    low: '#22c55e',
    medium: '#f59e0b', 
    high: '#ef4444',
    critical: '#dc2626'
  };

  const STATUS_COLORS = {
    pending: '#f59e0b',
    in_progress: '#3b82f6',
    resolved: '#22c55e',
    rejected: '#ef4444'
  };

  // Setup real-time data listeners
  const setupRealtimeListeners = useCallback(() => {
    console.log('🔥 Setting up Firestore real-time listeners...');
    const unsubscribers: (() => void)[] = [];
    
    // Check authentication
    const token = localStorage.getItem('authToken');
    if (!token) {
      console.error('No auth token found');
      setLoading(false);
      return () => {};
    }

    try {
      // Issues Collection Listener
      const issuesQuery = query(collection(db, 'Issues'));
      const unsubscribeIssues = onSnapshot(issuesQuery, (snapshot) => {
        console.log('📊 Issues collection updated, processing data...');
        const issues: Issue[] = [];
        
        snapshot.forEach((doc) => {
          const data = doc.data();
          issues.push({
            id: doc.id,
            description: data.description || '',
            severity: data.severity || 'low',
            location: { address: data.location?.address || data.address || 'Location not specified' },
            status: data.status || 'pending',
            category: data.category || 'general',
            createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt || new Date().toISOString(),
            assignedTo: data.assignedTo || undefined,
            isEmergency: data.severity === 'critical' || data.isEmergency || false
          });
        });

        console.log(`✅ Loaded ${issues.length} issues from Firestore`);
        
        // Calculate statistics
        const stats = {
          totalIssues: issues.length,
          pendingIssues: issues.filter(i => i.status === 'pending').length,
          resolvedToday: issues.filter(i => {
            if (i.status === 'resolved') {
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const issueDate = new Date(i.updatedAt);
              return issueDate >= today;
            }
            return false;
          }).length,
          activeStaff: 0, // Will be updated by staff listener
          emergencyIssues: issues.filter(i => i.isEmergency || i.severity === 'critical').length
        };

        setStats(prevStats => ({ ...prevStats, ...stats }));

        // Set recent issues (latest 5)
        const recentIssues = issues
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 5);
        setRecentIssues(recentIssues);

        // Process chart data for issues by status
        const statusCounts = {
          pending: issues.filter(i => i.status === 'pending').length,
          in_progress: issues.filter(i => i.status === 'in_progress').length,
          resolved: issues.filter(i => i.status === 'resolved').length,
          rejected: issues.filter(i => i.status === 'rejected').length
        };

        const statusData = [
          { name: 'PENDING', value: statusCounts.pending, fill: STATUS_COLORS.pending },
          { name: 'IN PROGRESS', value: statusCounts.in_progress, fill: STATUS_COLORS.in_progress },
          { name: 'RESOLVED', value: statusCounts.resolved, fill: STATUS_COLORS.resolved },
          { name: 'REJECTED', value: statusCounts.rejected, fill: STATUS_COLORS.rejected }
        ].filter(item => item.value > 0);
        setIssueChartData(statusData);

        // Process chart data for issues by severity
        const severityCounts = {
          low: issues.filter(i => i.severity === 'low').length,
          medium: issues.filter(i => i.severity === 'medium').length,
          high: issues.filter(i => i.severity === 'high').length,
          critical: issues.filter(i => i.severity === 'critical').length
        };

        const severityData = [
          { name: 'LOW', value: severityCounts.low, fill: SEVERITY_COLORS.low },
          { name: 'MEDIUM', value: severityCounts.medium, fill: SEVERITY_COLORS.medium },
          { name: 'HIGH', value: severityCounts.high, fill: SEVERITY_COLORS.high },
          { name: 'CRITICAL', value: severityCounts.critical, fill: SEVERITY_COLORS.critical }
        ].filter(item => item.value > 0);
        setSeverityChartData(severityData);

        setLastUpdated(new Date());
        setLoading(false);
      }, (error) => {
        console.error('❌ Error in issues listener:', error);
        setLoading(false);
      });
      
      unsubscribers.push(unsubscribeIssues);

      // Staff Collection Listener
      const staffQuery = query(collection(db, 'Staff'));
      const unsubscribeStaff = onSnapshot(staffQuery, (snapshot) => {
        console.log('👥 Staff collection updated, processing data...');
        const staff: StaffMember[] = [];
        
        snapshot.forEach((doc) => {
          const data = doc.data();
          staff.push({
            id: doc.id,
            name: data.name || 'Unknown',
            status: data.status || 'available',
            department: data.department || 'general',
            currentWorkload: data.workload?.current || 0,
            maxWorkload: data.workload?.maximum || 5,
            location: { area: data.location?.area || data.area || 'Not specified' }
          });
        });

        console.log(`✅ Loaded ${staff.length} staff members from Firestore`);
        
        // Update staff activity
        setStaffActivity(staff.slice(0, 4)); // Show first 4 for dashboard
        
        // Update active staff count in stats
        const activeCount = staff.filter(s => s.status !== 'offline').length;
        setStats(prevStats => ({ ...prevStats, activeStaff: activeCount }));
        
      }, (error) => {
        console.error('❌ Error in staff listener:', error);
      });
      
      unsubscribers.push(unsubscribeStaff);

      console.log('✅ Real-time listeners setup complete');

    } catch (error) {
      console.error('❌ Error setting up listeners:', error);
      setLoading(false);
    }

    // Return cleanup function
    return () => {
      console.log('🧹 Cleaning up Firestore listeners...');
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, []);

  // Setup real-time listeners when component mounts
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    console.log('Dashboard useEffect - Token exists:', !!token);
    
    if (token) {
      // Setup real-time listeners
      const cleanup = setupRealtimeListeners();
      
      // Return cleanup function to unsubscribe from listeners when component unmounts
      return cleanup;
    } else {
      console.error('No auth token found');
      setLoading(false);
    }
  }, []); // Only run once on mount

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'emergency': return 'bg-emergency text-emergency-foreground';
      case 'high': return 'bg-destructive text-destructive-foreground';
      case 'medium': return 'bg-warning text-warning-foreground';
      case 'low': return 'bg-muted text-muted-foreground';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-success text-success-foreground';
      case 'break': return 'bg-warning text-warning-foreground';
      case 'available': return 'bg-primary text-primary-foreground';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  return (
    <div className="space-y-6">


      {/* Dashboard Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Overview of current issues and staff activity
              {lastUpdated && (
                <span className="ml-2 text-xs">
                  • Last updated: {formatDistanceToNow(lastUpdated, { addSuffix: true })}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <div className="flex items-center text-sm text-muted-foreground">
              <Activity className="w-4 h-4 mr-1 animate-pulse text-green-500" />
              Real-time data
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                console.log('🔄 Manual refresh triggered');
                setLastUpdated(new Date());
              }}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Issues"
          value={stats.totalIssues || 0}
          change={stats.emergencyIssues > 0 ? `${stats.emergencyIssues} emergency` : 'All normal'}
          changeType={stats.emergencyIssues > 0 ? "negative" : "positive"}
          icon={AlertTriangle}
          onClick={() => onNavigate?.('issues')}
        />
        
        <MetricCard
          title="Pending Issues"
          value={stats.pendingIssues || 0}
          change="Requires attention"
          changeType="negative"
          icon={Clock}
          variant="emergency"
          onClick={() => onNavigate?.('issues')}
        />
        
        <MetricCard
          title="Resolved Today"
          value={stats.resolvedToday || 0}
          change="Great progress!"
          changeType="positive"
          icon={CheckCircle}
          variant="success"
          onClick={() => onNavigate?.('issues')}
        />
        
        <MetricCard
          title="Active Staff"
          value={stats.activeStaff || 0}
          change={`${staffActivity.filter(s => s.status === 'available').length || 0} available`}
          changeType="positive"
          icon={Users}
          onClick={() => onNavigate?.('staff')}
        />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Issues */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5" />
                <span>Recent Issues</span>
              </span>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => onNavigate?.('issues')}
              >
                View All
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : recentIssues.length > 0 ? (
                recentIssues.map((issue) => (
                  <div key={issue.id} className="flex items-start justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h4 className="font-medium">{issue.description.length > 50 ? issue.description.substring(0, 50) + '...' : issue.description}</h4>
                        <Badge className={getSeverityColor(issue.severity)}>
                          {issue.severity}
                        </Badge>
                        {issue.isEmergency && (
                          <Badge className="bg-red-600 text-white">
                            EMERGENCY
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          <MapPin className="w-4 h-4" />
                          <span>{issue.location?.address || 'Location not specified'}</span>
                        </div>
                        <span>• {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}</span>
                        <Badge variant="outline" className="text-xs">
                          {issue.category}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-center h-32 text-muted-foreground">
                  <div className="text-center">
                    <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No recent issues</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Staff Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <Users className="w-5 h-5" />
                <span>Staff Activity</span>
              </span>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => onNavigate?.('staff')}
              >
                Manage Staff
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : staffActivity.length > 0 ? (
                staffActivity.map((staff) => (
                  <div key={staff.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                        {staff.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <p className="font-medium">{staff.name}</p>
                        <p className="text-sm text-muted-foreground">{staff.department} • {staff.currentWorkload}/{staff.maxWorkload} tasks</p>
                        <p className="text-xs text-muted-foreground">{staff.location?.area || 'Location not set'}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-1">
                      <Badge className={getStatusColor(staff.status)}>
                        {staff.status}
                      </Badge>
                      <div className="w-16 bg-muted rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full transition-all duration-300" 
                          style={{ width: `${Math.min((staff.currentWorkload / staff.maxWorkload) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-center h-32 text-muted-foreground">
                  <div className="text-center">
                    <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No staff data</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Issues by Status Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <PieChart className="w-5 h-5" />
              <span>Issues by Status</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : issueChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={issueChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {issueChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No data available</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Issues by Severity Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5" />
              <span>Issues by Severity</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : severityChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={severityChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {severityChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No data available</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;