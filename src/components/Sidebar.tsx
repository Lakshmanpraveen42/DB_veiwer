import React from 'react';
import { 
  Database, 
  Layers, 
  Settings, 
  Plus, 
  Server,
  Zap,
  LayoutGrid,
  Search,
  BookOpen,
  Box
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onAddConnection: () => void;
  onManageConnections: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, onAddConnection, onManageConnections }) => {
  const sections = [
    {
      title: 'Primary',
      items: [
        { id: 'query', icon: Search, label: 'SQL Workspace' },
        { id: 'explorer', icon: Box, label: 'Data Explorer' },
      ]
    }
  ];

  return (
    <div className="w-64 border-r border-zinc-800/50 bg-zinc-950 flex flex-col">
      <div className="p-6 pb-2 flex items-center gap-3">
        <div className="w-7 h-7 bg-violet-600 rounded flex items-center justify-center">
          <Database size={16} className="text-white" />
        </div>
        <span className="font-semibold text-lg tracking-tight text-white font-display">DBView</span>
      </div>

      <div className="mt-4 px-4 space-y-6 flex-1 overflow-y-auto premium-scroll">
        {sections.map((section) => (
          <div key={section.title} className="space-y-1">
            <h3 className="px-3 text-[10px] font-bold text-zinc-500 uppercase tracking-[0.15em] mb-2">
              {section.title}
            </h3>
            {section.items.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-150",
                  activeTab === item.id 
                    ? "bg-violet-600/10 text-violet-400 border border-violet-500/20 shadow-[inset_0_1px_0_0_rgba(139,92,246,0.1)]" 
                    : "text-zinc-400 hover:bg-zinc-800/50 hover:text-white"
                )}
              >
                <item.icon size={16} />
                <span className="text-sm font-medium">{item.label}</span>
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-zinc-800/50 space-y-3">
        <button 
          onClick={onAddConnection}
          className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 py-2 rounded-md text-sm font-medium border border-zinc-700/50 transition-all shadow-sm active:scale-[0.98]"
        >
          <Plus size={16} />
          <span>Add connection</span>
        </button>

        <button 
          onClick={onManageConnections}
          className="w-full flex items-center justify-center gap-2 bg-transparent hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 py-2 rounded-md text-xs font-medium border border-transparent hover:border-zinc-800 transition-all"
        >
          <Settings size={14} />
          <span>Manage connections</span>
        </button>
        
        <div className="flex items-center gap-2 px-3 py-2 bg-zinc-900/50 rounded-md border border-zinc-800/50 mt-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
          <span className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">Local node active</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
