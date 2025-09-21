import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  collection, 
  onSnapshot, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  MapPin, 
  Filter, 
  Layers, 
  AlertTriangle,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Settings
} from 'lucide-react';
import { format } from 'date-fns';

// Fix Leaflet default icons issue
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface Issue {
  id: string;
  description: string;
  severity: string;
  status: string;
  category: string;
  location: {
    address?: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  reportedBy: string;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  images?: string[];
  priority: number;
}

interface MapFilters {
  severity: string;
  status: string;
  category: string;
  assignedTo: string;
}

// Custom marker icons for different severities
const createCustomIcon = (severity: string, status: string) => {
  const getColor = () => {
    if (status === 'resolved') return '#10b981'; // green
    switch (severity) {
      case 'critical': return '#ef4444'; // red
      case 'high': return '#f97316'; // orange
      case 'medium': return '#eab308'; // yellow
      case 'low': return '#3b82f6'; // blue
      default: return '#6b7280'; // gray
    }
  };

  const color = getColor();
  
  return L.divIcon({
    className: 'custom-div-icon',
    html: `
      <div style="
        background-color: ${color};
        border: 2px solid white;
        border-radius: 50%;
        width: 20px;
        height: 20px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          width: 8px;
          height: 8px;
          background-color: white;
          border-radius: 50%;
        "></div>
      </div>
    `,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -10]
  });
};

// Map bounds for default view (can be configured for specific city/region)
const DEFAULT_CENTER: [number, number] = [28.6139, 77.2090]; // Delhi coordinates
const DEFAULT_ZOOM = 11;

