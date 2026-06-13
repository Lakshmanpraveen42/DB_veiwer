import { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from './components/Sidebar';
import Explorer from './components/Explorer';
import DataTable from './components/DataTable';
import ConnectionModal from './components/ConnectionModal';
import ManageConnectionsModal from './components/ManageConnectionsModal';
import Auth from './components/Auth';
import { 
  ChevronRight, 
  ExternalLink, 
  Globe, 
  ShieldCheck, 
  Cpu,
  RefreshCw,
  Bell,
  LogOut,
  Database,
  Zap,
  ArrowLeft
} from 'lucide-react';

const API_BASE = `http://${window.location.hostname}:3001/api`;

function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [user, setUser] = useState<any>(JSON.parse(localStorage.getItem('user') || 'null'));
  
  const [activeTab, setActiveTab] = useState('query');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [postgresMetadata, setPostgresMetadata] = useState({});
  const [qdrantMetadata, setQdrantMetadata] = useState([]);
  const [currentView, setCurrentView] = useState({ type: '', title: '', schema: '', data: [] as any[] });
  const [connections, setConnections] = useState<any[]>([]);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Fetch connections from the backend on load
  useEffect(() => {
    if (!token) return;

    const fetchConnections = async () => {
      try {
        const res = await axios.get(`${API_BASE}/connections`);
        let savedConnections = res.data;

        // Deduplicate connections by type and host/url to prevent showing redundant grids
        const uniqueConnections = new Map();
        savedConnections.forEach((conn: any) => {
          const hostOrUrl = conn.config.host || conn.config.url || '';
          const normalizedHost = hostOrUrl.replace(/\/$/, '');
          const key = `${conn.type}-${normalizedHost}`;
          uniqueConnections.set(key, conn); // Keeps the latest one
        });
        savedConnections = Array.from(uniqueConnections.values());

        setConnections(savedConnections);
        
        // Re-fetch metadata for saved connections
        savedConnections.forEach(async (conn: any) => {
          try {
            const endpoint = conn.type === 'postgres' ? '/postgres/metadata' : '/qdrant/metadata';
            const metadataRes = await axios.post(`${API_BASE}${endpoint}`, { connectionId: conn.id });
            
            if (conn.type === 'postgres') {
              setPostgresMetadata(prev => ({ ...prev, ...metadataRes.data }));
            } else {
              setQdrantMetadata(prev => {
                const combined = [...prev, ...metadataRes.data];
                const map = new Map();
                combined.forEach(c => map.set(c.name, c));
                return Array.from(map.values()) as any;
              });
            }
          } catch (err) {
            console.error(`Failed to fetch metadata for connection ${conn.id}:`, err);
          }
        });
      } catch (err) {
        console.error('Failed to load connections:', err);
      }
    };
    
    fetchConnections();
  }, [token]);

  const handleLogin = (newToken: string, newUser: any) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setConnections([]);
    setPostgresMetadata({});
    setQdrantMetadata([]);
    setCurrentView({ type: '', title: '', schema: '', data: [] });
  };

  const handleConnect = async (type: 'postgres' | 'qdrant', config: any) => {
    try {
      // 1. Save connection to backend
      const connRes = await axios.post(`${API_BASE}/connections`, { type, config });
      const newConnection = connRes.data;
      
      // 2. Fetch metadata using connectionId
      const endpoint = type === 'postgres' ? '/postgres/metadata' : '/qdrant/metadata';
      const metadataRes = await axios.post(`${API_BASE}${endpoint}`, { connectionId: newConnection.id });
      
      if (type === 'postgres') {
        setPostgresMetadata(prev => ({ ...prev, ...metadataRes.data }));
      } else {
        setQdrantMetadata(prev => {
          const combined = [...prev, ...metadataRes.data];
          const map = new Map();
          combined.forEach(c => map.set(c.name, c));
          return Array.from(map.values()) as any;
        });
      }
      
      // Add to state if not already there (by id)
      setConnections(prev => {
        if (prev.find(c => c.id === newConnection.id)) return prev;
        return [...prev, newConnection];
      });
      setIsModalOpen(false);
    } catch (err: any) {
      alert(`Connection failed: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleSelectItem = async (type: 'postgres' | 'qdrant', schema: string, table: string) => {
    try {
      // Pick the most recently added connection of this type
      const conn = connections.filter(c => c.type === type).pop();
      if (!conn) {
        alert('No connection found for this type.');
        return;
      }

      const endpoint = type === 'postgres' ? '/postgres/data' : '/qdrant/data';
      const payload = type === 'postgres' 
        ? { connectionId: conn.id, schema, table }
        : { connectionId: conn.id, collection: table };

      const res = await axios.post(`${API_BASE}${endpoint}`, payload);
      setCurrentView({ 
        type, 
        title: table, 
        schema,
        data: type === 'qdrant' ? res.data.map((p: any) => ({ id: p.id, ...p.payload })) : res.data 
      });
    } catch (err: any) {
      alert(`Failed to fetch data: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDeleteConnection = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this connection?')) return;
    try {
      await axios.delete(`${API_BASE}/connections/${id}`);
      setConnections(prev => prev.filter(c => c.id !== id));
      // In a robust app we'd also purge their metadata from state, but simply refreshing works:
      window.location.reload();
    } catch (err: any) {
      alert(`Failed to delete connection: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleSaveRow = async (index: number, oldRow: any, newRow: any) => {
    try {
      const conn = connections.filter(c => c.type === currentView.type).pop();
      if (!conn) throw new Error('No connection found.');

      const endpoint = currentView.type === 'postgres' ? '/postgres/update' : '/qdrant/update';
      
      let payload;
      if (currentView.type === 'postgres') {
        payload = {
          connectionId: conn.id,
          schema: currentView.schema,
          table: currentView.title,
          oldRow,
          newRow
        };
      } else {
        const { id, ...qdrantPayload } = newRow;
        payload = {
          connectionId: conn.id,
          collection: currentView.title,
          id,
          payload: qdrantPayload
        };
      }

      await axios.post(`${API_BASE}${endpoint}`, payload);
      
      const newData = [...currentView.data];
      newData[index] = newRow;
      setCurrentView(prev => ({ ...prev, data: newData }));
    } catch (err: any) {
      throw new Error(err.response?.data?.error || err.message);
    }
  };

  if (!token) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen w-screen bg-zinc-950 text-zinc-200 overflow-hidden font-sans">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onAddConnection={() => setIsModalOpen(true)} 
        onManageConnections={() => setIsManageModalOpen(true)}
      />
      
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Enterprise Header */}
        <header className="h-14 border-b border-zinc-800/50 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-30 flex items-center px-6">
          <div className="flex items-center gap-4 text-sm font-medium">
            {activeTab === 'explorer' && currentView.title && (
              <button 
                onClick={() => setCurrentView({ type: '', title: '', schema: '', data: [] })}
                className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors bg-zinc-900/50 hover:bg-zinc-800 px-3 py-1.5 rounded-md border border-zinc-800"
              >
                <ArrowLeft size={14} />
                <span className="text-xs font-semibold uppercase tracking-wider">Back to Nodes</span>
              </button>
            )}
          </div>
          
          <div className="ml-auto flex items-center gap-5">
            <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              <RefreshCw size={10} className="animate-spin-slow" />
              LIVE
            </div>
            <div className="w-px h-4 bg-zinc-800" />
            <div className="flex items-center gap-4 text-zinc-400">
              <Bell size={18} className="hover:text-white cursor-pointer transition-colors" />
              <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-md">
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center text-[10px] font-bold text-white uppercase">
                  {user?.username?.substring(0, 2)}
                </div>
                <span className="text-xs font-semibold pr-2 border-r border-zinc-800">{user?.username}</span>
                <button onClick={handleLogout} className="text-zinc-500 hover:text-red-400 transition-colors" title="Log out">
                  <LogOut size={14} />
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 flex overflow-hidden">
          {activeTab === 'explorer' ? (
            <>
              {currentView.title ? (
                <>
                  <Explorer 
                    postgresData={currentView.type === 'postgres' ? postgresMetadata : {}} 
                    qdrantData={currentView.type === 'qdrant' ? qdrantMetadata : []}
                    onSelectItem={handleSelectItem}
                    onAddConnection={() => setIsModalOpen(true)}
                  />
                  <DataTable 
                    data={currentView.data} 
                    title={currentView.title} 
                    onSaveRow={handleSaveRow}
                  />
                </>
              ) : (
                <div className="flex-1 p-12 bg-[#0c0c0e] overflow-auto premium-scroll animate-fade-in flex flex-col items-center">
                  <div className="w-full max-w-6xl mt-8">
                    <div className="flex items-end justify-between mb-10">
                      <div>
                        <h2 className="text-3xl font-bold text-white mb-2 font-display tracking-tight">Active Data Nodes</h2>
                        <p className="text-zinc-500 text-sm">Select a connected database to initialize the data plane.</p>
                      </div>
                      <div className="flex items-center gap-2">
                         <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
                         <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{connections.length} Nodes Online</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {connections.length === 0 ? (
                        <div className="col-span-full p-12 border border-dashed border-zinc-800 rounded-2xl text-center bg-zinc-900/20 backdrop-blur-sm">
                          <div className="w-16 h-16 rounded-full bg-zinc-900 flex items-center justify-center mx-auto mb-4 border border-zinc-800">
                             <Database size={24} className="text-zinc-600" />
                          </div>
                          <p className="text-zinc-400 font-medium">No active infrastructure found.</p>
                          <p className="text-zinc-600 text-sm mt-2 mb-6">Initialize a connection to begin managing data.</p>
                          <button onClick={() => setIsModalOpen(true)} className="px-5 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-violet-500/20">
                             Add Connection +
                          </button>
                        </div>
                      ) : (
                        connections.map(conn => (
                          <div 
                            key={conn.id} 
                            onClick={() => {
                              if (conn.type === 'postgres') {
                                const schema = Object.keys(postgresMetadata)[0];
                                const table = schema ? Object.keys((postgresMetadata as any)[schema] || {})[0] : '';
                                if (table) handleSelectItem('postgres', schema, table);
                              } else {
                                const collection = (qdrantMetadata[0] as any)?.name;
                                if (collection) handleSelectItem('qdrant', '', collection);
                              }
                            }}
                            className="p-6 bg-zinc-900/50 backdrop-blur-md border border-zinc-800/80 rounded-2xl hover:border-violet-500/50 transition-all duration-300 group cursor-pointer hover:shadow-[0_0_30px_rgba(139,92,246,0.1)] hover:-translate-y-1"
                          >
                            <div className="flex items-center gap-4 mb-6">
                              <div className={`p-3 rounded-xl transition-colors duration-300 ${conn.type === 'postgres' ? 'bg-violet-500/10 text-violet-500 group-hover:bg-violet-500/20' : 'bg-orange-500/10 text-orange-500 group-hover:bg-orange-500/20'}`}>
                                {conn.type === 'postgres' ? <Database size={24} /> : <Zap size={24} />}
                              </div>
                              <div>
                                <h3 className="text-base font-bold text-white uppercase tracking-wider">{conn.type} Cluster</h3>
                                <p className="text-[10px] text-zinc-500 font-mono mt-1">Node ID: {conn.id}</p>
                              </div>
                            </div>
                            <div className="bg-zinc-950/80 rounded-xl p-4 mb-6 border border-zinc-800/50 group-hover:border-zinc-700/50 transition-colors">
                              <p className="text-xs text-zinc-400 font-mono break-all line-clamp-2">
                                {conn.config.host || conn.config.url || 'Hidden Details'}
                              </p>
                            </div>
                            <div className="flex justify-between items-center text-xs font-semibold pt-2 border-t border-zinc-800/50">
                              <span className="text-emerald-500 flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse"></div> 
                                Connected
                              </span>
                              <span className="text-zinc-600 group-hover:text-violet-400 transition-colors flex items-center gap-1">
                                Initialize Plane <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : activeTab === 'query' ? (
            <div className="flex-1 flex items-center justify-center bg-[#0c0c0e]">
              <div className="max-w-3xl w-full p-12 space-y-10 animate-fade-in">
                <div className="space-y-4">
                  <h1 className="text-5xl font-bold font-display tracking-tight text-white leading-tight">
                    Data Governance <br />
                    <span className="text-zinc-600">& Orchestration.</span>
                  </h1>
                  <p className="text-zinc-400 text-lg max-w-xl leading-relaxed">
                    Access and manage your distributed data lake across PostgreSQL instances 
                    and Qdrant vector databases from a single unified control plane.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  {[
                    { icon: Globe, label: 'Cloud Resources', value: 'Active', color: 'text-violet-500' },
                    { icon: ShieldCheck, label: 'Security Protocols', value: 'Encrypted', color: 'text-emerald-500' },
                    { icon: Cpu, label: 'Compute Nodes', value: '4 Ready', color: 'text-orange-500' },
                  ].map((stat) => (
                    <div key={stat.label} className="p-5 bg-zinc-900/50 backdrop-blur-md border border-white/5 rounded-xl space-y-3">
                      <stat.icon size={20} className={stat.color} />
                      <div>
                        <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">{stat.label}</p>
                        <p className="text-lg font-bold text-white mt-1">{stat.value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-4">
                  <button onClick={() => setIsModalOpen(true)} className="bg-violet-600 hover:bg-violet-500 text-white font-medium px-4 py-2 rounded-md transition-all duration-200 shadow-sm hover:shadow-violet-500/20 active:scale-[0.98] flex items-center gap-2">
                    Initialize Connection <ExternalLink size={14} />
                  </button>
                  <button className="px-5 py-2 rounded-md border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all font-medium text-sm">
                    View documentation
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-[#0c0c0e]">
              <p className="text-zinc-500 font-medium">This module is under construction.</p>
            </div>
          )}
        </main>
      </div>

      <ConnectionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onConnect={handleConnect}
      />

      <ManageConnectionsModal
        isOpen={isManageModalOpen}
        onClose={() => setIsManageModalOpen(false)}
        connections={connections}
        onDelete={handleDeleteConnection}
      />
    </div>
  );
}

export default App;

