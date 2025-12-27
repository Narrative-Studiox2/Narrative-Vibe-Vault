
import { Folder, LinkItem } from '../types';
import { DEFAULT_FOLDERS, SEED_LINKS } from '../constants';

const STORAGE_KEYS = {
  FOLDERS: 'vibe_vault_folders',
  LINKS: 'vibe_vault_links',
};

export const getFolders = (): Folder[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.FOLDERS);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Validate that it is actually an array
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
    // Return a fresh copy of default folders
    return JSON.parse(JSON.stringify(DEFAULT_FOLDERS));
  } catch (e) {
    console.error("Failed to load folders", e);
    return JSON.parse(JSON.stringify(DEFAULT_FOLDERS));
  }
};

export const saveFolders = (folders: Folder[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
  } catch (e) {
    console.error("Failed to save folders", e);
  }
};

export const getLinks = (): LinkItem[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.LINKS);
    if (!stored) return JSON.parse(JSON.stringify(SEED_LINKS));
    
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return JSON.parse(JSON.stringify(SEED_LINKS));
    
    // Migration: ensure folderIds exists if only folderId is present
    return parsed.map((link: any) => ({
      ...link,
      folderIds: Array.isArray(link.folderIds) 
        ? link.folderIds 
        : (link.folderId ? [link.folderId] : [])
    }));
  } catch (e) {
    console.error("Failed to load links", e);
    return JSON.parse(JSON.stringify(SEED_LINKS));
  }
};

export const saveLinks = (links: LinkItem[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(links));
  } catch (e) {
    console.error("Failed to save links", e);
  }
};

export const detectPlatform = (url: string): any => {
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.includes('instagram.com') || lowerUrl.includes('instagr.am')) return 'Instagram';
  if (lowerUrl.includes('twitter.com') || lowerUrl.includes('x.com')) return 'Twitter/X';
  if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) return 'YouTube';
  if (lowerUrl.includes('linkedin.com')) return 'LinkedIn';
  if (lowerUrl.includes('tiktok.com')) return 'TikTok';
  return 'Other';
};
