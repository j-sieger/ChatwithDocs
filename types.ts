
export interface DocumentChunk {
  id: string;
  sourceId: string;
  sourceName: string;
  content: string;
  // Added metadata property to align with chunking logic in ragEngine.ts
  metadata?: {
    offset: number;
    index: number;
  };
}

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  status: 'processing' | 'ready' | 'error';
  chunkCount?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  sources?: DocumentChunk[];
}

export interface RagState {
  files: UploadedFile[];
  messages: ChatMessage[];
  isProcessing: boolean;
  error: string | null;
  backendOnline: boolean;
}