const IssueMap: React.FC = () => {
  const { user } = useAuth();
  const { isAdmin } = usePermissions();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MapFilters>({
    severity: 'all',
    status: 'all',
    category: 'all',
    assignedTo: 'all'
  });
  const [mapView, setMapView] = useState<'markers' | 'heatmap'>('markers');

  // Load issues with real-time updates
  useEffect(() => {
    if (!user) return;

    const unsubscribers: (() => void)[] = [];

    // Issues listener - filter based on role
    let issuesQuery;
    if (isAdmin()) {
      // Admin can see all issues
      issuesQuery = query(collection(db, 'Issues'));
    } else {
      // Staff can only see issues assigned to them
      issuesQuery = query(
        collection(db, 'Issues'), 
        where('assignedTo', '==', user?.email || user?.uid)
      );
    }
    
    const unsubscribeIssues = onSnapshot(issuesQuery, (snapshot) => {
      const issuesData: Issue[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        
        // Only include issues that have location coordinates
        if (data.location?.coordinates?.lat && data.location?.coordinates?.lng) {
          issuesData.push({
            id: doc.id,
            description: data.description || '',
            severity: data.severity || 'medium',
            status: data.status || 'pending',
            category: data.category || 'infrastructure',
            location: {
              address: data.location?.address || data.address || '',
              coordinates: data.location?.coordinates
            },
            reportedBy: data.reportedBy || 'Anonymous',
            assignedTo: data.assignedTo,
            createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt || new Date().toISOString(),
            images: data.images || [],
            priority: data.priority || 1
          });
        }
      });
      
      // Sort by priority and creation date
      issuesData.sort((a, b) => {
        if (a.priority !== b.priority) return b.priority - a.priority;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      
      setIssues(issuesData);
      setLoading(false);
    });

    unsubscribers.push(unsubscribeIssues);

    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [user, isAdmin]);

  // Filter issues based on current filters
  const filteredIssues = useMemo(() => {
    return issues.filter(issue => {
      if (filters.severity !== 'all' && issue.severity !== filters.severity) return false;
      if (filters.status !== 'all' && issue.status !== filters.status) return false;
      if (filters.category !== 'all' && issue.category !== filters.category) return false;
      if (filters.assignedTo !== 'all') {
        if (filters.assignedTo === 'unassigned' && issue.assignedTo) return false;
        if (filters.assignedTo === 'assigned' && !issue.assignedTo) return false;
        if (filters.assignedTo !== 'assigned' && filters.assignedTo !== 'unassigned' && issue.assignedTo !== filters.assignedTo) return false;
      }
      return true;
    });
  }, [issues, filters]);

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
      case 'pending': return <Clock className="w-3 h-3" />;
      case 'in_progress': return <AlertTriangle className="w-3 h-3" />;
      case 'resolved': return <CheckCircle className="w-3 h-3" />;
      case 'rejected': return <XCircle className="w-3 h-3" />;
      default: return <Eye className="w-3 h-3" />;
    }
  };

  // Get unique values for filter dropdowns
  const uniqueCategories = [...new Set(issues.map(issue => issue.category))];
  const uniqueAssignees = [...new Set(issues.map(issue => issue.assignedTo).filter(Boolean))];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Issue Location Map</h1>
          <p className="text-muted-foreground">
            Interactive map showing issue locations and severity distribution
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={mapView === 'markers' ? 'default' : 'outline'}
            onClick={() => setMapView('markers')}
            className="gap-2"
          >
            <MapPin className="w-4 h-4" />
            Markers
          </Button>
          <Button
            variant={mapView === 'heatmap' ? 'default' : 'outline'}
            onClick={() => setMapView('heatmap')}
            className="gap-2"
          >
            <Layers className="w-4 h-4" />
            Heatmap
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Map Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium">Severity</label>
              <Select value={filters.severity} onValueChange={(value) => setFilters({...filters, severity: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Status</label>
              <Select value={filters.status} onValueChange={(value) => setFilters({...filters, status: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Category</label>
              <Select value={filters.category} onValueChange={(value) => setFilters({...filters, category: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {uniqueCategories.map(category => (
                    <SelectItem key={category} value={category}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Assignment</label>
              <Select value={filters.assignedTo} onValueChange={(value) => setFilters({...filters, assignedTo: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Issues</SelectItem>
                  <SelectItem value="assigned">Assigned</SelectItem>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {uniqueAssignees.map(assignee => (
                    <SelectItem key={assignee} value={assignee!}>
                      {assignee}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-between items-center mt-4 pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              Showing {filteredIssues.length} of {issues.length} issues
            </div>
            <Button
              variant="outline"
              onClick={() => setFilters({
                severity: 'all',
                status: 'all',
                category: 'all',
                assignedTo: 'all'
              })}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Map Container */}
      <Card>
        <CardContent className="p-0">
          <div className="h-[600px] rounded-lg overflow-hidden">
            <MapContainer
              center={DEFAULT_CENTER}
              zoom={DEFAULT_ZOOM}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {mapView === 'markers' && filteredIssues.map((issue) => (
                <Marker
                  key={issue.id}
                  position={[issue.location.coordinates!.lat, issue.location.coordinates!.lng]}
                  icon={createCustomIcon(issue.severity, issue.status)}
                >
                  <Popup maxWidth={300}>
                    <div className="p-2 space-y-3">
                      <div>
                        <h4 className="font-semibold text-sm">
                          {issue.description.length > 50 
                            ? issue.description.substring(0, 50) + '...' 
                            : issue.description}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-1">
                          {issue.location.address || 'No address provided'}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        <Badge className={getSeverityColor(issue.severity)}>
                          {issue.severity.toUpperCase()}
                        </Badge>
                        <Badge className={getStatusColor(issue.status)}>
                          <span className="flex items-center gap-1">
                            {getStatusIcon(issue.status)}
                            {issue.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </Badge>
                      </div>

                      <div className="text-xs space-y-1">
                        <div><strong>Category:</strong> {issue.category}</div>
                        <div><strong>Reported:</strong> {format(new Date(issue.createdAt), 'MMM dd, yyyy')}</div>
                        {issue.assignedTo && (
                          <div><strong>Assigned to:</strong> {issue.assignedTo}</div>
                        )}
                        <div><strong>Priority:</strong> {issue.priority}/5</div>
                      </div>

                      {issue.images && issue.images.length > 0 && (
                        <div className="text-xs text-muted-foreground">
                          📸 {issue.images.length} image(s) attached
                        </div>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </CardContent>
      </Card>

      {/* Map Legend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Map Legend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow"></div>
              <span className="text-sm">Critical Issues</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-orange-500 rounded-full border-2 border-white shadow"></div>
              <span className="text-sm">High Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-500 rounded-full border-2 border-white shadow"></div>
              <span className="text-sm">Medium Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow"></div>
              <span className="text-sm">Low Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow"></div>
              <span className="text-sm">Resolved Issues</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-500 rounded-full border-2 border-white shadow"></div>
              <span className="text-sm">Other Status</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default IssueMap;