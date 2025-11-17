import { QdrantClient } from '@qdrant/js-client-rest';

let qdrantClient: QdrantClient | null = null;

export function getQdrantClient(): QdrantClient {
  if (!qdrantClient) {
    // Use Qdrant Cloud URL if provided, otherwise use local instance
    const url = process.env.QDRANT_URL || 'http://localhost:6333';
    const apiKey = process.env.QDRANT_API_KEY;
    
    qdrantClient = new QdrantClient({
      url,
      apiKey,
    });
  }
  return qdrantClient;
}

export async function getOrCreateCollection(collectionName: string, vectorSize: number = 1536) {
  const client = getQdrantClient();
  
  try {
    // Check if collection exists
    const collection = await client.getCollection(collectionName);
    return collection;
  } catch (error) {
    // Collection doesn't exist, create it with full-text search support
    await client.createCollection(collectionName, {
      vectors: {
        size: vectorSize,
        distance: 'Cosine',
      },
      // Enable full-text search on text field
      optimizers_config: {
        default_segment_number: 2,
      },
      replication_factor: 1,
    });
    
    const collection = await client.getCollection(collectionName);
    return collection;
  }
}

export async function addDocumentsToCollection(
  collectionName: string,
  documents: string[],
  embeddings: number[][],
  metadatas?: Record<string, any>[]
) {
  const client = getQdrantClient();
  
  // Ensure collection exists
  await getOrCreateCollection(collectionName, embeddings[0]?.length || 1536);
  
  const points = documents.map((doc, index) => ({
    id: Date.now() * 1000 + index, // Generate unique ID
    vector: embeddings[index],
    payload: {
      text: doc,
      ...(metadatas?.[index] || {}),
    },
  }));
  
  await client.upsert(collectionName, {
    wait: true,
    points,
  });
  
  return points.map(p => p.id.toString());
}

export async function queryCollection(
  collectionName: string,
  queryEmbedding: number[],
  limit: number = 5
) {
  const client = getQdrantClient();
  
  const results = await client.search(collectionName, {
    vector: queryEmbedding,
    limit,
    with_payload: true,
  });
  
  return {
    documents: results.map(r => r.payload?.text as string).filter(Boolean),
    distances: results.map(r => r.score || 0),
    metadatas: results.map(r => {
      const { text, ...metadata } = r.payload || {};
      return metadata;
    }),
  };
}

/**
 * Hybrid search: Combines vector (semantic) search with keyword (full-text) search
 * @param collectionName - Name of the collection
 * @param queryEmbedding - Vector embedding of the query
 * @param queryText - Original text query for keyword search
 * @param limit - Number of results to return
 * @param vectorWeight - Weight for vector search (0-1), default 0.7
 * @param keywordWeight - Weight for keyword search (0-1), default 0.3
 */
export async function hybridSearch(
  collectionName: string,
  queryEmbedding: number[],
  queryText: string,
  limit: number = 5,
  vectorWeight: number = 0.7,
  keywordWeight: number = 0.3
) {
  const client = getQdrantClient();
  
  // Perform vector search (semantic)
  const vectorResults = await client.search(collectionName, {
    vector: queryEmbedding,
    limit: limit * 2, // Get more results to merge
    with_payload: true,
    score_threshold: 0.3, // Minimum similarity threshold
  });

  // Perform keyword search using scroll and text matching
  // This is a fallback approach that works with all Qdrant versions
  let keywordResults: any[] = [];
  
  try {
    // Get a sample of documents for keyword matching
    // In production, consider using Qdrant's full-text search if available
    const scrollResults = await client.scroll(collectionName, {
      limit: 1000, // Adjust based on collection size
      with_payload: true,
      with_vector: false,
    });
    
    // Extract query keywords (split by spaces, remove short words)
    const queryKeywords = queryText
      .split(/\s+/)
      .filter(word => word.length > 2)
      .map(word => word.toLowerCase());
    
    if (queryKeywords.length > 0 && scrollResults.points) {
      // Score documents based on keyword matches
      const scoredResults = scrollResults.points
        .map((point: any) => {
          const text = (point.payload?.text || '').toLowerCase();
          let score = 0;
          let matches = 0;
          
          // Count keyword matches
          queryKeywords.forEach(keyword => {
            if (text.includes(keyword)) {
              matches++;
              // Boost score for exact matches
              const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
              const exactMatches = (text.match(regex) || []).length;
              score += exactMatches * 2; // Exact matches worth more
              score += (text.split(keyword).length - 1); // Partial matches
            }
          });
          
          // Normalize score by number of keywords
          const normalizedScore = matches > 0 ? score / queryKeywords.length : 0;
          
          return {
            ...point,
            keywordScore: normalizedScore,
            keywordMatches: matches,
          };
        })
        .filter((result: any) => result.keywordScore > 0)
        .sort((a: any, b: any) => b.keywordScore - a.keywordScore)
        .slice(0, limit * 2);
      
      keywordResults = scoredResults;
    }
  } catch (error) {
    // If scroll fails, just use vector results
    console.warn('Keyword search failed, using vector search only:', error);
    keywordResults = [];
  }

  // Merge and rank results
  const mergedResults = mergeSearchResults(
    vectorResults,
    keywordResults,
    vectorWeight,
    keywordWeight,
    limit
  );

  return {
    documents: mergedResults.map(r => r.payload?.text as string).filter(Boolean),
    distances: mergedResults.map(r => r.score || 0),
    metadatas: mergedResults.map(r => {
      const { text, ...metadata } = r.payload || {};
      return metadata;
    }),
  };
}

/**
 * Merge vector and keyword search results using weighted scoring
 */
function mergeSearchResults(
  vectorResults: any[],
  keywordResults: any[],
  vectorWeight: number,
  keywordWeight: number,
  limit: number
): any[] {
  // Create a map of results by ID
  const resultMap = new Map<string, any>();

  // Add vector results with weighted scores
  vectorResults.forEach((result, index) => {
    const id = result.id?.toString() || `vec_${index}`;
    const normalizedScore = 1 - (index / vectorResults.length); // Normalize by rank
    resultMap.set(id, {
      ...result,
      score: (result.score || normalizedScore) * vectorWeight,
      vectorRank: index,
    });
  });

  // Add keyword results with weighted scores
  keywordResults.forEach((result, index) => {
    const id = result.id?.toString() || `kw_${index}`;
    const existing = resultMap.get(id);
    
    // Use keywordScore if available, otherwise normalize by rank
    const keywordScore = result.keywordScore !== undefined 
      ? result.keywordScore 
      : 1 - (index / Math.max(keywordResults.length, 1));
    
    if (existing) {
      // Merge: boost score if found in both searches
      existing.score = existing.score + keywordScore * keywordWeight;
      existing.keywordRank = index;
    } else {
      // New result from keyword search
      resultMap.set(id, {
        ...result,
        score: keywordScore * keywordWeight,
        keywordRank: index,
      });
    }
  });

  // Sort by combined score and return top results
  return Array.from(resultMap.values())
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, limit);
}

