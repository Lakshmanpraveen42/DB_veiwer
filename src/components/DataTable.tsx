import React from 'react';
import * as XLSX from 'xlsx';
import { motion } from 'framer-motion';
import { 
  Download, 
  Filter, 
  RefreshCcw, 
  MoreVertical, 
  ArrowUpDown, 
  FileJson,
  Layout,
  Table,
  X
} from 'lucide-react';

interface DataTableProps {
  data: any[];
  title: string;
  onSaveRow?: (index: number, oldRow: any, newRow: any) => Promise<void>;
}

const DataTable: React.FC<DataTableProps> = ({ data, title, onSaveRow }) => {
  const [editingRowIndex, setEditingRowIndex] = React.useState<number | null>(null);
  const [editFormData, setEditFormData] = React.useState<any>({});
  const [isSaving, setIsSaving] = React.useState(false);
  const [cellModalData, setCellModalData] = React.useState<{ header: string, value: string } | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-zinc-600 bg-[#0c0c0e]">
        <div className="w-20 h-20 rounded-2xl bg-zinc-900/50 flex items-center justify-center border border-zinc-800/50 mb-6">
          <Layout size={32} className="opacity-20" />
        </div>
        <p className="text-sm font-semibold tracking-wide uppercase opacity-40">Null Data Plane</p>
        <p className="text-xs mt-2 opacity-30">Select a valid asset from the explorer to initialize stream.</p>
      </div>
    );
  }

  const headers = Object.keys(data[0]);

  const handleExport = () => {
    if (!data || data.length === 0) return;
    
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data");
    
    XLSX.writeFile(workbook, `${title || 'export'}.xlsx`);
  };

  const startEditing = (index: number, row: any) => {
    setEditingRowIndex(index);
    setEditFormData({ ...row });
  };

  const cancelEditing = () => {
    setEditingRowIndex(null);
    setEditFormData({});
  };

  const handleSave = async (index: number, oldRow: any) => {
    if (!onSaveRow) return;
    setIsSaving(true);
    try {
      await onSaveRow(index, oldRow, editFormData);
      setEditingRowIndex(null);
    } catch (err: any) {
      console.error(err);
      alert(`Save failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0c0c0e] overflow-hidden">
      <div className="h-14 px-6 border-b border-zinc-800/50 flex items-center justify-between bg-zinc-950/50 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Table size={16} className="text-zinc-500" />
            <h2 className="text-sm font-bold text-zinc-100">{title}</h2>
          </div>
          <div className="h-4 w-px bg-zinc-800" />
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Rows:</span>
            <span className="text-[11px] font-mono font-bold text-blue-500 bg-blue-500/10 px-1.5 py-0.5 rounded leading-none">
              {data.length.toLocaleString()}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button className="p-2 hover:bg-zinc-800 rounded text-zinc-400 transition-colors">
            <RefreshCcw size={14} />
          </button>
          <button className="p-2 hover:bg-zinc-800 rounded text-zinc-400 transition-colors">
            <Filter size={14} />
          </button>
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded text-xs font-semibold transition-all"
          >
            <Download size={14} /> Export
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto premium-scroll">
        <table className="w-full text-left border-collapse min-w-max border-spacing-0">
          <thead className="sticky top-0 z-10 bg-zinc-950/90 backdrop-blur-md">
            <tr className="border-b border-zinc-800">
              {headers.map((header) => (
                <th key={header} className="px-6 py-4 text-[11px] font-mono font-bold text-zinc-400 uppercase tracking-wider group cursor-pointer hover:bg-zinc-900/50">
                  <div className="flex items-center gap-2">
                    {header}
                    <ArrowUpDown size={10} className="opacity-0 group-hover:opacity-100 transition-opacity text-zinc-600" />
                  </div>
                </th>
              ))}
              <th className="px-6 py-4 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900 font-mono text-[13px]">
            {data.map((row, i) => {
              const isEditing = editingRowIndex === i;
              return (
              <motion.tr 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.005 }}
                key={i} 
                className="hover:bg-violet-500/10 group transition-colors"
              >
                {headers.map((header) => (
                  <td key={header} className="px-6 py-3.5 text-zinc-300">
                    {isEditing ? (
                      <textarea
                        value={typeof editFormData[header] === 'object' ? JSON.stringify(editFormData[header], null, 2) : editFormData[header] || ''}
                        onChange={(e) => {
                          let val: any = e.target.value;
                          if (typeof row[header] === 'object') {
                            try { val = JSON.parse(val); } catch (e) { /* ignore */ }
                          }
                          setEditFormData({ ...editFormData, [header]: val });
                        }}
                        className="bg-zinc-900 border border-zinc-700 text-white px-2 py-1.5 rounded w-full focus:outline-none focus:border-blue-500 min-h-[40px] text-xs font-mono premium-scroll resize-y"
                        rows={typeof editFormData[header] === 'object' ? 4 : 1}
                      />
                    ) : (
                      typeof row[header] === 'object' 
                        ? (
                          <div 
                            onClick={() => setCellModalData({ header, value: JSON.stringify(row[header], null, 2) })}
                            className="flex items-center gap-2 text-violet-400 bg-violet-500/5 px-2 py-1 rounded border border-violet-500/10 w-fit font-mono text-[11px] cursor-pointer hover:bg-violet-500/10 transition-colors"
                          >
                            <FileJson size={12} />
                            <span className="truncate max-w-[200px]">{JSON.stringify(row[header])}</span>
                          </div>
                        ) 
                        : (
                          <span 
                            onClick={() => setCellModalData({ header, value: String(row[header]) })}
                            className="truncate max-w-[300px] block cursor-pointer hover:text-white transition-colors"
                          >
                            {String(row[header])}
                          </span>
                        )
                    )}
                  </td>
                ))}
                <td className="px-6 py-3.5 text-right whitespace-nowrap">
                  {isEditing ? (
                    <div className="flex gap-2 justify-end">
                      <button 
                        onClick={() => handleSave(i, row)} 
                        disabled={isSaving}
                        className="text-emerald-500 hover:text-emerald-400 text-xs font-bold"
                      >
                        {isSaving ? '...' : 'SAVE'}
                      </button>
                      <button 
                        onClick={cancelEditing} 
                        disabled={isSaving}
                        className="text-zinc-500 hover:text-zinc-400 text-xs font-bold"
                      >
                        CANCEL
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => startEditing(i, row)}
                      className="p-1 hover:bg-zinc-800 rounded text-zinc-600 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                    >
                      EDIT
                    </button>
                  )}
                </td>
              </motion.tr>
            )})}
          </tbody>
        </table>
      </div>

      {cellModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setCellModalData(null)} />
          <div className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl p-6 flex flex-col max-h-full animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">{cellModalData.header} <span className="text-white">DATA</span></h3>
              <button onClick={() => setCellModalData(null)} className="text-zinc-500 hover:text-white p-1 rounded hover:bg-zinc-800"><X size={18} /></button>
            </div>
            <textarea 
              readOnly 
              value={cellModalData.value} 
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg p-4 text-xs font-mono text-zinc-300 focus:outline-none min-h-[300px] premium-scroll resize-none"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default DataTable;
