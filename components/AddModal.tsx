
import React, { useState, useEffect } from 'react';
import { X, Sparkles, Loader2, Save, Check } from 'lucide-react';
import { Folder, LinkItem, Platform } from '../types';
import { TONE_TAGS, GENRE_TAGS } from '../constants';
import { categorizeLink } from '../services/geminiService';
import { detectPlatform } from '../services/storageService';

interface AddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (link: Omit<LinkItem, 'id' | 'createdAt' | 'pinned'>) => void;
  folders: Folder[];
  initialUrl?: string;
  linkToEdit?: LinkItem | null;
}

const AddModal: React.FC<AddModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  folders, 
  initialUrl = '',
  linkToEdit 
}) => {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  // Changed to array for multi-select
  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>([]);
  const [selectedTones, setSelectedTones] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  useEffect(() => {
    if (isOpen) {
      if (linkToEdit) {
        // Edit Mode: Populate fields
        setUrl(linkToEdit.url);
        setTitle(linkToEdit.title);
        setDescription(linkToEdit.description);
        setNotes(linkToEdit.notes);
        setSelectedFolderIds(linkToEdit.folderIds || []);
        setSelectedTones(linkToEdit.toneTags);
        setSelectedGenres(linkToEdit.genreTags);
      } else {
        // Add Mode: Reset fields
        setUrl(initialUrl);
        setTitle('');
        setDescription('');
        setNotes('');
        // Default to first folder if available, or none
        setSelectedFolderIds(folders.length > 0 ? [folders[0].id] : []);
        setSelectedTones([]);
        setSelectedGenres([]);
      }
      setIsAnalyzing(false);
    }
  }, [isOpen, initialUrl, folders, linkToEdit]);

  const handleAutoCategorize = async () => {
    if (!url) return;
    setIsAnalyzing(true);
    
    // Simulate slight delay for UX if API is too fast
    const suggestion = await categorizeLink(url, notes, folders);
    
    // Match folder name to ID
    const matchedFolder = folders.find(f => f.name.toLowerCase() === suggestion.folderName.toLowerCase());
    if (matchedFolder && !selectedFolderIds.includes(matchedFolder.id)) {
      setSelectedFolderIds(prev => [...prev, matchedFolder.id]);
    }
    
    // Filter tags to ensure they exist in our controlled vocab
    const validTones = suggestion.toneTags.filter(t => TONE_TAGS.includes(t));
    const validGenres = suggestion.genreTags.filter(g => GENRE_TAGS.includes(g));
    
    setSelectedTones(validTones);
    setSelectedGenres(validGenres);
    if (suggestion.description) setDescription(suggestion.description);
    if (!title) setTitle(new URL(url).hostname); // Basic title fallback
    
    setIsAnalyzing(false);
  };

  const handleSave = () => {
    if (!url) return;
    const platform = detectPlatform(url) as Platform;
    
    onSave({
      url,
      platform,
      title: title || url,
      description,
      notes,
      folderIds: selectedFolderIds,
      toneTags: selectedTones,
      genreTags: selectedGenres,
    });
    onClose();
  };

  const toggleFolder = (id: string) => {
    setSelectedFolderIds(prev => 
      prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]
    );
  };

  const toggleTone = (tag: string) => {
    setSelectedTones(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const toggleGenre = (tag: string) => {
    setSelectedGenres(prev => prev.includes(tag) ? prev.filter(g => g !== tag) : [...prev, tag]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-0 md:p-4">
      {/* Container: Full screen on mobile, modal on desktop */}
      <div className="bg-white w-full h-full md:h-auto md:max-h-[90vh] md:max-w-2xl md:rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom duration-300 md:animate-none">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white safe-area-top">
          <h2 className="text-lg font-bold text-slate-800">{linkToEdit ? 'Edit Link' : 'New Link'}</h2>
          <button onClick={onClose} className="p-2 -mr-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
            <X size={24} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto no-scrollbar flex-1 bg-white">
          <div className="space-y-6 pb-20 md:pb-0">
            
            {/* URL & Notes Section */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">URL</label>
                <input 
                  type="text" 
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-4 py-3 bg-white text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none placeholder-slate-400 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Your Notes (optional)</label>
                <input 
                  type="text" 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Great transition at 0:15"
                  className="w-full px-4 py-3 bg-white text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none placeholder-slate-400 text-base"
                />
              </div>
            </div>

            {/* AI Action */}
            <div className="flex justify-end">
              <button 
                onClick={handleAutoCategorize}
                disabled={isAnalyzing || !url}
                className="flex items-center gap-2 text-sm font-medium text-primary bg-indigo-50 hover:bg-indigo-100 px-5 py-2.5 rounded-full transition-colors disabled:opacity-50 w-full sm:w-auto justify-center"
              >
                {isAnalyzing ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
                {isAnalyzing ? 'Analyzing...' : 'Auto-Categorise'}
              </button>
            </div>

            <hr className="border-slate-100" />

            {/* Manual Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="col-span-1 md:col-span-2">
                 <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                 <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Link Title"
                  className="w-full px-4 py-3 bg-white text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none placeholder-slate-400 text-base"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                 <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                 <textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-3 bg-white text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none resize-none placeholder-slate-400 text-base"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">Folders (Select multiple)</label>
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-2 bg-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {folders.map(f => (
                    <button
                      key={f.id}
                      onClick={() => toggleFolder(f.id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all text-left ${
                        selectedFolderIds.includes(f.id)
                          ? 'bg-white border-2 border-primary text-primary font-medium shadow-sm'
                          : 'bg-white border border-transparent hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedFolderIds.includes(f.id) ? 'bg-primary border-primary' : 'border-slate-300'}`}>
                         {selectedFolderIds.includes(f.id) && <Check size={10} className="text-white" />}
                      </div>
                      <span className="truncate">{f.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div className="col-span-1 md:col-span-2 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Tone (Select multiple)</label>
                  <div className="flex flex-wrap gap-2">
                    {TONE_TAGS.map(tag => (
                      <button
                        key={tag}
                        onClick={() => toggleTone(tag)}
                        className={`px-3 py-1.5 text-sm rounded-full border transition-all ${
                          selectedTones.includes(tag) 
                            ? 'bg-primary text-white border-primary shadow-sm' 
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Genre (Select multiple)</label>
                  <div className="flex flex-wrap gap-2">
                    {GENRE_TAGS.map(tag => (
                      <button
                        key={tag}
                        onClick={() => toggleGenre(tag)}
                        className={`px-3 py-1.5 text-sm rounded-full border transition-all ${
                          selectedGenres.includes(tag) 
                            ? 'bg-sky-500 text-white border-sky-500 shadow-sm' 
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 safe-area-bottom">
          <button 
            onClick={onClose}
            className="px-4 py-3 md:py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            disabled={!url || selectedFolderIds.length === 0}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 md:py-2 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primaryHover transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
          >
            <Save size={18} />
            {linkToEdit ? 'Update Link' : 'Save Link'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddModal;
