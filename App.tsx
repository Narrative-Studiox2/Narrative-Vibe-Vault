
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Search, LayoutGrid, List, Menu, Sparkles, Image as ImageIcon, Loader2, X, Home, ChevronRight } from 'lucide-react';
import Sidebar from './components/Sidebar';
import LinkCard from './components/LinkCard';
import AddModal from './components/AddModal';
import AIChatModal from './components/AIChatModal';
import { Folder, LinkItem, FilterState, ViewMode } from './types';
import { getFolders, saveFolders, getLinks, saveLinks } from './services/storageService';
import { generateFolderImage } from './services/geminiService';
import { TONE_TAGS, GENRE_TAGS } from './constants';

const App: React.FC = () => {
  // State - Initialize from storage
  // We read directly from storage on initialization to ensure we have the latest data
  const [folders, setFolders] = useState<Folder[]>(() => getFolders());
  const [links, setLinks] = useState<LinkItem[]>(() => getLinks());
  
  const [activeFolderId, setActiveFolderId] = useState<string | 'all'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [droppedUrl, setDroppedUrl] = useState('');
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);

  // Image Generation State
  const [genPrompt, setGenPrompt] = useState('');
  const [genSize, setGenSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  
  // Filters
  const [filter, setFilter] = useState<FilterState>({
    platform: 'All',
    tone: 'All',
    genre: 'All',
    searchQuery: '',
  });

  // PERSISTENCE HELPERS
  // These replace the useEffect approach to guarantee immediate saving
  const updateFolders = (newFolders: Folder[]) => {
    setFolders(newFolders);
    saveFolders(newFolders);
  };

  const updateLinks = (newLinks: LinkItem[]) => {
    setLinks(newLinks);
    saveLinks(newLinks);
  };

  // Derived State (Filtering)
  const filteredLinks = useMemo(() => {
    return links
      .filter(link => {
        // Multi-folder check: does this link belong to the active folder?
        const matchesFolder = activeFolderId === 'all' || link.folderIds.includes(activeFolderId);
        
        const matchesPlatform = filter.platform === 'All' || link.platform === filter.platform;
        const matchesTone = filter.tone === 'All' || link.toneTags.includes(filter.tone);
        const matchesGenre = filter.genre === 'All' || link.genreTags.includes(filter.genre);
        const matchesSearch = filter.searchQuery === '' || 
          link.title.toLowerCase().includes(filter.searchQuery.toLowerCase()) || 
          link.url.toLowerCase().includes(filter.searchQuery.toLowerCase());
        
        return matchesFolder && matchesPlatform && matchesTone && matchesGenre && matchesSearch;
      })
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt);
  }, [links, activeFolderId, filter]);

  // Handlers with Explicit Persistence
  const handleCreateFolder = (name: string) => {
    const newFolder: Folder = {
      id: crypto.randomUUID(),
      name,
      createdAt: Date.now(),
      order: folders.length,
    };
    const newFolderList = [...folders, newFolder];
    updateFolders(newFolderList);
  };

  const handleRenameFolder = (id: string, newName: string) => {
    const newFolderList = folders.map(f => f.id === id ? { ...f, name: newName } : f);
    updateFolders(newFolderList);
  };

  const handleDeleteFolder = (id: string) => {
    // 1. Update Folders
    const newFolderList = folders.filter(f => f.id !== id);
    updateFolders(newFolderList);

    // 2. Update Links (remove folder reference only)
    // We do NOT delete the link, we just remove it from this specific folder
    // This ensures "links stay until actually deleted" (from the app)
    const newLinkList = links.map(l => ({
        ...l,
        folderIds: l.folderIds.filter(fid => fid !== id)
    }));
    updateLinks(newLinkList);

    // 3. Reset view if needed
    if (activeFolderId === id) setActiveFolderId('all');
  };

  const handleSaveLink = (linkData: Omit<LinkItem, 'id' | 'createdAt' | 'pinned'>) => {
    let newLinkList: LinkItem[];
    
    if (editingLink) {
      // Update existing
      newLinkList = links.map(l => l.id === editingLink.id ? { 
        ...l, 
        ...linkData, 
        id: editingLink.id,
        createdAt: editingLink.createdAt,
        pinned: editingLink.pinned 
      } : l);
      setEditingLink(null);
    } else {
      // Create new
      const newLink: LinkItem = {
        ...linkData,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        pinned: false,
      };
      newLinkList = [newLink, ...links];
    }
    
    updateLinks(newLinkList);
    setDroppedUrl('');
  };

  const handleDeleteLink = (id: string) => {
    const newLinkList = links.filter(l => l.id !== id);
    updateLinks(newLinkList);
  };

  const handlePinLink = (id: string) => {
    const newLinkList = links.map(l => l.id === id ? { ...l, pinned: !l.pinned } : l);
    updateLinks(newLinkList);
  };

  // Clear generated image when switching folders
  useEffect(() => {
    setGeneratedImage(null);
    setGenPrompt('');
  }, [activeFolderId]);

  const handleEditLink = (link: LinkItem) => {
    setEditingLink(link);
    setDroppedUrl('');
    setIsAddModalOpen(true);
  };

  const handleGenerateImage = async () => {
    if(!genPrompt) return;
    setIsGeneratingImg(true);
    setGeneratedImage(null);
    try {
        const folderLinks = links.filter(l => l.folderIds.includes(activeFolderId as string));
        const img = await generateFolderImage(genPrompt, folderLinks, genSize);
        setGeneratedImage(img);
    } catch (e) {
        alert("Failed to generate image. Ensure you have selected a paid API key for Nano Banana Pro.");
    } finally {
        setIsGeneratingImg(false);
    }
  };

  const openAddModal = () => {
    setEditingLink(null);
    setDroppedUrl('');
    setIsAddModalOpen(true);
  };

  // Drag and Drop Zone Logic for the main area
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const url = e.dataTransfer.getData('text/plain');
    if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      setDroppedUrl(url);
      setEditingLink(null);
      setIsAddModalOpen(true);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
     // Only trigger if not typing in an input
     const target = e.target as HTMLElement;
     if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

     const text = e.clipboardData.getData('text');
     if (text && (text.startsWith('http://') || text.startsWith('https://'))) {
         setDroppedUrl(text);
         setEditingLink(null);
         setIsAddModalOpen(true);
     }
  };

  return (
    <div 
        className="flex h-screen bg-subtle text-slate-900 font-sans overflow-hidden" 
        onPaste={handlePaste}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
    >
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden backdrop-blur-sm transition-opacity" onClick={() => setIsMobileMenuOpen(false)} />
      )}
      
      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-72 transform transition-transform duration-300 md:relative md:w-64 md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar 
          folders={folders}
          activeFolderId={activeFolderId}
          onSelectFolder={(id) => { setActiveFolderId(id); setIsMobileMenuOpen(false); }}
          onCreateFolder={handleCreateFolder}
          onRenameFolder={handleRenameFolder}
          onDeleteFolder={handleDeleteFolder}
          onClose={() => setIsMobileMenuOpen(false)}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Bar */}
        <header className="h-16 border-b border-slate-200 bg-white/80 backdrop-blur-md flex items-center justify-between px-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1">
            <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 -ml-2 text-slate-500 hover:bg-slate-100 rounded-full">
                <Menu size={24} />
            </button>
            <div className="relative max-w-md w-full">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                    type="text" 
                    placeholder="Search..." 
                    value={filter.searchQuery}
                    onChange={(e) => setFilter({...filter, searchQuery: e.target.value})}
                    className="w-full bg-slate-100 border-none rounded-full py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-primary focus:bg-white transition-all text-slate-900"
                />
            </div>
          </div>

          <div className="flex items-center gap-3 ml-3">
            
            {/* AI Chat Button */}
            <button
                onClick={() => setIsChatOpen(true)}
                className="hidden md:flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-3 py-2 rounded-full text-sm font-medium hover:opacity-90 transition-opacity shadow-md"
            >
                <Sparkles size={16} />
                <span>Ask Vault AI</span>
            </button>

            <div className="hidden md:flex bg-slate-100 rounded-lg p-1">
                <button 
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
                >
                    <LayoutGrid size={16} />
                </button>
                <button 
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
                >
                    <List size={16} />
                </button>
            </div>
            {/* Desktop Add Button */}
            <button 
                onClick={openAddModal}
                className="hidden md:flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-primaryHover transition-colors shadow-lg shadow-indigo-200 hover:shadow-xl active:scale-95 transform"
            >
                <Plus size={16} />
                <span>Add Link</span>
            </button>
          </div>
        </header>

        {/* Filters Bar */}
        <div className="px-6 py-3 bg-white border-b border-slate-100 flex gap-2 overflow-x-auto no-scrollbar items-center">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-2">Filters:</span>
            <select 
                className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-primary text-slate-700"
                value={filter.platform}
                onChange={(e) => setFilter({...filter, platform: e.target.value as any})}
            >
                <option value="All">All Platforms</option>
                <option value="Instagram">Instagram</option>
                <option value="Twitter/X">Twitter/X</option>
                <option value="YouTube">YouTube</option>
                <option value="LinkedIn">LinkedIn</option>
            </select>

            <select 
                className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-primary text-slate-700"
                value={filter.tone}
                onChange={(e) => setFilter({...filter, tone: e.target.value})}
            >
                <option value="All">All Tones</option>
                {TONE_TAGS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            <select 
                className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-primary text-slate-700"
                value={filter.genre}
                onChange={(e) => setFilter({...filter, genre: e.target.value})}
            >
                <option value="All">All Genres</option>
                {GENRE_TAGS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>

            {(filter.platform !== 'All' || filter.tone !== 'All' || filter.genre !== 'All') && (
                <button 
                    onClick={() => setFilter({ platform: 'All', tone: 'All', genre: 'All', searchQuery: '' })}
                    className="text-xs text-red-500 hover:text-red-700 ml-auto whitespace-nowrap"
                >
                    Clear All
                </button>
            )}
        </div>

        {/* Main Grid */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 no-scrollbar pb-24 md:pb-6">
           {activeFolderId !== 'all' && (
             <div className="mb-6">
               {/* Breadcrumb Navigation */}
               <div className="flex items-center gap-2 mb-4 text-sm text-slate-500">
                    <button 
                        onClick={() => setActiveFolderId('all')}
                        className="flex items-center gap-1.5 hover:text-primary transition-colors p-1 -ml-1 rounded-md hover:bg-slate-100"
                    >
                        <Home size={16} />
                        <span className="font-medium">Home</span>
                    </button>
                    <ChevronRight size={14} className="text-slate-300" />
                    <span className="font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                        {folders.find(f => f.id === activeFolderId)?.name}
                    </span>
               </div>
               
               <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-slate-900">{folders.find(f => f.id === activeFolderId)?.name}</h2>
                    <p className="text-slate-500 text-sm">
                        {filteredLinks.length} {filteredLinks.length === 1 ? 'link' : 'links'}
                    </p>
               </div>

               {/* Nano Banana Pro Prompt Bar */}
               <div className="mt-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                    <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <ImageIcon size={16} className="text-pink-500" />
                        Nano Banana Pro: Hero Image Generator
                    </h3>
                    
                    {generatedImage ? (
                        <div className="relative rounded-xl overflow-hidden group bg-slate-100 border border-slate-200">
                            <img src={generatedImage} alt="Generated Vibe" className="w-full h-auto object-cover max-h-[500px]" />
                            <button 
                                onClick={() => setGeneratedImage(null)}
                                className="absolute top-4 right-4 bg-white/90 p-2 rounded-full text-slate-600 hover:text-red-500 shadow-md transition-colors"
                            >
                                <X size={20} />
                            </button>
                            <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-1 rounded-full text-xs backdrop-blur-md">
                                Generated with gemini-3-pro-image-preview ({genSize})
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col md:flex-row gap-3">
                            <input 
                                type="text"
                                value={genPrompt}
                                onChange={(e) => setGenPrompt(e.target.value)}
                                placeholder="Describe the vibe you want to visualize based on this folder..."
                                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-sm transition-all"
                            />
                            <select
                                value={genSize}
                                onChange={(e) => setGenSize(e.target.value as any)}
                                className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-sm font-medium text-slate-700"
                            >
                                <option value="1K">1K</option>
                                <option value="2K">2K</option>
                                <option value="4K">4K</option>
                            </select>
                            <button
                                onClick={handleGenerateImage}
                                disabled={isGeneratingImg || !genPrompt}
                                className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 justify-center shadow-md transition-all active:scale-95"
                            >
                                {isGeneratingImg ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                                Generate
                            </button>
                        </div>
                    )}
               </div>
             </div>
           )}

           {filteredLinks.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-center opacity-60 mt-10">
                   <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mb-4">
                       <Plus size={32} className="text-slate-400" />
                   </div>
                   <h3 className="text-lg font-medium text-slate-900">No links found</h3>
                   <p className="text-slate-500 max-w-xs mx-auto mt-2">Paste a URL anywhere or click "Add Link" to get started.</p>
               </div>
           ) : (
               <div className={
                   viewMode === 'grid' 
                   ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" 
                   : "flex flex-col gap-3 max-w-4xl mx-auto"
               }>
                   {filteredLinks.map(link => (
                       <LinkCard 
                           key={link.id} 
                           item={link} 
                           viewMode={viewMode}
                           folderNames={folders.filter(f => link.folderIds.includes(f.id)).map(f => f.name)}
                           onPin={handlePinLink}
                           onEdit={handleEditLink}
                           onDelete={handleDeleteLink}
                       />
                   ))}
               </div>
           )}
        </main>

        {/* Mobile FAB */}
        <div className="md:hidden fixed bottom-6 right-6 flex flex-col gap-3 z-40">
            <button
                onClick={() => setIsChatOpen(true)}
                className="w-14 h-14 bg-indigo-600 text-white rounded-full shadow-xl shadow-indigo-300 flex items-center justify-center active:scale-95 transition-transform"
            >
                <Sparkles size={24} />
            </button>
            <button
                onClick={openAddModal}
                className="w-14 h-14 bg-primary text-white rounded-full shadow-xl shadow-indigo-300 flex items-center justify-center active:scale-95 transition-transform"
            >
                <Plus size={28} />
            </button>
        </div>
      </div>

      <AddModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSaveLink}
        folders={folders}
        initialUrl={droppedUrl}
        linkToEdit={editingLink}
      />
      
      <AIChatModal 
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        links={links}
        folders={folders}
      />
    </div>
  );
};

export default App;
