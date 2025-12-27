
import React from 'react';
import { ExternalLink, Pin, Trash2, Youtube, Linkedin, Instagram, Twitter, Link as LinkIcon, Video, Pencil, Play, Image as ImageIcon } from 'lucide-react';
import { LinkItem, Platform } from '../types';

interface LinkCardProps {
  item: LinkItem;
  viewMode: 'grid' | 'list';
  folderNames: string[];
  onPin: (id: string) => void;
  onEdit: (item: LinkItem) => void;
  onDelete: (id: string) => void;
}

const PlatformIcon = ({ platform, className }: { platform: Platform, className?: string }) => {
  switch (platform) {
    case 'YouTube': return <Youtube size={24} className={className || "text-white"} />;
    case 'LinkedIn': return <Linkedin size={24} className={className || "text-white"} />;
    case 'Instagram': return <Instagram size={24} className={className || "text-white"} />;
    case 'Twitter/X': return <Twitter size={24} className={className || "text-white"} />;
    case 'TikTok': return <Video size={24} className={className || "text-white"} />;
    default: return <LinkIcon size={24} className={className || "text-white"} />;
  }
};

const getYoutubeId = (url: string) => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

const getCreativeGradient = (platform: Platform) => {
  switch (platform) {
    case 'Instagram': return 'bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500';
    case 'Twitter/X': return 'bg-gradient-to-br from-slate-700 to-black';
    case 'YouTube': return 'bg-gradient-to-br from-red-600 to-red-800';
    case 'LinkedIn': return 'bg-gradient-to-br from-blue-600 to-blue-800';
    case 'TikTok': return 'bg-gradient-to-br from-slate-900 via-black to-pink-600';
    default: return 'bg-gradient-to-br from-indigo-500 to-purple-600';
  }
};

