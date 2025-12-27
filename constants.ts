import { Folder, LinkItem } from './types';

export const TONE_TAGS = [
  'Satirical', 'Documentary', 'Cinematic', 'Wholesome', 'Dark', 
  'Absurd', 'Inspirational', 'Luxury', 'Gritty', 'Playful', 'Serious'
];

export const GENRE_TAGS = [
  'Product Ad', 'UGC', 'Brand Film', 'Explainer', 'Social Skit', 
  'Testimonial', 'Founder Story', 'Street Vox Pops', 'Case Study', 'Meme'
];

export const DEFAULT_FOLDERS: Folder[] = [
  { id: 'f1', name: 'Satirical', createdAt: Date.now(), order: 0 },
  { id: 'f2', name: 'Smart', createdAt: Date.now(), order: 1 },
  { id: 'f3', name: 'Funny', createdAt: Date.now(), order: 2 },
  { id: 'f4', name: 'Cinematic', createdAt: Date.now(), order: 3 },
  { id: 'f5', name: 'Sports', createdAt: Date.now(), order: 4 },
  { id: 'f6', name: 'Playful', createdAt: Date.now(), order: 5 },
  { id: 'f7', name: 'Short Film', createdAt: Date.now(), order: 6 },
  { id: 'f8', name: 'UGC Ad', createdAt: Date.now(), order: 7 },
  { id: 'f9', name: 'Crazy AI', createdAt: Date.now(), order: 8 },
];

export const SEED_LINKS: LinkItem[] = [];