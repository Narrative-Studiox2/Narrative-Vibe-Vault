
export type Platform = 'Instagram' | 'Twitter/X' | 'YouTube' | 'LinkedIn' | 'TikTok' | 'Other';

export interface LinkItem {
  id: string;
  url: string;
  platform: Platform;
  title: string;
  description: string;
  notes: string;
  folderIds: string[]; // Changed from folderId to folderIds
  toneTags: string[];
  genreTags: string[];
  createdAt: number; // Timestamp
  lastOpenedAt?: number;
  pinned: boolean;
}

export interface Folder {
  id: string;
  name: string;
  createdAt: number;
  order: number;
}

export interface FilterState {
  platform: Platform | 'All';
  tone: string | 'All';
  genre: string | 'All';
  searchQuery: string;
}

export interface AISuggestion {
  folderName: string;
  toneTags: string[];
  genreTags: string[];
  confidence: 'High' | 'Medium' | 'Low';
  description?: string;
}

export type ViewMode = 'grid' | 'list';
