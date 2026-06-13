import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Server, Database, Shield, Link2, Zap, Settings2 } from 'lucide-react';

interface ConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnect: (type: 'postgres' | 'qdrant', config: any) => void;
}

const ConnectionModal: React.FC<ConnectionModalProps> = ({ isOpen, onClose, onConnect }) => {
  const [dbType, setDbType] = useState<'postgres' | 'qdrant'>('postgres');
  const [config, setConfig] = useState({
    connectionString: '',
    host: 'localhost',
    port: '5432',
    user: 'postgres',
    password: '',
    database: 'postgres',
    apiKey: '',
    url: 'http://localhost:6333',
  });
  const [pgInputType, setPgInputType] = useState<'standard' | 'url'>('url');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let pgConfig = {};
    if (dbType === 'postgres') {
      if (pgInputType === 'url') {
        pgConfig = { connectionString: config.connectionString };
      } else {
        pgConfig = {
          host: config.host,
          port: parseInt(config.port),
          user: config.user,
          password: config.password,
          database: config.database,
        };
      }
    }
    
    onConnect(dbType, dbType === 'postgres' ? pgConfig : {
      url: config.url,
      apiKey: config.apiKey,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
          />
          
          <motion.div 
            initial={{ scale: 0.98, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.98, opacity: 0, y: 10 }}
            className="relative w-full max-w-xl bg-zinc-950 rounded-2xl shadow-2xl border border-zinc-800 overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-8 py-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-500 border border-blue-500/20">
                  <Settings2 size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-bold font-display text-white">Source Integration</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">Initialize a new data asset connection</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-500 transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto premium-scroll p-8">
              <div className="flex p-1.5 gap-1.5 bg-zinc-900 m-0 rounded-xl border border-zinc-800 mb-8">
                <button
                  onClick={() => setDbType('postgres')}
                  className={`flex-1 flex items-center justify-center gap-2.5 py-2.5 rounded-lg transition-all font-semibold text-sm ${
                    dbType === 'postgres' ? 'bg-zinc-800 text-white border border-zinc-700 shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <Database size={16} />
                  PostgreSQL
                </button>
                <button
                  onClick={() => setDbType('qdrant')}
                  className={`flex-1 flex items-center justify-center gap-2.5 py-2.5 rounded-lg transition-all font-semibold text-sm ${
                    dbType === 'qdrant' ? 'bg-zinc-800 text-white border border-zinc-700 shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <Zap size={16} />
                  Qdrant Engine
                </button>
              </div>

              <form id="connection-form" onSubmit={handleSubmit} className="space-y-6">
                {dbType === 'postgres' ? (
                  <div className="space-y-6">
                    <div className="flex gap-4 mb-4">
                      <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
                        <input 
                          type="radio" 
                          checked={pgInputType === 'url'} 
                          onChange={() => setPgInputType('url')}
                          className="accent-blue-500"
                        />
                        Connection URL
                      </label>
                      <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
                        <input 
                          type="radio" 
                          checked={pgInputType === 'standard'} 
                          onChange={() => setPgInputType('standard')}
                          className="accent-blue-500"
                        />
                        Standard Parameters
                      </label>
                    </div>

                    {pgInputType === 'url' ? (
                      <div className="space-y-2">
                        <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest px-1">PostgreSQL Connection String</label>
                        <input 
                          className="w-full bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm"
                          value={config.connectionString} 
                          placeholder="postgresql://user:password@host:port/database"
                          onChange={e => setConfig({...config, connectionString: e.target.value})}
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                        <div className="space-y-2 col-span-2">
                          <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest px-1">Network Host</label>
                          <input 
                            className="w-full bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm"
                            value={config.host} 
                            onChange={e => setConfig({...config, host: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest px-1">Port</label>
                          <input 
                            className="w-full bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm"
                            value={config.port} 
                            onChange={e => setConfig({...config, port: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest px-1">Database</label>
                          <input 
                            className="w-full bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm"
                            value={config.database} 
                            onChange={e => setConfig({...config, database: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest px-1">Credential [UID]</label>
                          <input 
                            className="w-full bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm"
                            value={config.user} 
                            onChange={e => setConfig({...config, user: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest px-1">Secret Key [PWD]</label>
                          <input 
                            type="password"
                            className="w-full bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm"
                            value={config.password} 
                            onChange={e => setConfig({...config, password: e.target.value})}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest px-1">Cluster URL</label>
                      <input 
                        className="w-full bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm"
                        value={config.url} 
                        placeholder="http://localhost:6333"
                        onChange={e => setConfig({...config, url: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest px-1">Access Token</label>
                      <input 
                        type="password"
                        className="w-full bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm"
                        value={config.apiKey} 
                        placeholder="Optional secure token"
                        onChange={e => setConfig({...config, apiKey: e.target.value})}
                      />
                    </div>
                  </div>
                )}
              </form>
            </div>

            <div className="px-8 py-6 border-t border-zinc-800 bg-zinc-900/30 flex items-center justify-between">
              <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-widest max-w-[200px]">
                Connections are encrypted and stored for this session only.
              </p>
              <div className="flex gap-3">
                <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all font-semibold text-sm">
                  Cancel
                </button>
                <button 
                  form="connection-form"
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-8 py-2.5 rounded-xl shadow-lg shadow-blue-500/20 transition-all active:scale-[0.98] text-sm"
                >
                  Verify & Map Asset
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ConnectionModal;
