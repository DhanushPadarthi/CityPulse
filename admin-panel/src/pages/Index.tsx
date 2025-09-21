import { useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import Dashboard from '@/components/Dashboard';
import IssueManagementFull from '@/components/IssueManagementFull';
import StaffManagement from '@/components/StaffManagement';
import StaffProfileView from '@/components/StaffProfileView';
import SimpleIssueMap from '@/components/SimpleIssueMap';
import SettingsPage from '@/components/SettingsPage';
import { usePermissions } from '@/hooks/usePermissions';
import { Settings } from 'lucide-react';

const Index = () => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const { isAdmin } = usePermissions();

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return <Dashboard onNavigate={setActiveSection} />;
      case 'issues':
        return <IssueManagementFull />;
      case 'map':
        return <SimpleIssueMap onNavigate={setActiveSection} />;
      case 'staff':
        return isAdmin() ? <StaffManagement /> : <StaffProfileView />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <AdminLayout activeSection={activeSection} onSectionChange={setActiveSection}>
      {renderContent()}
    </AdminLayout>
  );
};

export default Index;