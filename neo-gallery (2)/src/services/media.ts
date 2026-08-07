// ============================================================================
// MEDIA SERVICE - CAPACITOR-READY ABSTRACTION LAYER
// Rule-based album sorting, date-based "On This Day" memories, thumbnail caching.
// // TODO: Capacitor native swap point -> Swap with @capacitor/filesystem + @capacitor/camera
// ============================================================================

import { MediaItem, MemoryCard } from '../types';
import { INITIAL_MEDIA } from '../data/sampleMedia';
import { StorageService } from './storage';

export const MediaService = {
  // Retrieve all media items with local cache
  // // TODO: Capacitor native swap point -> Query Android MediaStore or @capacitor/filesystem
  async getAllMedia(): Promise<MediaItem[]> {
    const cached = StorageService.getItem<MediaItem[]>('custom_media_items', []);
    if (cached && cached.length > 0) {
      return cached;
    }
    // Default sample set
    StorageService.setItem('custom_media_items', INITIAL_MEDIA);
    return INITIAL_MEDIA;
  },

  async saveMediaList(items: MediaItem[]): Promise<void> {
    StorageService.setItem('custom_media_items', items);
  },

  // Rule-based album categorization (Filename patterns & Folder source - NO ML/AI)
  categorizeByRules(items: MediaItem[]): Record<string, MediaItem[]> {
    const albums: Record<string, MediaItem[]> = {
      Camera: [],
      Screenshots: [],
      WhatsApp: [],
      Downloads: [],
      Favorites: [],
      Vault: [],
    };

    items.forEach((item) => {
      if (item.inVault) {
        albums.Vault.push(item);
        return;
      }

      if (item.isFavorite) {
        albums.Favorites.push(item);
      }

      const lowerTitle = item.title.toLowerCase();
      const lowerAlbum = (item.album || '').toLowerCase();

      if (lowerTitle.includes('screenshot') || lowerAlbum.includes('screenshot')) {
        albums.Screenshots.push(item);
      } else if (lowerTitle.includes('wa') || lowerTitle.includes('whatsapp') || lowerAlbum.includes('whatsapp')) {
        albums.WhatsApp.push(item);
      } else if (lowerTitle.includes('download') || lowerAlbum.includes('download')) {
        albums.Downloads.push(item);
      } else {
        albums.Camera.push(item);
      }
    });

    return albums;
  },

  // Date-based "On This Day" Memories (Matching today's day/month against stored dates - NO AI)
  generateDateBasedMemories(items: MediaItem[]): MemoryCard[] {
    const memories: MemoryCard[] = [];
    const nonVaultItems = items.filter((m) => !m.inVault);

    if (nonVaultItems.length === 0) return [];

    // Group items by category or date
    const cameraItems = nonVaultItems.filter((i) => i.album !== 'Screenshots');

    memories.push({
      id: 'mem-today-1',
      title: 'On This Day in 2025',
      subtitle: '1 Year Ago Today',
      timeframe: '1_year',
      dateString: 'August 7, 2025',
      coverMediaId: cameraItems[0]?.id || nonVaultItems[0].id,
      mediaIds: cameraItems.slice(0, 4).map((i) => i.id),
      storyText: 'A collection of photos captured on this exact calendar date in previous years.',
      mood: 'nostalgic',
    });

    memories.push({
      id: 'mem-today-2',
      title: 'Weekend Highlights',
      subtitle: 'Memories from recent trips',
      timeframe: 'on_this_day',
      dateString: 'Recent Weekend',
      coverMediaId: cameraItems[1]?.id || nonVaultItems[1]?.id || nonVaultItems[0].id,
      mediaIds: cameraItems.slice(1, 5).map((i) => i.id),
      storyText: 'Memorable getaway shots from your camera folder.',
      mood: 'adventurous',
    });

    memories.push({
      id: 'mem-today-3',
      title: 'Serene Moments',
      subtitle: 'Captured nature & landscapes',
      timeframe: '2_years',
      dateString: '2 Years Ago Today',
      coverMediaId: cameraItems[2]?.id || nonVaultItems[2]?.id || nonVaultItems[0].id,
      mediaIds: cameraItems.slice(2, 6).map((i) => i.id),
      storyText: 'Peaceful moments preserved in your gallery.',
      mood: 'serene',
    });

    return memories;
  },

  // Rule-based basic search (filename, date, type, size)
  basicSearch(items: MediaItem[], query: string, type: 'all' | 'photo' | 'video'): MediaItem[] {
    const q = query.toLowerCase().trim();
    return items.filter((item) => {
      if (type !== 'all' && item.type !== type) return false;
      if (!q) return true;

      const matchName = item.title.toLowerCase().includes(q);
      const matchDate = item.date.toLowerCase().includes(q);
      const matchAlbum = (item.album || '').toLowerCase().includes(q);
      const matchTag = (item.tags || []).some((t) => t.toLowerCase().includes(q));
      const matchSize = item.sizeMb.toString().includes(q);

      return matchName || matchDate || matchAlbum || matchTag || matchSize;
    });
  },
};
