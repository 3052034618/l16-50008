import { FolderKanban, Plus, MoreHorizontal, Clock } from 'lucide-react';
import { useTheme } from '@/providers/ThemeProvider';

const mockProjects = [
  { id: '1', name: 'Website Redesign', status: 'Active', tasks: 24, updated: '2 hours ago', color: '#3b82f6' },
  { id: '2', name: 'Mobile App v2', status: 'Active', tasks: 47, updated: 'Yesterday', color: '#8b5cf6' },
  { id: '3', name: 'Marketing Campaign Q2', status: 'Planning', tasks: 12, updated: '3 days ago', color: '#f59e0b' },
  { id: '4', name: 'Customer Portal', status: 'Active', tasks: 38, updated: '5 hours ago', color: '#10b981' },
  { id: '5', name: 'API Integration', status: 'On Hold', tasks: 8, updated: '1 week ago', color: '#ef4444' },
  { id: '6', name: 'Database Migration', status: 'Completed', tasks: 15, updated: '2 weeks ago', color: '#64748b' },
];

export default function ProjectsPage() {
  const { theme } = useTheme();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">Projects</h1>
          <p className="text-text-secondary">Manage and organize your workspace projects</p>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          New Project
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {mockProjects.map((project) => (
          <div
            key={project.id}
            className="card hover:shadow-md transition-shadow cursor-pointer group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${project.color}15`, color: project.color }}
                >
                  <FolderKanban size={24} />
                </div>
                <div>
                  <h3 className="font-semibold text-text-primary group-hover:text-primary transition-colors">
                    {project.name}
                  </h3>
                  <p
                    className="text-xs font-medium px-2 py-0.5 rounded-full inline-block mt-1"
                    style={{
                      backgroundColor: `${project.color}15`,
                      color: project.color,
                    }}
                  >
                    {project.status}
                  </p>
                </div>
              </div>
              <button className="p-1 text-text-secondary hover:text-text-primary hover:bg-gray-100 rounded opacity-0 group-hover:opacity-100 transition-all">
                <MoreHorizontal size={18} />
              </button>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <div className="flex items-center gap-1 text-sm text-text-secondary">
                <FolderKanban size={14} />
                {project.tasks} tasks
              </div>
              <div className="flex items-center gap-1 text-xs text-text-secondary">
                <Clock size={12} />
                {project.updated}
              </div>
            </div>
          </div>
        ))}

        <div className="card border-dashed border-2 border-gray-200 flex items-center justify-center min-h-[200px] cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all">
          <div className="text-center text-text-secondary">
            <Plus size={32} className="mx-auto mb-2" />
            <p className="text-sm font-medium">Create New Project</p>
          </div>
        </div>
      </div>
    </div>
  );
}
