// Arabic text chunking utilities
import { normalizeForSearch } from './normalization';

/**
 * Improved Arabic text chunking with better sentence detection
 * Handles Arabic punctuation marks: ؟ . ! ، ؛
 */
export function chunkArabicText(
  text: string,
  chunkSize: number = 1000,
  overlap: number = 200
): string[] {
  // Normalize Arabic text for better chunking
  text = normalizeForSearch(text);
  
  // Split by Arabic and English sentence endings
  // Arabic: ؟ . ! 
  // Also handle Arabic comma and semicolon as potential breaks
  const sentenceRegex = /([.!?؟]\s+|،\s+|؛\s+)/;
  const parts = text.split(sentenceRegex);
  const sentences: string[] = [];
  
  // Reconstruct sentences properly
  for (let i = 0; i < parts.length; i += 2) {
    const sentence = parts[i] + (parts[i + 1] || '');
    if (sentence.trim()) {
      sentences.push(sentence.trim());
    }
  }
  
  const chunks: string[] = [];
  let currentChunk = '';

  for (const sentence of sentences) {
    const sentenceLength = sentence.length;
    
    // If adding this sentence would exceed chunk size
    if (currentChunk.length + sentenceLength + 1 > chunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      
      // Start new chunk with overlap from previous chunk
      const words = currentChunk.trim().split(/\s+/);
      const overlapWordCount = Math.max(1, Math.floor(overlap / 15)); // Approximate: ~15 chars per Arabic word
      const overlapWords = words.slice(-overlapWordCount);
      currentChunk = overlapWords.join(' ') + ' ' + sentence;
    } else {
      currentChunk += (currentChunk ? ' ' : '') + sentence;
    }
  }

  // Add remaining chunk
  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  return chunks.filter(chunk => chunk.length > 50); // Filter very short chunks
}

/**
 * Chunk text by paragraphs, with fallback to sentence-based chunking for large paragraphs
 */
export function chunkByParagraphs(text: string, maxChunkSize: number = 1500): string[] {
  // Normalize Arabic text first
  text = normalizeForSearch(text);
  // Normalize line breaks
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  
  // Split by double newlines (paragraph breaks)
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const chunks: string[] = [];
  let currentChunk = '';

  for (const paragraph of paragraphs) {
    const trimmedParagraph = paragraph.trim();
    
    // If paragraph itself is too large, chunk it by sentences first
    if (trimmedParagraph.length > maxChunkSize) {
      // Save current chunk if exists
      if (currentChunk.trim().length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = '';
      }
      
      // Chunk the large paragraph by sentences
      const subChunks = chunkArabicText(trimmedParagraph, maxChunkSize, 200);
      chunks.push(...subChunks);
      continue;
    }
    
    // If adding this paragraph would exceed max size
    if (currentChunk.length + trimmedParagraph.length + 2 > maxChunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = trimmedParagraph;
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + trimmedParagraph;
    }
  }

  // Add remaining chunk
  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  return chunks.filter(chunk => chunk.length > 50);
}

/**
 * Chunk by fixed character size (simple method)
 * Useful for very long documents where structure doesn't matter
 */
export function chunkBySize(
  text: string,
  chunkSize: number = 1000,
  overlap: number = 100
): string[] {
  text = normalizeForSearch(text);
  const chunks: string[] = [];
  
  for (let i = 0; i < text.length; i += chunkSize - overlap) {
    const chunk = text.slice(i, i + chunkSize).trim();
    if (chunk.length > 50) {
      chunks.push(chunk);
    }
  }
  
  return chunks;
}

/**
 * Chunk by words (respects word boundaries)
 * Better than fixed size as it doesn't break words
 */
export function chunkByWords(
  text: string,
  wordsPerChunk: number = 200,
  overlapWords: number = 20
): string[] {
  text = normalizeForSearch(text);
  const words = text.split(/\s+/);
  const chunks: string[] = [];
  
  for (let i = 0; i < words.length; i += wordsPerChunk - overlapWords) {
    const chunk = words.slice(i, i + wordsPerChunk).join(' ').trim();
    if (chunk.length > 50) {
      chunks.push(chunk);
    }
  }
  
  return chunks;
}

/**
 * Recursive chunking: tries paragraphs first, then sentences, then words
 * Most intelligent method - preserves structure as much as possible
 */
export function recursiveChunk(
  text: string,
  maxChunkSize: number = 1500,
  minChunkSize: number = 100
): string[] {
  text = normalizeForSearch(text);
  
  // Try paragraph chunking first
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  
  const chunks: string[] = [];
  
  for (const paragraph of paragraphs) {
    if (paragraph.length <= maxChunkSize && paragraph.length >= minChunkSize) {
      // Perfect size - use as is
      chunks.push(paragraph.trim());
    } else if (paragraph.length > maxChunkSize) {
      // Too large - try sentence chunking
      const sentenceChunks = chunkArabicText(paragraph, maxChunkSize, 200);
      chunks.push(...sentenceChunks);
    } else if (paragraph.length < minChunkSize) {
      // Too small - merge with previous or next
      if (chunks.length > 0 && (chunks[chunks.length - 1].length + paragraph.length) <= maxChunkSize) {
        chunks[chunks.length - 1] += '\n\n' + paragraph.trim();
      } else {
        chunks.push(paragraph.trim());
      }
    }
  }
  
  return chunks.filter(chunk => chunk.length >= minChunkSize);
}

/**
 * Semantic chunking: chunks at natural semantic boundaries
 * Uses multiple delimiters to find best break points
 */
export function semanticChunk(
  text: string,
  maxChunkSize: number = 1500,
  overlap: number = 200
): string[] {
  text = normalizeForSearch(text);
  
  // Priority order of break points (from strongest to weakest)
  const breakPoints = [
    /\n\s*\n/,           // Paragraph breaks (strongest)
    /[.!?؟]\s+/,         // Sentence endings
    /[،؛]\s+/,           // Arabic punctuation
    /\n/,                 // Line breaks
    /\.\s+/,              // Periods
    /\s+/,                // Spaces (weakest)
  ];
  
  const chunks: string[] = [];
  let currentChunk = '';
  let currentIndex = 0;
  
  while (currentIndex < text.length) {
    let bestBreak = -1;
    let bestBreakLength = 0;
    
    // Find the best break point within maxChunkSize
    for (const pattern of breakPoints) {
      const match = text.slice(currentIndex, currentIndex + maxChunkSize).search(pattern);
      if (match !== -1) {
        const breakPos = currentIndex + match;
        if (breakPos > bestBreak) {
          bestBreak = breakPos;
          bestBreakLength = pattern.exec(text.slice(breakPos))?.[0]?.length || 0;
        }
      }
    }
    
    if (bestBreak === -1 || (bestBreak - currentIndex) < 100) {
      // No good break found, use fixed size
      bestBreak = Math.min(currentIndex + maxChunkSize, text.length);
    }
    
    const chunk = text.slice(currentIndex, bestBreak + bestBreakLength).trim();
    if (chunk.length > 50) {
      chunks.push(chunk);
      
      // Add overlap for next chunk
      if (bestBreak < text.length) {
        const overlapText = chunk.slice(-overlap);
        currentChunk = overlapText;
        currentIndex = bestBreak + bestBreakLength - overlap;
      } else {
        currentIndex = text.length;
      }
    } else {
      currentIndex = bestBreak + bestBreakLength;
    }
  }
  
  return chunks.filter(chunk => chunk.length > 50);
}

