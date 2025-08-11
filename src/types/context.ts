// Base context types
export type ContextItemType = 'message' | 'conversation' | 'topic' | 'artifact' | 'summary' | 'reference';

export type SearchType = 'semantic' | 'keyword' | 'hybrid';

export type SimilarityType = 'content' | 'topic' | 'temporal' | 'structural' | 'behavioral';

// Core context interfaces
export interface ContextItem {
  id: string;
  type: ContextItemType;
  conversationId: string;
  content: string;
  timestamp: Date;
  relevanceScore: number;
  source: ContextSource;
  metadata?: ContextItemMetadata;
}

export interface ContextSource {
  conversationTitle?: string;
  messageIndex?: number;
  role?: 'user' | 'assistant' | 'system';
  artifactId?: string;
  documentId?: string;
  url?: string;
  line?: number;
  column?: number;
}

export interface ContextItemMetadata {
  topics?: string[];
  entities?: string[];
  keywords?: string[];
  sentiment?: number;
  importance?: number;
  artifacts?: ContextArtifactReference[];
  references?: ContextReference[];
  embeddings?: ContextEmbedding[];
  relationships?: ContextRelationship[];
}

export interface ContextArtifactReference {
  id: string;
  type: string;
  title: string;
  relevance: number;
  snippet?: string;
}

export interface ContextReference {
  type: 'url' | 'document' | 'code' | 'citation';
  value: string;
  title?: string;
  description?: string;
  confidence: number;
}

export interface ContextEmbedding {
  model: string;
  vector: number[];
  dimensions: number;
  createdAt: Date;
}

export interface ContextRelationship {
  type: 'similarity' | 'continuation' | 'contradiction' | 'elaboration' | 'question-answer';
  targetId: string;
  strength: number;
  description?: string;
}

// Search and retrieval types
export interface ContextSearchResult {
  id: string;
  conversationId: string;
  messageId?: string;
  type: ContextItemType;
  title: string;
  content: string;
  snippet: string;
  score: number;
  relevanceScore: number;
  timestamp: Date;
  metadata?: ContextSearchMetadata;
}

export interface ContextSearchMetadata {
  conversationTitle?: string;
  messageCount?: number;
  topics?: string[];
  artifacts?: ContextArtifactReference[];
  context?: {
    similarityType?: SimilarityType;
    relatedTopics?: string[];
    timeRange?: string;
    searchType?: SearchType;
    queryExpansions?: string[];
  };
  highlights?: ContextHighlight[];
}

export interface ContextHighlight {
  field: string;
  fragments: string[];
  type: 'exact' | 'fuzzy' | 'semantic';
}

export interface ConversationContextResult {
  conversationId: string;
  title: string;
  summary: string;
  score: number;
  lastActivity: Date;
  messageCount: number;
  topics: string[];
  relevantMessages: ContextSearchResult[];
  similarityBreakdown: SimilarityBreakdown;
}

export interface SimilarityBreakdown {
  content: number;
  topics: number;
  temporal: number;
  structural: number;
  overall: number;
  explanation: string;
}

// Context building and management
export interface ContextBuildOptions {
  maxItems?: number;
  maxLength?: number;
  includeArtifacts?: boolean;
  includeSimilarConversations?: boolean;
  includeTopicContext?: boolean;
  timeWeighting?: boolean;
  diversityBoost?: boolean;
  personalizeToUser?: boolean;
  filterNoiseLevel?: number;
  priorityTypes?: ContextItemType[];
  excludeTypes?: ContextItemType[];
}

export interface ContextBuildResult {
  items: ContextItem[];
  summary: string;
  relevantTopics: string[];
  totalScore: number;
  confidence: number;
  buildTime: number;
  sources: ContextSourceBreakdown;
  optimization: ContextOptimization;
}

export interface ContextSourceBreakdown {
  [key in ContextItemType]: {
    count: number;
    averageRelevance: number;
    totalScore: number;
  };
}

