import React, { useState, useEffect } from 'react';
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
import { MapPin, Filter, X, Calendar, User, MapPinIcon, Camera } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

// Create custom colored markers
const createColoredIcon = (color: string) => {
  return L.divIcon({
    className: 'custom-div-icon',
    html: `
      <div style="
        background-color: ${color};
        border: 3px solid white;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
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
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12]
  });
};

const getMarkerColor = (severity: string, status: string) => {
  if (status === 'resolved') return '#10b981'; // green
  switch (severity) {
    case 'critical': return '#ef4444'; // red
    case 'high': return '#f97316'; // orange  
    case 'medium': return '#eab308'; // yellow
    case 'low': return '#3b82f6'; // blue
    default: return '#6b7280'; // gray
  }
};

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
  updatedAt?: string;
  priority?: number;
  images?: string[];
}

// Simple map component without complex icons initially
const SimpleIssueMap: React.FC = () => {
  const { user } = useAuth();
  const { isAdmin } = usePermissions();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Debug effect to monitor modal state
  useEffect(() => {
    console.log('Modal state changed:', { isDetailModalOpen, selectedIssue: selectedIssue?.id });
  }, [isDetailModalOpen, selectedIssue]);

  // Load issues with real-time updates
  useEffect(() => {
    if (!user) return;

    let issuesQuery;
    if (isAdmin()) {
      issuesQuery = query(collection(db, 'Issues'));
    } else {
      issuesQuery = query(
        collection(db, 'Issues'), 
        where('assignedTo', '==', user?.email || user?.uid)
      );
    }
    
    const unsubscribe = onSnapshot(issuesQuery, (snapshot) => {
      const issuesData: Issue[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        
        // Only include issues that have location coordinates
        if (data.location?.coordinates?.lat && data.location?.coordinates?.lng) {
          const createdAt = data.createdAt?.toDate?.() || new Date(data.createdAt) || new Date();
          const updatedAt = data.updatedAt?.toDate?.() || new Date(data.updatedAt) || new Date();
          
          // Filter out resolved issues older than 1 week
          const isResolved = data.status === 'resolved';
          const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          const shouldExclude = isResolved && updatedAt < oneWeekAgo;
          
          if (!shouldExclude) {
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
              createdAt: createdAt.toISOString(),
              updatedAt: updatedAt.toISOString()
            });
          }
        }
      });
      
      setIssues(issuesData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, isAdmin]);

  // Filter issues based on selected filters
  const filteredIssues = issues.filter(issue => {
    if (filterSeverity !== 'all' && issue.severity !== filterSeverity) return false;
    if (filterStatus !== 'all' && issue.status !== filterStatus) return false;
    return true;
  });

  // Handle marker click to open issue details
  const handleMarkerClick = (issue: Issue) => {
    console.log('handleMarkerClick called with issue:', issue.id);
    console.log('Current modal state before:', isDetailModalOpen);
    setSelectedIssue(issue);
    setIsDetailModalOpen(true);
    console.log('Set modal state to true');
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
            Interactive map showing {filteredIssues.length} of {issues.length} issues across the region
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            ℹ️ Resolved issues are automatically removed from the map after 1 week
          </p>
        </div>
        
        {/* Debug: Test modal button */}
        {filteredIssues.length > 0 && (
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                console.log('Test button clicked - direct state');
                setSelectedIssue(filteredIssues[0]);
                setIsDetailModalOpen(true);
              }}
            >
              🧪 Test Modal (Direct)
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                console.log('Test button clicked - via function');
                handleMarkerClick(filteredIssues[0]);
              }}
            >
              🧪 Test Modal (Function)
            </Button>
          </div>
        )}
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Severity Level</label>
              <Select value={filterSeverity} onValueChange={setFilterSeverity}>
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
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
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

            <div className="flex items-end">
              <button
                onClick={() => {
                  setFilterSeverity('all');
                  setFilterStatus('all');
                }}
                className="px-4 py-2 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Map Container */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Geographic Issue Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="h-[500px] w-full">
            <MapContainer
              center={[28.6139, 77.2090]} // Delhi center
              zoom={11}
              style={{ height: '100%', width: '100%' }}
              className="rounded-b-lg"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {filteredIssues.map((issue) => (
                <Marker
                  key={issue.id}
                  position={[issue.location.coordinates!.lat, issue.location.coordinates!.lng]}
                  icon={createColoredIcon(getMarkerColor(issue.severity, issue.status))}
                  eventHandlers={{
                    click: (e) => {
                      console.log('Marker clicked:', issue.id);
                      handleMarkerClick(issue);
                    },
                  }}
                >
                  <Popup>
                    <div className="p-2 max-w-xs">
                      <h4 className="font-semibold text-sm mb-2">
                        {issue.description.length > 40 
                          ? issue.description.substring(0, 40) + '...' 
                          : issue.description}
                      </h4>
                      
                      <div className="flex gap-1 mb-2">
                        <Badge className={getSeverityColor(issue.severity)}>
                          {issue.severity.toUpperCase()}
                        </Badge>
                        <Badge className={getStatusColor(issue.status)}>
                          {issue.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                      
                      <div className="text-xs text-center text-muted-foreground mt-2 p-1 bg-secondary rounded">
                        📋 Click marker or popup to view full details
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <Card>
        <CardHeader>
          <CardTitle>Map Legend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-red-500 rounded-full border-2 border-white shadow-md"></div>
              <span className="text-sm">Critical Issues</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-orange-500 rounded-full border-2 border-white shadow-md"></div>
              <span className="text-sm">High Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-yellow-500 rounded-full border-2 border-white shadow-md"></div>
              <span className="text-sm">Medium Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-blue-500 rounded-full border-2 border-white shadow-md"></div>
              <span className="text-sm">Low Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-md"></div>
              <span className="text-sm">Resolved</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gray-500 rounded-full border-2 border-white shadow-md"></div>
              <span className="text-sm">Other</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">
              {filteredIssues.filter(i => i.severity === 'critical').length}
            </div>
            <div className="text-sm text-muted-foreground">Critical Issues</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-orange-600">
              {filteredIssues.filter(i => i.severity === 'high').length}
            </div>
            <div className="text-sm text-muted-foreground">High Priority</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">
              {filteredIssues.filter(i => i.status === 'pending').length}
            </div>
            <div className="text-sm text-muted-foreground">Pending Issues</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">
              {filteredIssues.filter(i => i.status === 'resolved').length}
            </div>
            <div className="text-sm text-muted-foreground">Resolved Issues</div>
          </CardContent>
        </Card>
      </div>

      {/* Issue Details Modal */}
      {isDetailModalOpen && selectedIssue && (
        <div className="fixed inset-0 z-[9999] bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-xl">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Issue Details</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsDetailModalOpen(false)}
                >
                  ✕
                </Button>
              </div>

          {selectedIssue && (
            <div className="space-y-6">
              {/* Header with status badges */}
              <div className="flex flex-wrap gap-2">
                <Badge className={getSeverityColor(selectedIssue.severity)}>
                  {selectedIssue.severity.toUpperCase()} PRIORITY
                </Badge>
                <Badge className={getStatusColor(selectedIssue.status)}>
                  {selectedIssue.status.replace('_', ' ').toUpperCase()}
                </Badge>
                <Badge variant="outline">
                  {selectedIssue.category.toUpperCase()}
                </Badge>
              </div>

              {/* Description */}
              <div>
                <h3 className="font-semibold text-lg mb-2">Description</h3>
                <p className="text-muted-foreground">{selectedIssue.description}</p>
              </div>

              {/* Location */}
              <div>
                <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                  <MapPinIcon className="w-4 h-4" />
                  Location
                </h3>
                <div className="space-y-2">
                  <p className="text-muted-foreground">
                    {selectedIssue.location.address || 'No address provided'}
                  </p>
                  <div className="text-sm text-muted-foreground">
                    <strong>Coordinates:</strong> {selectedIssue.location.coordinates?.lat.toFixed(6)}, {selectedIssue.location.coordinates?.lng.toFixed(6)}
                  </div>
                </div>
              </div>

              {/* Reporter and Assignment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Reported By
                  </h3>
                  <p className="text-muted-foreground">{selectedIssue.reportedBy}</p>
                </div>

                {selectedIssue.assignedTo && (
                  <div>
                    <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Assigned To
                    </h3>
                    <p className="text-muted-foreground">{selectedIssue.assignedTo}</p>
                  </div>
                )}
              </div>

              {/* Timestamps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Created At
                  </h3>
                  <p className="text-muted-foreground">
                    {format(new Date(selectedIssue.createdAt), 'PPpp')}
                  </p>
                </div>

                {selectedIssue.updatedAt && (
                  <div>
                    <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Last Updated
                    </h3>
                    <p className="text-muted-foreground">
                      {format(new Date(selectedIssue.updatedAt), 'PPpp')}
                    </p>
                  </div>
                )}
              </div>

              {/* Priority and Images */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {selectedIssue.priority && (
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Priority Level</h3>
                    <div className="flex items-center gap-2">
                      <div className="text-2xl font-bold">{selectedIssue.priority}</div>
                      <div className="text-muted-foreground">/ 5</div>
                    </div>
                  </div>
                )}

                {selectedIssue.images && selectedIssue.images.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                      <Camera className="w-4 h-4" />
                      Attachments
                    </h3>
                    <p className="text-muted-foreground">
                      {selectedIssue.images.length} image(s) attached
                    </p>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={() => setIsDetailModalOpen(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SimpleIssueMap;