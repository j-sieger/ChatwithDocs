
import { DocumentChunk, UploadedFile } from '../types';

/**
 * Simple client-side chunking logic
 */
export const chunkDocument = (
  content: string, 
  sourceId: string, 
  sourceName: string,
  chunkSize: number = 1000, 
  overlap: number = 200
): DocumentChunk[] => {
  const chunks: DocumentChunk[] = [];
  let start = 0;
  let chunkIdx = 0;

  while (start < content.length) {
    const end = Math.min(start + chunkSize, content.length);
    const text = content.substring(start, end);
    
    chunks.push({
      id: `${sourceId}-chunk-${chunkIdx}`,
      sourceId,
      sourceName,
      content: text,
      metadata: { offset: start, index: chunkIdx }
    });

    start += (chunkSize - overlap);
    chunkIdx++;
  }

  return chunks;
};

/**
 * Basic semantic-ish retrieval using keyword overlap and term frequency
 * In a real-world app, we would use embeddings, but for a standalone SPA,
 * this provides immediate RAG-like behavior without external dependencies.
 */
export const retrieveRelevantChunks = (
  query: string,
  allChunks: DocumentChunk[],
  topK: number = 4
): DocumentChunk[] => {
  const queryWords = query.toLowerCase().split(/\W+/).filter(w => w.length > 3);
  
  const scoredChunks = allChunks.map(chunk => {
    let score = 0;
    const contentLower = chunk.content.toLowerCase();
    
    queryWords.forEach(word => {
      const regex = new RegExp(word, 'g');
      const matches = contentLower.match(regex);
      if (matches) {
        score += matches.length;
      }
    });
    
    return { chunk, score };
  });

  return scoredChunks
    .sort((a, b) => b.score - a.score)
    .filter(item => item.score > 0)
    .slice(0, topK)
    .map(item => item.chunk);
};