export interface ContextOptimization {
  itemsFiltered: number;
  duplicatesRemoved: number;
  scoreThresholdApplied: number;
  lengthOptimized: boolean;
  diversityApplied: boolean;
  compressionRatio: number;
}

// Search options and filters
export interface ContextSearchOptions {
  searchType?: SearchType;
  limit?: number;
  offset?: number;
  includeContent?: boolean;
  includeSummary?: boolean;
  timeRange?: ContextTimeRange;
  filters?: ContextSearchFilters;
  sorting?: ContextSorting;
  grouping?: ContextGrouping;
  expansion?: QueryExpansion;
  personalization?: PersonalizationOptions;
}

export interface ContextTimeRange {
  start?: Date;
  end?: Date;
  relative?: 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
  timeOffset?: number;
}

export interface ContextSearchFilters {
  conversationIds?: string[];
  types?: ContextItemType[];
  topics?: string[];
  entities?: string[];
  minRelevance?: number;
  maxRelevance?: number;
  hasArtifacts?: boolean;
  languages?: string[];
  sentimentRange?: {
    min: number;
    max: number;
  };
  complexityRange?: {
    min: number;
    max: number;
  };
}

export interface ContextSorting {
  field: 'relevance' | 'date' | 'type' | 'score' | 'importance';
  order: 'asc' | 'desc';
  secondaryField?: 'relevance' | 'date' | 'type' | 'score';
  secondaryOrder?: 'asc' | 'desc';
}

export interface ContextGrouping {
  field: 'conversation' | 'type' | 'topic' | 'date' | 'none';
  maxGroupSize?: number;
  sortGroupsBy?: 'relevance' | 'size' | 'date';
}

export interface QueryExpansion {
  enabled: boolean;
  synonyms?: boolean;
  relatedTerms?: boolean;
  topicExpansion?: boolean;
  entityExpansion?: boolean;
  maxExpansions?: number;
}

export interface PersonalizationOptions {
  userId?: string;
  preferences?: UserContextPreferences;
  history?: SearchHistory;
  adaptToStyle?: boolean;
  boostRecentInteractions?: boolean;
}

export interface UserContextPreferences {
  preferredTypes: ContextItemType[];
  topicInterests: string[];
  complexityPreference: 'simple' | 'moderate' | 'complex';
  lengthPreference: 'brief' | 'moderate' | 'detailed';
  sourceReliability: number;
  timeDecayFactor: number;
}

export interface SearchHistory {
  queries: string[];
  interactions: InteractionRecord[];
  patterns: SearchPattern[];
}

export interface InteractionRecord {
  query: string;
  selectedResults: string[];
  dwellTime: number;
  actionsTaken: string[];
  timestamp: Date;
}

export interface SearchPattern {
  pattern: string;
  frequency: number;
  successRate: number;
  avgRelevance: number;
}

// Topic and entity extraction
export interface TopicExtraction {
  topics: ExtractedTopic[];
  entities: ExtractedEntity[];
  keywords: ExtractedKeyword[];
  concepts: ExtractedConcept[];
  confidence: number;
  model: string;
  extractedAt: Date;
}

export interface ExtractedTopic {
  name: string;
  confidence: number;
  frequency: number;
  category?: string;
  relatedTopics: string[];
  importance: number;
}

export interface ExtractedEntity {
  text: string;
  type: EntityType;
  confidence: number;
  mentions: EntityMention[];
  attributes?: Record<string, any>;
}

export type EntityType = 
  | 'person'
  | 'organization'
  | 'location'
  | 'date'
  | 'time'
  | 'money'
  | 'percentage'
  | 'technology'
  | 'product'
  | 'event'
  | 'concept'
  | 'other';

export interface EntityMention {
  start: number;
  end: number;
  text: string;
  confidence: number;
  context: string;
}

export interface ExtractedKeyword {
  term: string;
  score: number;
  frequency: number;
  positions: number[];
  variants: string[];
}

export interface ExtractedConcept {
  name: string;
  type: 'technical' | 'domain' | 'abstract' | 'concrete';
  definition?: string;
  confidence: number;
  related: string[];
}

