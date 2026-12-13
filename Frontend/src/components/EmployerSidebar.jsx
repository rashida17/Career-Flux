import Sidebar from "./design/Sidebar";

export default function EmployerSidebar({
  navigationItems = [],
  activeTab,
  onNavigate,
  user,
  isOpen = false,
  onClose,
  className = "",
}) {
  return (
    <Sidebar
      navigationItems={navigationItems}
      activeTab={activeTab}
      onNavigate={onNavigate}
      workspaceLabel="Employer Workspace"
      user={user}
      isOpen={isOpen}
      onClose={onClose}
      className={className}
    />
  );
}