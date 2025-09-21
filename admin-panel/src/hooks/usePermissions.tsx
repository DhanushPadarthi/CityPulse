import { useAuth } from '@/contexts/AuthContext';

// Define permissions for different roles
export const PERMISSIONS = {
  // Dashboard permissions
  VIEW_DASHBOARD: ['admin', 'staff'],
  VIEW_FULL_STATISTICS: ['admin'],
  VIEW_LIMITED_STATISTICS: ['staff'],
  
  // Issue management permissions
  VIEW_ALL_ISSUES: ['admin'],
  VIEW_ASSIGNED_ISSUES: ['staff'],
  CREATE_ISSUE: ['admin', 'staff'],
  EDIT_ALL_ISSUES: ['admin'],
  EDIT_ASSIGNED_ISSUES: ['staff'],
  DELETE_ISSUES: ['admin'],
  ASSIGN_ISSUES: ['admin'],
  UPDATE_ISSUE_STATUS: ['admin', 'staff'],
  
  // Staff management permissions
  VIEW_ALL_STAFF: ['admin'],
  VIEW_STAFF_LIMITED: ['staff'], // Only own profile
  CREATE_STAFF: ['admin'],
  EDIT_ALL_STAFF: ['admin'],
  EDIT_OWN_PROFILE: ['staff'],
  DELETE_STAFF: ['admin'],
  MANAGE_WORKLOADS: ['admin'],
  
  // User management permissions
  VIEW_USERS: ['admin'],
  CREATE_USERS: ['admin'],
  EDIT_USERS: ['admin'],
  DELETE_USERS: ['admin'],
  MANAGE_ROLES: ['admin'],
  
  // System management permissions
  ACCESS_SETTINGS: ['admin'],
  VIEW_SYSTEM_LOGS: ['admin'],
  EXPORT_DATA: ['admin'],
  MANAGE_NOTIFICATIONS: ['admin'],
  
  // Emergency management permissions
  MANAGE_EMERGENCY_SETTINGS: ['admin'],
  ESCALATE_ISSUES: ['admin'],
  VIEW_EMERGENCY_ALERTS: ['admin', 'staff']
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;

// Custom hook for checking permissions
export const usePermissions = () => {
  const { user } = useAuth();

  const hasPermission = (permission: PermissionKey): boolean => {
    if (!user || !user.role) return false;
    
    const allowedRoles = PERMISSIONS[permission];
    return (allowedRoles as readonly string[]).includes(user.role);
  };

  const isAdmin = (): boolean => {
    return user?.role === 'admin';
  };

  const isStaff = (): boolean => {
    return user?.role === 'staff';
  };

  const canViewAllData = (): boolean => {
    return isAdmin();
  };

  const canManageUsers = (): boolean => {
    return hasPermission('CREATE_USERS');
  };

  const canManageStaff = (): boolean => {
    return hasPermission('CREATE_STAFF');
  };

  const canEditIssue = (issue: { assignedTo?: string }): boolean => {
    if (isAdmin()) return true;
    if (isStaff() && user) {
      // Staff can only edit issues assigned to them
      return issue.assignedTo === user.uid || issue.assignedTo === user.email;
    }
    return false;
  };

  const canViewStaffMember = (staffMember: { id?: string; email?: string }): boolean => {
    if (isAdmin()) return true;
    if (isStaff() && user) {
      // Staff can only view their own profile
      return staffMember.id === user.uid || 
             staffMember.email === user.email ||
             staffMember.id === user.email; // Handle different ID formats
    }
    return false;
  };

  return {
    hasPermission,
    isAdmin,
    isStaff,
    canViewAllData,
    canManageUsers,
    canManageStaff,
    canEditIssue,
    canViewStaffMember,
    user,
  };
};

// Component wrapper for role-based rendering
interface RoleGuardProps {
  permission?: PermissionKey;
  roles?: Array<'admin' | 'staff'>;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ 
  permission, 
  roles, 
  children, 
  fallback = null 
}) => {
  const { hasPermission, user } = usePermissions();

  let hasAccess = false;

  if (permission) {
    hasAccess = hasPermission(permission);
  } else if (roles && user) {
    hasAccess = roles.includes(user.role);
  }

  return hasAccess ? <>{children}</> : <>{fallback}</>;
};

// Higher-order component for protecting entire pages
export const withRoleProtection = <P extends object>(
  WrappedComponent: React.ComponentType<P>,
  requiredPermission?: PermissionKey,
  requiredRoles?: Array<'admin' | 'staff'>
) => {
  return (props: P) => {
    const { hasPermission, user } = usePermissions();

    let hasAccess = false;

    if (requiredPermission) {
      hasAccess = hasPermission(requiredPermission);
    } else if (requiredRoles && user) {
      hasAccess = requiredRoles.includes(user.role);
    } else {
      hasAccess = true; // No restrictions
    }

    if (!hasAccess) {
      return (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="text-6xl mb-4">🚫</div>
            <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">
              You don't have permission to access this feature.
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Current role: <span className="font-medium capitalize">{user?.role || 'Unknown'}</span>
            </p>
          </div>
        </div>
      );
    }

    return <WrappedComponent {...props} />;
  };
};