// Vector operations and embeddings
export interface VectorSearchOptions {
  vector?: number[];
  text?: string;
  model?: string;
  topK?: number;
  threshold?: number;
  includeMetadata?: boolean;
  filters?: VectorFilters;
  rerankingModel?: string;
}

export interface VectorFilters {
  conversationIds?: string[];
  types?: ContextItemType[];
  dateRange?: ContextTimeRange;
  metadataFilters?: Record<string, any>;
}

export interface VectorSearchResult {
  id: string;
  score: number;
  metadata: Record<string, any>;
  vector?: number[];
  content?: string;
  explanation?: SimilarityExplanation;
}

export interface SimilarityExplanation {
  method: 'cosine' | 'euclidean' | 'dot_product' | 'manhattan';
  components: SimilarityComponent[];
  confidence: number;
  reasoning: string;
}

export interface SimilarityComponent {
  type: 'semantic' | 'lexical' | 'structural' | 'contextual';
  weight: number;
  contribution: number;
  details: string;
}

export interface EmbeddingModel {
  name: string;
  dimensions: number;
  maxTokens: number;
  language: string[];
  provider: string;
  version: string;
  performance: ModelPerformance;
}

export interface ModelPerformance {
  accuracy: number;
  speed: number;
  cost: number;
  memoryUsage: number;
  supportedTypes: ContextItemType[];
}

// Context analytics and insights
export interface ContextAnalytics {
  searchMetrics: SearchMetrics;
  contentMetrics: ContentMetrics;
  userMetrics: UserMetrics;
  performanceMetrics: PerformanceMetrics;
  trendAnalysis: TrendAnalysis;
}

export interface SearchMetrics {
  totalSearches: number;
  uniqueQueries: number;
  averageResultsPerQuery: number;
  searchSuccessRate: number;
  averageRelevanceScore: number;
  topQueries: QueryFrequency[];
  searchPatterns: SearchPatternAnalysis[];
}

export interface QueryFrequency {
  query: string;
  frequency: number;
  avgRelevance: number;
  lastUsed: Date;
}

export interface SearchPatternAnalysis {
  pattern: string;
  frequency: number;
  timeDistribution: TimeDistribution[];
  userDistribution: UserDistribution[];
}

export interface ContentMetrics {
  totalItems: number;
  itemDistribution: Record<ContextItemType, number>;
  averageRelevance: number;
  topicDistribution: TopicDistribution[];
  contentQuality: ContentQuality;
  diversityMetrics: DiversityMetrics;
}

export interface TopicDistribution {
  topic: string;
  itemCount: number;
  averageRelevance: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}

export interface ContentQuality {
  averageLength: number;
  readabilityScore: number;
  informationDensity: number;
  coherenceScore: number;
  completenessScore: number;
}

export interface DiversityMetrics {
  topicDiversity: number;
  temporalSpread: number;
  sourceVariety: number;
  typeBalance: number;
}

export interface UserMetrics {
  activeUsers: number;
  averageSessionLength: number;
  queryComplexity: number;
  satisfactionScore: number;
  usagePatterns: UsagePattern[];
}

export interface UsagePattern {
  pattern: string;
  frequency: number;
  userCount: number;
  effectiveness: number;
}

export interface PerformanceMetrics {
  averageSearchTime: number;
  averageBuildTime: number;
  cacheHitRate: number;
  errorRate: number;
  throughput: number;
  resourceUsage: ResourceUsage;
}

export interface ResourceUsage {
  cpuUsage: number;
  memoryUsage: number;
  networkUsage: number;
  storageUsage: number;
}

export interface TrendAnalysis {
  topicTrends: TopicTrend[];
  searchTrends: SearchTrend[];
  qualityTrends: QualityTrend[];
  usageTrends: UsageTrend[];
}

export interface TopicTrend {
  topic: string;
  trend: 'emerging' | 'growing' | 'stable' | 'declining' | 'fading';
  velocity: number;
  confidence: number;
  prediction: string;
}

