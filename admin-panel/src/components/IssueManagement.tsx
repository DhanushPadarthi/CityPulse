import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MapPin, Clock, AlertTriangle, CheckCircle, User } from 'lucide-react';

interface Issue {
  id: string;
  title: string;
  description: string;
  location: string;
  severity: 'low' | 'medium' | 'high' | 'emergency';
  status: 'pending' | 'in_progress' | 'resolved';
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
}

const mockIssues: Issue[] = [
  {
    id: 'ISS001',
    title: 'Water Pipe Burst',
    description: 'Major water leak affecting multiple households',
    location: 'Downtown District, Block A',
    severity: 'emergency',
    status: 'pending',
    createdAt: '2025-09-20T10:30:00Z',
    updatedAt: '2025-09-20T10:30:00Z'
  },
  {
    id: 'ISS002', 
    title: 'Street Light Malfunction',
    description: 'Multiple street lights not working on Main Street',
    location: 'Main Street, Sector 7',
    severity: 'medium',
    status: 'in_progress',
    assignedTo: 'John Smith',
    createdAt: '2025-09-20T09:15:00Z',
    updatedAt: '2025-09-20T11:00:00Z'
  },
  {
    id: 'ISS003',
    title: 'Road Pothole',
    description: 'Large pothole causing traffic issues',
    location: 'Highway 101, Mile 15',
    severity: 'high',
    status: 'pending',
    createdAt: '2025-09-20T08:45:00Z',
    updatedAt: '2025-09-20T08:45:00Z'
  },
  {
    id: 'ISS004',
    title: 'Noise Complaint',
    description: 'Construction noise during restricted hours',
    location: 'Residential Area, Zone C',
    severity: 'low',
    status: 'resolved',
    assignedTo: 'Alice Johnson',
    createdAt: '2025-09-19T16:20:00Z',
    updatedAt: '2025-09-20T09:30:00Z'
  }
];

const IssueManagement = () => {
  const [issues, setIssues] = useState(mockIssues);
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');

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
      case 'pending': return 'bg-warning text-warning-foreground';
      case 'in_progress': return 'bg-primary text-primary-foreground';
      case 'resolved': return 'bg-success text-success-foreground';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return Clock;
      case 'in_progress': return AlertTriangle;
      case 'resolved': return CheckCircle;
      default: return Clock;
    }
  };

  const filteredIssues = issues.filter(issue => {
    if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
    if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;
    return true;
  });

  const handleAssignStaff = (issueId: string, staffName: string) => {
    setIssues(prev => prev.map(issue =>
      issue.id === issueId 
        ? { ...issue, assignedTo: staffName, status: 'in_progress' as const }
        : issue
    ));
  };

  const handleStatusUpdate = (issueId: string, newStatus: Issue['status']) => {
    setIssues(prev => prev.map(issue =>
      issue.id === issueId 
        ? { ...issue, status: newStatus, updatedAt: new Date().toISOString() }
        : issue
    ));
  };

  return (
    <div className="space-y-6">
      {/* Heat Map Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MapPin className="w-5 h-5" />
            <span>Issue Heat Map</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 bg-gradient-to-br from-primary/10 to-accent/20 rounded-lg flex items-center justify-center border border-dashed border-border">
            <div className="text-center">
              <MapPin className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
              <p className="text-muted-foreground">Interactive map visualization</p>
              <p className="text-sm text-muted-foreground">Shows issue density by location</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Issue Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Severity</label>
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severity</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Issues List */}
      <div className="space-y-4">
        {filteredIssues.map((issue) => {
          const StatusIcon = getStatusIcon(issue.status);
          
          return (
            <Card key={issue.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start space-x-3">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-semibold text-lg">{issue.title}</h3>
                          <Badge className={getSeverityColor(issue.severity)}>
                            {issue.severity.toUpperCase()}
                          </Badge>
                          <Badge 
                            variant="secondary"
                            className={getStatusColor(issue.status)}
                          >
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {issue.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </div>
                        
                        <p className="text-muted-foreground mb-3">{issue.description}</p>
                        
                        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <MapPin className="w-4 h-4" />
                            <span>{issue.location}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="w-4 h-4" />
                            <span>Created {new Date(issue.createdAt).toLocaleDateString()}</span>
                          </div>
                          {issue.assignedTo && (
                            <div className="flex items-center space-x-1">
                              <User className="w-4 h-4" />
                              <span>Assigned to {issue.assignedTo}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col space-y-2 min-w-0 ml-4">
                    {!issue.assignedTo && issue.status === 'pending' && (
                      <Button 
                        size="sm"
                        onClick={() => handleAssignStaff(issue.id, 'John Smith')}
                      >
                        Assign Staff
                      </Button>
                    )}
                    
                    {issue.status !== 'resolved' && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleStatusUpdate(issue.id, 'resolved')}
                      >
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default IssueManagement;