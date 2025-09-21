import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import { 
  LayoutDashboard, 
  AlertTriangle, 
  Users, 
  Settings, 
  Bell,
  Search,
  Menu,
  X,
  LogOut,
  User,
  MapPin
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
  activeSection?: string;
  onSectionChange?: (section: string) => void;
}

const AdminLayout = ({ children, activeSection = 'dashboard', onSectionChange }: AdminLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout, isLoading } = useAuth();
  const { isAdmin, hasPermission } = usePermissions();

  const handleLogout = async () => {
    try {
      await logout();
      // Navigation will be handled by the auth context
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'issues', label: 'Issues', icon: AlertTriangle, badge: '12' },
    { id: 'map', label: 'Issue Map', icon: MapPin },
    // Staff Management - Admin only for full access, Staff for profile view
    { 
      id: 'staff', 
      label: isAdmin() ? 'Staff Management' : 'My Profile', 
      icon: Users,
      visible: hasPermission('VIEW_ALL_STAFF') || hasPermission('VIEW_STAFF_LIMITED')
    },
    // Settings - Admin only
    { 
      id: 'settings', 
      label: 'Settings', 
      icon: Settings,
      visible: hasPermission('ACCESS_SETTINGS')
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <aside className={cn(
        "fixed top-0 left-0 z-50 h-full w-64 bg-slate-900 border-r border-slate-700 transition-transform duration-300 ease-in-out lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-slate-700">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-white">Admin Panel</h1>
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden text-white hover:bg-slate-800"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-sm text-slate-300 mt-1">Issue Management System</p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {menuItems
              .filter((item) => item.visible !== false) // Hide items based on permissions
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                
                return (
                  <Button
                    key={item.id}
                    variant={isActive ? "default" : "ghost"}
                    className={cn(
                      "w-full justify-start h-11 px-4 text-white font-medium",
                      isActive 
                        ? "bg-primary text-primary-foreground shadow-sm" 
                        : "hover:bg-slate-800 hover:text-white"
                    )}
                    onClick={() => {
                      onSectionChange?.(item.id);
                      setSidebarOpen(false);
                    }}
                  >
                    <Icon className="w-4 h-4 mr-3" />
                    {item.label}
                    {item.badge && (
                      <Badge 
                        variant="secondary" 
                        className="ml-auto bg-red-600 text-white hover:bg-red-700"
                      >
                        {item.badge}
                      </Badge>
                    )}
                  </Button>
                );
              })}
          </nav>

          {/* User Info */}
          <div className="p-4 border-t border-slate-700 space-y-3">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white">
                  {user?.name || 'Admin User'}
                </p>
                <p className="text-xs text-slate-300 truncate">
                  {user?.email || 'admin@system.com'}
                </p>
                <Badge 
                  variant="outline" 
                  className="text-xs mt-1 bg-slate-800 text-slate-300 border-slate-600"
                >
                  {user?.role?.toUpperCase() || 'ADMIN'}
                </Badge>
              </div>
            </div>
            
            {/* Logout Button */}
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start h-9 px-3 text-white hover:bg-slate-800 hover:text-white"
              onClick={handleLogout}
              disabled={isLoading}
            >
              <LogOut className="w-4 h-4 mr-3" />
              {isLoading ? 'Signing out...' : 'Sign Out'}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-sm border-b border-border">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-4 h-4" />
              </Button>
              
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search issues, staff..."
                  className="pl-10 pr-4 py-2 bg-muted border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring w-64"
                />
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" className="relative">
                <Bell className="w-4 h-4" />
                <Badge className="absolute -top-1 -right-1 w-5 h-5 p-0 bg-emergency text-emergency-foreground text-xs flex items-center justify-center">
                  3
                </Badge>
              </Button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;