export interface SearchTrend {
  period: 'hour' | 'day' | 'week' | 'month';
  searchVolume: number[];
  averageQuality: number[];
  userSatisfaction: number[];
}

export interface QualityTrend {
  metric: string;
  values: number[];
  trend: 'improving' | 'stable' | 'degrading';
  factors: string[];
}

export interface UsageTrend {
  feature: string;
  adoption: number[];
  effectiveness: number[];
  userFeedback: number[];
}

// Context caching and optimization
export interface ContextCache {
  embeddings: EmbeddingCache;
  searches: SearchCache;
  builds: BuildCache;
  topics: TopicCache;
  stats: CacheStats;
}

export interface EmbeddingCache {
  [key: string]: {
    vector: number[];
    model: string;
    timestamp: Date;
    accessCount: number;
  };
}

export interface SearchCache {
  [key: string]: {
    results: ContextSearchResult[];
    timestamp: Date;
    accessCount: number;
    ttl: number;
  };
}

export interface BuildCache {
  [key: string]: {
    context: ContextBuildResult;
    timestamp: Date;
    accessCount: number;
    dependencies: string[];
  };
}

export interface TopicCache {
  [key: string]: {
    relatedTopics: string[];
    entities: string[];
    timestamp: Date;
    confidence: number;
  };
}

export interface CacheStats {
  hitRate: number;
  missRate: number;
  evictionRate: number;
  totalSize: number;
  averageAge: number;
  fragmentationRatio: number;
}

// Error types and handling
export interface ContextError extends Error {
  code: ContextErrorCode;
  context?: Record<string, any>;
  retryable: boolean;
  timestamp: Date;
  correlationId?: string;
}

export type ContextErrorCode = 
  | 'SEARCH_FAILED'
  | 'EMBEDDING_FAILED'
  | 'BUILD_FAILED'
  | 'VALIDATION_FAILED'
  | 'CACHE_ERROR'
  | 'MODEL_ERROR'
  | 'TIMEOUT_ERROR'
  | 'QUOTA_EXCEEDED'
  | 'INVALID_QUERY'
  | 'INSUFFICIENT_CONTEXT'
  | 'RELEVANCE_TOO_LOW'
  | 'NO_RESULTS_FOUND'
  | 'PROCESSING_ERROR'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR';

// Configuration and settings
export interface ContextConfiguration {
  search: SearchConfiguration;
  embedding: EmbeddingConfiguration;
  caching: CachingConfiguration;
  performance: PerformanceConfiguration;
  quality: QualityConfiguration;
}

export interface SearchConfiguration {
  defaultSearchType: SearchType;
  maxResults: number;
  timeoutMs: number;
  retryAttempts: number;
  relevanceThreshold: number;
  diversityFactor: number;
  personalizeResults: boolean;
}

export interface EmbeddingConfiguration {
  defaultModel: string;
  batchSize: number;
  cacheEmbeddings: boolean;
  compressionEnabled: boolean;
  quantizationLevel: number;
}

export interface CachingConfiguration {
  enabled: boolean;
  ttlMs: number;
  maxSize: number;
  evictionPolicy: 'lru' | 'lfu' | 'ttl' | 'fifo';
  compressionEnabled: boolean;
}

export interface PerformanceConfiguration {
  maxConcurrentRequests: number;
  requestTimeoutMs: number;
  enableProfiling: boolean;
  optimizeForLatency: boolean;
  enablePreloading: boolean;
}

export interface QualityConfiguration {
  minRelevanceScore: number;
  maxAgeHours: number;
  requireTopics: boolean;
  validateResults: boolean;
  filterDuplicates: boolean;
}

// Utility types
export type TimeDistribution = {
  period: string;
  count: number;
};

export type UserDistribution = {
  userId: string;
  count: number;
};

export type ContextWithoutId = Omit<ContextItem, 'id'>;
export type SearchResultWithoutScore = Omit<ContextSearchResult, 'score' | 'relevanceScore'>;
export type RequiredContextFields = Required<Pick<ContextItem, 'type' | 'content' | 'timestamp'>>;

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};