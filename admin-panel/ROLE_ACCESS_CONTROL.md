# Role-Based Access Control System

## Overview
The admin panel now includes a comprehensive role-based access control system that differentiates between `admin` and `staff` users with different permission levels.

## User Roles

### Admin User
- **Email**: admin@test.com  
- **Password**: admin123
- **Permissions**: Full access to all features
  - Dashboard with full metrics
  - Complete issue management (create, edit, delete, assign)
  - Staff management (view, create, edit staff members)
  - System analytics and reporting
  - User management capabilities

### Staff User  
- **Email**: staff@test.com
- **Password**: staff123
- **Permissions**: Limited access for operational tasks
  - Dashboard with basic metrics
  - Issue management (view all, edit assigned issues only)
  - Personal profile management
  - View assigned workload and tasks

## Permission System

### Core Permissions
The system uses a granular permission structure defined in `usePermissions.tsx`:

```typescript
// Staff Management Permissions
canViewStaffList: role === 'admin'
canCreateStaff: role === 'admin'
canEditStaff: role === 'admin'
canDeleteStaff: role === 'admin'
canViewStaffDetails: role === 'admin'
canManageStaffAssignments: role === 'admin'

// Issue Management Permissions  
canCreateIssue: role === 'admin'
canEditAnyIssue: role === 'admin'
canDeleteIssue: role === 'admin'
canAssignIssue: role === 'admin'
canViewAllIssues: true // Both roles
canEditOwnIssues: role === 'staff' // Staff can edit assigned issues

// Profile Management
canViewOwnProfile: true // Both roles
canEditOwnProfile: role === 'staff' // Staff self-management
canViewUserList: role === 'admin'
```

### Role Guard Component
```typescript
<RoleGuard permissions={['canCreateIssue']}>
  <Button>Create New Issue</Button>
</RoleGuard>
```

## Implementation Details

### Files Modified for Role Control

1. **`src/hooks/usePermissions.tsx`**
   - Central permission system
   - Role-based permission mapping
   - RoleGuard component for conditional rendering

2. **`src/components/StaffProfileView.tsx`**
   - Staff-only profile management interface
   - Real-time workload tracking
   - Assigned issues view

3. **`src/components/AdminLayout.tsx`**
   - Role-based navigation menu
   - Dynamic menu items based on permissions
   - "Staff Management" vs "My Profile" differentiation

4. **`src/components/IssueManagementFull.tsx`**
   - Role-filtered issue queries
   - Conditional edit/delete buttons
   - Assignment restrictions

5. **`src/components/StaffManagement.tsx`**
   - Admin-only access enforcement
   - Complete staff CRUD operations

## Navigation Differences

### Admin Navigation
- Dashboard
- Issue Management  
- Staff Management
- Reports & Analytics
- Settings

### Staff Navigation  
- Dashboard
- Issue Management (limited)
- My Profile
- My Assignments

## Security Features

1. **Frontend Route Protection**: Role guards prevent access to unauthorized components
2. **Database Query Filtering**: Firestore queries filtered by user role and permissions
3. **Conditional UI Rendering**: Buttons and actions shown based on permissions
4. **Real-time Permission Updates**: Permissions update automatically when user role changes

## Testing the System

1. **Login as Admin**: Use admin@test.com / admin123 to see full functionality
2. **Login as Staff**: Use staff@test.com / staff123 to see limited interface  
3. **Compare Access**: Notice different menu items, buttons, and available actions
4. **Test Restrictions**: Staff users cannot access staff management or create new issues

## Next Steps

The role-based access control system is now complete and ready for Phase 6 implementation. The system provides:

- ✅ Secure role differentiation
- ✅ Granular permission control
- ✅ User-friendly interfaces for both roles
- ✅ Real-time data with proper access restrictions
- ✅ Test users for demonstration

Choose your next Phase 6 feature:
- Real-time Notifications & Alerts
- Location-based Issue Mapping
- Comprehensive User Management
- Emergency Response System
- Security & Deployment Setup