export interface PortalConfig {
  githubUsername: string;
  requiredTopic: string;
  siteTitle: string;
  siteSubtitle: string;
  excludeArchived: boolean;
  excludeForks: boolean;
}

export interface AppItem {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  language: string;
  demoUrl: string;
  repoUrl: string;
  thumbnail: string;
  featured: boolean;
  order: number;
  updatedAt: string;
  source: 'github' | 'manual';
}

export interface AppsPayload {
  syncedAt: string;
  isSample: boolean;
  apps: AppItem[];
}
