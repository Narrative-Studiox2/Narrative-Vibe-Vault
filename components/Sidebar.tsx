
import React, { useState } from 'react';
import { Folder as FolderIcon, Plus, LayoutGrid, Trash, Archive, X, Pencil, Check } from 'lucide-react';
import { Folder } from '../types';

interface SidebarProps {
  folders: Folder[];
  activeFolderId: string | 'all';
  onSelectFolder: (id: string | 'all') => void;
  onCreateFolder: (name: string) => void;
  onRenameFolder: (id: string, newName: string) => void;
  onDeleteFolder: (id: string) => void;
  onClose?: () => void;
  className?: string;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  folders, 
  activeFolderId, 
  onSelectFolder, 
  onCreateFolder, 
  onRenameFolder,
  onDeleteFolder,
  onClose,
  className 
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  
  // Renaming State
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      onCreateFolder(newFolderName.trim());
      setNewFolderName('');
      setIsCreating(false);
    }
  };

  const startEditing = (e: React.MouseEvent, folder: Folder) => {
    e.stopPropagation();
    setEditingFolderId(folder.id);
    setEditName(folder.name);
  };

  const saveEditing = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    // Safety check to ensure we only save if we are actually editing
    if (!editingFolderId) return;

    if (editName.trim()) {
      onRenameFolder(editingFolderId, editName.trim());
    }
    // Clean up immediately
    setEditingFolderId(null);
    setEditName('');
  };

  return (
    <div className={`bg-white border-r border-slate-200 h-full flex flex-col shadow-xl md:shadow-none ${className}`}>
      {/* Brand */}
      <div className="p-6 border-b border-slate-100 flex justify-between items-center">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                <Archive size={18} />
            </div>
            Vibe Vault
        </h1>
        {onClose && (
            <button 
                onClick={onClose} 
                className="md:hidden p-2 -mr-2 text-slate-400 hover:text-slate-600 active:bg-slate-100 rounded-full"
            >
                <X size={20} />
            </button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1 no-scrollbar">
        <button
            onClick={() => onSelectFolder('all')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                activeFolderId === 'all' 
                ? 'bg-slate-100 text-slate-900' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
        >
            <LayoutGrid size={18} />
            All Links
        </button>

        <div className="pt-6 pb-2 px-3">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Folders</p>
        </div>

        {folders.map(folder => (
            <div 
                key={folder.id}
                className={`group flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                    activeFolderId === folder.id 
                    ? 'bg-indigo-50 text-primary' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
                onClick={() => {
                    if (editingFolderId !== folder.id) onSelectFolder(folder.id);
                }}
            >
                {editingFolderId === folder.id ? (
                    <form onSubmit={saveEditing} className="flex-1 flex items-center gap-2" onClick={e => e.stopPropagation()}>
                        <input 
                            autoFocus
                            type="text" 
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onBlur={() => saveEditing()}
                            className="flex-1 min-w-0 px-2 py-1 text-sm border border-indigo-300 rounded focus:ring-1 focus:ring-primary focus:outline-none bg-white text-slate-900"
                        />
                        <button type="submit" className="p-1 text-green-600 hover:bg-green-50 rounded">
                            <Check size={16} />
                        </button>
                    </form>
                ) : (
                    <>
                        <div className="flex items-center gap-3 truncate">
                            <FolderIcon size={18} className={activeFolderId === folder.id ? 'fill-indigo-200 text-primary' : 'text-slate-400'} />
                            <span className="truncate">{folder.name}</span>
                        </div>
                        {/* Actions */}
                        <div className="flex items-center gap-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                             <button 
                                type="button"
                                onClick={(e) => startEditing(e, folder)}
                                className="p-1.5 hover:bg-slate-200 hover:text-slate-700 rounded text-slate-400 transition-all"
                            >
                                <Pencil size={14} />
                            </button>
                            <button 
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onDeleteFolder(folder.id); }}
                                className="p-1.5 hover:bg-red-50 hover:text-red-500 rounded text-slate-400 transition-all"
                            >
                                <Trash size={14} />
                            </button>
                        </div>
                    </>
                )}
            </div>
        ))}

        {isCreating ? (
            <form onSubmit={handleCreateSubmit} className="mt-2 px-1">
                <input 
                    autoFocus
                    type="text" 
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onBlur={() => setIsCreating(false)}
                    placeholder="Folder name..."
                    className="w-full px-3 py-3 text-sm border border-indigo-200 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none bg-white text-slate-900"
                />
            </form>
        ) : (
            <button 
                onClick={() => setIsCreating(true)}
                className="w-full flex items-center gap-2 px-3 py-3 mt-2 text-sm text-slate-400 hover:text-primary transition-colors"
            >
                <Plus size={16} />
                New Folder
            </button>
        )}
      </div>

      <div className="p-4 border-t border-slate-100 safe-area-bottom">
         <div className="text-xs text-slate-400 text-center">
            Local Storage • v1.4
         </div>
      </div>
    </div>
  );
};

export default Sidebar;
