import React from 'react';
import { 
  ChevronRight, 
  ChevronDown, 
  Table, 
  Database, 
  Search,
  Box,
  Hash,
  Layers,
  Server,
  Zap,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ExplorerProps {
  postgresData: any;
  qdrantData: any;
  onSelectItem: (type: 'postgres' | 'qdrant', schema: string, table: string) => void;
  onAddConnection: () => void;
}

const Explorer: React.FC<ExplorerProps> = ({ postgresData, qdrantData, onSelectItem, onAddConnection }) => {
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({
    'pg-root': true,
    'qd-root': true
  });

  const toggle = (key: string) => {
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 border-r border-zinc-800/50 w-72">
      <div className="p-4 border-b border-zinc-800/50 flex items-center gap-2 bg-zinc-900/30">
        <Filter size={14} className="text-zinc-500" />
        <input 
          placeholder="Filter resources..." 
          className="bg-transparent border-none p-0 text-xs w-full focus:ring-0 text-zinc-300 placeholder:text-zinc-600"
        />
      </div>

      <div className="flex-1 overflow-y-auto premium-scroll p-3 space-y-1">
        {/* PostgreSQL Section */}
        {Object.keys(postgresData).length > 0 && (
          <div className="mb-6">
            <div 
              onClick={() => toggle('pg-root')}
              className="flex items-center gap-2 px-3 py-2 text-zinc-500 hover:text-white cursor-pointer group"
            >
              <div className="p-1 rounded bg-violet-500/10 text-violet-500 group-hover:bg-violet-500/20 transition-colors">
                <Database size={12} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-[0.1em]">PostgreSQL Cluster</span>
              <div className="ml-auto">
                {expanded['pg-root'] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </div>
            </div>
            
            <AnimatePresence>
              {expanded['pg-root'] && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="ml-3 mt-1 border-l border-zinc-800/50 space-y-0.5"
                >
                  {Object.entries(postgresData).map(([schema, tables]: [string, any]) => (
                    <div key={schema}>
                      <div 
                        onClick={() => toggle(`pg-${schema}`)}
                        className="flex items-center gap-2 px-3 py-1.5 text-zinc-400 hover:text-white cursor-pointer rounded-md hover:bg-zinc-900/50 transition-colors"
                      >
                        {expanded[`pg-${schema}`] ? <ChevronDown size={12} className="text-zinc-600" /> : <ChevronRight size={12} className="text-zinc-600" />}
                        <Layers size={14} className="text-zinc-500" />
                        <span className="text-xs font-medium">{schema}</span>
                      </div>
                      
                      {expanded[`pg-${schema}`] && (
                        <div className="ml-5 border-l border-zinc-800/50 mt-0.5 space-y-0.5">
                          {Object.entries(tables).map(([tableName, columns]: [string, any]) => (
                            <div key={tableName}>
                              <div 
                                onClick={() => {
                                  toggle(`pg-${schema}-${tableName}`);
                                  onSelectItem('postgres', schema, tableName);
                                }}
                                className="flex items-center gap-2 px-4 py-1.5 text-zinc-500 hover:text-white cursor-pointer rounded-md hover:bg-zinc-800/40 transition-colors"
                              >
                                <Table size={13} className="text-zinc-600" />
                                <span className="text-xs">{tableName}</span>
                              </div>
                              
                              {expanded[`pg-${schema}-${tableName}`] && (
                                <div className="ml-8 space-y-0.5 py-1">
                                  {columns.map((col: any) => (
                                    <div key={col.name} className="flex items-center gap-2 px-2 py-0.5 text-[10px] text-zinc-600">
                                      <Hash size={10} className="text-zinc-700" />
                                      <span className="truncate">{col.name}</span>
                                      <span className="text-[9px] text-zinc-800 font-mono">[{col.type}]</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Qdrant Section */}
        {qdrantData.length > 0 && (
          <div className="mb-6">
            <div 
              onClick={() => toggle('qd-root')}
              className="flex items-center gap-2 px-3 py-2 text-zinc-500 hover:text-white cursor-pointer group"
            >
              <div className="p-1 rounded bg-violet-500/10 text-violet-500 group-hover:bg-violet-500/20 transition-colors">
                <Zap size={12} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-[0.1em]">Vector Infrastructure</span>
              <div className="ml-auto">
                {expanded['qd-root'] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </div>
            </div>
            
            <AnimatePresence>
              {expanded['qd-root'] && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="ml-3 mt-1 border-l border-zinc-800/50 space-y-0.5"
                >
                  {qdrantData.map((collection: any) => (
                    <div 
                      key={collection.name}
                      onClick={() => onSelectItem('qdrant', '', collection.name)}
                      className="flex items-center gap-2 px-4 py-1.5 text-zinc-400 hover:text-white cursor-pointer rounded-md hover:bg-zinc-900/50 transition-colors"
                    >
                      <Layers size={14} className="text-violet-500/50" />
                      <span className="text-xs font-medium">{collection.name}</span>
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500/50" />
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {Object.keys(postgresData).length === 0 && qdrantData.length === 0 && (
          <div className="p-6 text-center space-y-4 mt-8">
            <div className="w-12 h-12 bg-orange-600/10 rounded-full flex items-center justify-center mx-auto border border-orange-500/20">
              <Database size={24} className="text-orange-500" />
            </div>
            <p className="text-xs font-medium text-zinc-400 leading-relaxed">
              No databases connected yet.
            </p>
            <button 
              onClick={onAddConnection}
              className="mt-4 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-md text-sm font-semibold transition-all w-full flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
            >
              <Database size={14} /> Connect to DB +
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Explorer;
