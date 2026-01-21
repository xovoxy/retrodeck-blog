export interface Article {
  id: string;
  title: string;
  author: string;
  duration: string; // Reading time
  date?: string; // Publication date (ISO format: YYYY-MM-DD)
  content: string; // Markdown content
  cover?: string; // Article cover image URL
}

export interface Tape {
  id: string;
  title: string; // Category Name / Album Title
  color: string; // Tape accent color
  description: string;
  cover?: string; // Cover image URL
  items: Article[]; // The tracks on this tape
}

export enum PlayerState {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
}

export interface GenerationRequest {
  topic: string;
}