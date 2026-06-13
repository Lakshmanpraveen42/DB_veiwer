import React from 'react';
import { X, Trash2, Database, Zap } from 'lucide-react';

interface ManageConnectionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  connections: any[];
  onDelete: (id: number) => Promise<void>;
}

const ManageConnectionsModal: React.FC<ManageConnectionsModalProps> = ({ isOpen, onClose, connections, onDelete }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl p-6 animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Manage Connections</h2>
          <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded-md text-zinc-400 transition-colors">
            <X size={18} />
          </button>
        </div>
        
        <div className="space-y-3 max-h-[300px] overflow-y-auto premium-scroll">
          {connections.length === 0 ? (
            <p className="text-sm text-zinc-500 text-center py-4">No connections found.</p>
          ) : (
            connections.map(conn => (
              <div key={conn.id} className="flex items-center justify-between p-3 rounded-lg border border-zinc-800 bg-zinc-900/50">
                <div className="flex items-center gap-3">
                  {conn.type === 'postgres' ? (
                    <div className="p-2 bg-blue-500/10 text-blue-500 rounded-md">
                      <Database size={16} />
                    </div>
                  ) : (
                    <div className="p-2 bg-violet-500/10 text-violet-500 rounded-md">
                      <Zap size={16} />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-zinc-200 capitalize">{conn.type} Cluster</p>
                    <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                      {conn.config?.host || conn.config?.url || 'Connection details hidden'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onDelete(conn.id)}
                  className="p-2 hover:bg-red-500/10 text-zinc-500 hover:text-red-500 rounded-md transition-colors"
                  title="Delete connection"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageConnectionsModal;
