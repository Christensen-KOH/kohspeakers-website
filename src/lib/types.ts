export type Section = 'games' | 'resources';
export type ResourceType = 'html' | 'pdf' | 'audio' | 'video' | 'link';
export type BookingStatus = 'new' | 'contacted' | 'scheduled';

export interface ContentItem {
  id: string;
  created_at: string;
  section: Section;
  title: string;
  description: string | null;
  level: string;
  resource_type: ResourceType;
  file_url: string | null;
  file_path: string | null;
  external_url: string | null;
  cover_url: string | null;
  cover_path: string | null;
  published: boolean;
}

export interface Booking {
  id: string;
  created_at: string;
  tutor: string;
  name: string;
  email: string;
  lesson_time: string | null;
  level: string | null;
  goal: string | null;
  status: BookingStatus;
}

export const LEVELS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'] as const;

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  html: 'HTML Game',
  pdf: 'PDF',
  audio: 'Audio',
  video: 'Video',
  link: 'Interactive Link',
};

export function itemUrl(item: ContentItem): string {
  return item.file_url || item.external_url || '#';
}
