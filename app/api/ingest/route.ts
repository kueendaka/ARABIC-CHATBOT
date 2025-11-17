import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { 
  chunkArabicText, 
  chunkByParagraphs, 
  chunkBySize,
  chunkByWords,
  recursiveChunk,
  semanticChunk
} from '@/lib/chunking';
import { generateEmbeddings } from '@/lib/embeddings';
import { addDocumentsToCollection } from '@/lib/vector-store';

const COLLECTION_NAME = process.env.QDRANT_COLLECTION_NAME || 'arabic_documents';

export async function POST(request: NextRequest) {
  try {
    const { 
      filePath, 
      text, 
      chunkingMethod = 'paragraphs', // 'paragraphs', 'sentences', 'size', 'words', 'recursive', 'semantic'
      chunkSize = 1500,
      overlap = 200
    } = await request.json();

    let documentText = '';

    if (text) {
      documentText = text;
    } else if (filePath) {
      // Read from file
      const fullPath = path.join(process.cwd(), filePath);
      documentText = fs.readFileSync(fullPath, 'utf-8');
    } else {
      return NextResponse.json(
        { error: 'Either filePath or text is required' },
        { status: 400 }
      );
    }

    if (!documentText || documentText.trim().length === 0) {
      return NextResponse.json(
        { error: 'Document is empty' },
        { status: 400 }
      );
    }

    // Chunk the document based on selected method
    let chunks: string[] = [];
    
    switch (chunkingMethod) {
      case 'sentences':
        chunks = chunkArabicText(documentText, chunkSize, overlap);
        break;
      case 'size':
        chunks = chunkBySize(documentText, chunkSize, overlap);
        break;
      case 'words':
        chunks = chunkByWords(documentText, chunkSize, overlap);
        break;
      case 'recursive':
        chunks = recursiveChunk(documentText, chunkSize, 100);
        break;
      case 'semantic':
        chunks = semanticChunk(documentText, chunkSize, overlap);
        break;
      case 'paragraphs':
      default:
        chunks = chunkByParagraphs(documentText, chunkSize);
        break;
    }

    if (chunks.length === 0) {
      return NextResponse.json(
        { error: 'No valid chunks created from document' },
        { status: 400 }
      );
    }

    // Generate embeddings for all chunks
    const embeddings = await generateEmbeddings(chunks);

    // Add to vector database
    const ids = await addDocumentsToCollection(
      COLLECTION_NAME,
      chunks,
      embeddings,
      chunks.map((_, index) => ({
        chunkIndex: index,
        totalChunks: chunks.length,
        source: filePath || 'direct_text',
      }))
    );

    return NextResponse.json({
      success: true,
      message: `تم تحميل ${chunks.length} جزء من الوثيقة بنجاح`,
      chunksCount: chunks.length,
      ids: ids.length,
    });
  } catch (error) {
    console.error('Ingest API error:', error);
    return NextResponse.json(
      {
        error: 'حدث خطأ أثناء تحميل الوثيقة',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