const LinkCard: React.FC<LinkCardProps> = ({ item, viewMode, folderNames, onPin, onEdit, onDelete }) => {
  const youtubeId = getYoutubeId(item.url);
  const thumbnailUrl = youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : null;
  const bgGradient = getCreativeGradient(item.platform);

  // Render content for List View
  if (viewMode === 'list') {
    return (
      <div className="group bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-4 hover:shadow-md transition-all relative overflow-hidden">
        {/* Small Thumbnail */}
        <div className={`w-24 h-16 shrink-0 rounded-lg overflow-hidden relative ${!thumbnailUrl ? bgGradient : 'bg-slate-100'}`}>
          {thumbnailUrl ? (
            <img src={thumbnailUrl} alt="Thumbnail" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <PlatformIcon platform={item.platform} className="text-white/80 scale-75" />
            </div>
          )}
          {/* Overlay Play Icon */}
          <div className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-black/20 transition-colors">
             <div className="w-6 h-6 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                 <Play size={10} fill="white" className="text-white ml-0.5" />
             </div>
          </div>
        </div>

        <div className="flex-1 min-w-0 pr-24 sm:pr-0">
          <h3 className="font-semibold text-slate-900 truncate">{item.title}</h3>
          <div className="flex items-center gap-2 mt-1">
             <span className="text-xs text-slate-400">{item.platform}</span>
             {folderNames.slice(0, 2).map(name => (
                 <span key={name} className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded border border-slate-200">{name}</span>
             ))}
          </div>
        </div>
        
        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity absolute right-3 sm:static bg-white/90 sm:bg-transparent backdrop-blur-sm sm:backdrop-blur-none p-1 rounded-lg">
           <button onClick={(e) => {e.preventDefault(); onPin(item.id)}} className={`p-2 rounded-full hover:bg-slate-100 transition-colors ${item.pinned ? 'text-indigo-600' : 'text-slate-400'}`}>
            <Pin size={16} fill={item.pinned ? "currentColor" : "none"} />
          </button>
           <button onClick={(e) => {e.preventDefault(); onEdit(item)}} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700">
            <Pencil size={16} />
          </button>
           <button onClick={(e) => {e.preventDefault(); onDelete(item.id)}} className="p-2 rounded-full hover:bg-red-50 text-slate-400 hover:text-red-500">
            <Trash2 size={16} />
          </button>
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full hover:bg-indigo-50 text-slate-400 hover:text-indigo-600">
            <ExternalLink size={16} />
          </a>
        </div>
      </div>
    );
  }

  // Render content for Grid View (The requested Card Style)
  return (
    <div className="group bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden h-full">
      
      {/* 1. Creative Thumbnail Image Area */}
      <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
        {thumbnailUrl ? (
            <img 
                src={thumbnailUrl} 
                alt={item.title} 
                className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500" 
            />
        ) : (
            <div className={`w-full h-full ${bgGradient} flex flex-col items-center justify-center p-6 text-white transform group-hover:scale-105 transition-transform duration-500`}>
                <PlatformIcon platform={item.platform} className="w-12 h-12 mb-2 opacity-90 drop-shadow-md" />
                <span className="text-xs font-medium uppercase tracking-widest opacity-70 drop-shadow-sm">{item.platform}</span>
            </div>
        )}
        
        {/* Overlay Actions (Pin, Edit, Delete) */}
        <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button 
                onClick={() => onPin(item.id)} 
                className={`p-1.5 rounded-full backdrop-blur-md border border-white/20 shadow-sm ${item.pinned ? 'bg-white text-indigo-600' : 'bg-black/30 text-white hover:bg-white hover:text-slate-900'}`}
                title="Pin"
            >
                <Pin size={14} fill={item.pinned ? "currentColor" : "none"} />
            </button>
            <button 
                onClick={() => onEdit(item)} 
                className="p-1.5 rounded-full bg-black/30 backdrop-blur-md border border-white/20 text-white hover:bg-white hover:text-slate-900 shadow-sm transition-colors"
                title="Edit"
            >
                <Pencil size={14} />
            </button>
            <button 
                onClick={() => onDelete(item.id)} 
                className="p-1.5 rounded-full bg-black/30 backdrop-blur-md border border-white/20 text-white hover:bg-red-500 hover:border-red-500 hover:text-white shadow-sm transition-colors"
                title="Delete"
            >
                <Trash2 size={14} />
            </button>
        </div>

        {/* Pinned Indicator (Always visible if pinned) */}
        {item.pinned && (
             <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-indigo-600/90 text-white text-[10px] font-bold shadow-sm backdrop-blur-md border border-indigo-400/30">
                 PINNED
             </div>
        )}
      </div>

      {/* 2. Content Area */}
      <div className="p-4 flex flex-col flex-1">
        {/* Tags Row */}
        <div className="flex flex-wrap gap-1 mb-2">
             {folderNames.slice(0, 1).map(name => (
               <span key={name} className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{name}</span>
             ))}
             {item.genreTags.slice(0, 2).map(t => (
                <span key={t} className="text-[10px] font-medium text-slate-400 border border-slate-100 px-1.5 py-0.5 rounded">{t}</span>
             ))}
        </div>

        {/* Title */}
        <h3 className="font-bold text-slate-900 line-clamp-2 leading-snug mb-1" title={item.title}>
            {item.title}
        </h3>
        
        {/* Description (Optional, hidden on small cards if needed, but good for context) */}
        <p className="text-sm text-slate-500 line-clamp-1 mb-4">{item.description || "No description provided."}</p>

        {/* 3. Play Video Button */}
        <div className="mt-auto pt-2">
            <a 
                href={item.url} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="flex items-center justify-center gap-2 w-full py-2.5 bg-slate-900 text-white rounded-xl font-semibold text-sm hover:bg-primary transition-colors shadow-sm group-hover:shadow-md"
            >
                <Play size={16} fill="currentColor" />
                Play Video
            </a>
        </div>
      </div>
    </div>
  );
};

export default LinkCard;
