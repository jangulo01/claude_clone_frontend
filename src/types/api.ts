// Base API types
export interface ApiResponse<T = any> {
  data: T;
  success: boolean;
  message?: string;
  meta?: ApiMeta;
  errors?: ApiError[];
  warnings?: ApiWarning[];
}

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasMore?: boolean;
  nextCursor?: string;
  prevCursor?: string;
  requestId?: string;
  version?: string;
  timestamp?: string;
  processingTime?: number;
}

export interface ApiError {
  code: string;
  message: string;
  field?: string;
  details?: Record<string, any>;
  stack?: string;
  timestamp?: string;
}

export interface ApiWarning {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// Request types
export interface ApiRequest {
  endpoint: string;
  method: HttpMethod;
  data?: any;
  params?: Record<string, any>;
  headers?: Record<string, string>;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  signal?: AbortSignal;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export interface PaginationParams {
  page?: number;
  limit?: number;
  offset?: number;
  cursor?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface FilterParams {
  search?: string;
  filters?: Record<string, any>;
  dateRange?: {
    start: string;
    end: string;
  };
  include?: string[];
  exclude?: string[];
}

export interface ApiRequestConfig extends RequestInit {
  params?: Record<string, any>;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  baseURL?: string;
  validateStatus?: (status: number) => boolean;
  transformRequest?: (data: any) => any;
  transformResponse?: (data: any) => any;
  onUploadProgress?: (progress: UploadProgress) => void;
  onDownloadProgress?: (progress: DownloadProgress) => void;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
  speed: number;
  timeRemaining: number;
}

export interface DownloadProgress {
  loaded: number;
  total: number;
  percentage: number;
  speed: number;
  timeRemaining: number;
}

// Authentication types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  expiresAt: Date;
  scope?: string[];
}

export interface AuthRequest {
  email?: string;
  username?: string;
  password?: string;
  refreshToken?: string;
  provider?: 'google' | 'github' | 'microsoft' | 'apple';
  code?: string;
  state?: string;
}

export interface AuthResponse {
  user: ApiUser;
  tokens: AuthTokens;
  preferences?: UserPreferences;
  permissions?: string[];
}

export interface ApiUser {
  id: string;
  email: string;
  username?: string;
  name?: string;
  avatar?: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
  metadata?: UserMetadata;
}

export type UserRole = 'admin' | 'moderator' | 'user' | 'guest';
export type UserStatus = 'active' | 'inactive' | 'suspended' | 'pending';

export interface UserMetadata {
  preferences?: UserPreferences;
  settings?: UserSettings;
  stats?: UserStats;
  profile?: UserProfile;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  timezone: string;
  notifications: NotificationPreferences;
  privacy: PrivacyPreferences;
  accessibility: AccessibilityPreferences;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  inApp: boolean;
  types: Record<string, boolean>;
  frequency: 'immediate' | 'hourly' | 'daily' | 'weekly';
  quietHours?: {
    start: string;
    end: string;
    timezone: string;
  };
}

export interface PrivacyPreferences {
  profileVisibility: 'public' | 'private' | 'friends';
  shareAnalytics: boolean;
  shareUsageData: boolean;
  allowDataExport: boolean;
  dataRetention: number; // days
}

export interface AccessibilityPreferences {
  reduceMotion: boolean;
  highContrast: boolean;
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  screenReader: boolean;
  keyboardNavigation: boolean;
}

export interface UserSettings {
  autoSave: boolean;
  defaultModel: string;
  maxTokens: number;
  temperature: number;
  contextLength: number;
  enableVersioning: boolean;
  enableAnalytics: boolean;
}

export interface UserStats {
  conversationsCount: number;
  messagesCount: number;
  artifactsCount: number;
  totalTokensUsed: number;
  lastActivity: Date;
  joinedAt: Date;
  planType?: string;
  usageQuota?: UsageQuota;
}

export interface UsageQuota {
  tokens: QuotaLimit;
  conversations: QuotaLimit;
  artifacts: QuotaLimit;
  storage: QuotaLimit;
  apiCalls: QuotaLimit;
}

export interface QuotaLimit {
  used: number;
  limit: number;
  resetDate: Date;
  overage?: number;
}

export interface UserProfile {
  bio?: string;
  website?: string;
  location?: string;
  company?: string;
  title?: string;
  skills?: string[];
  interests?: string[];
  socialLinks?: SocialLink[];
}

export interface SocialLink {
  platform: string;
  url: string;
  username?: string;
}

// File upload types
export interface FileUploadRequest {
  file: File;
  path?: string;
  metadata?: FileMetadata;
  options?: UploadOptions;
}

export interface FileMetadata {
  name: string;
  size: number;
  type: string;
  lastModified: Date;
  description?: string;
  tags?: string[];
  category?: string;
}

export interface UploadOptions {
  chunked?: boolean;
  chunkSize?: number;
  concurrent?: boolean;
  maxConcurrency?: number;
  compress?: boolean;
  encrypt?: boolean;
  visibility?: 'public' | 'private' | 'shared';
  expiresAt?: Date;
}

export interface FileUploadResponse {
  id: string;
  url: string;
  downloadUrl?: string;
  thumbnailUrl?: string;
  metadata: FileMetadata;
  status: 'uploaded' | 'processing' | 'ready' | 'error';
  error?: string;
}

// Streaming types
export interface StreamOptions {
  signal?: AbortSignal;
  onStart?: () => void;
  onChunk?: (chunk: StreamChunk) => void;
  onEnd?: (result: StreamResult) => void;
  onError?: (error: StreamError) => void;
  timeout?: number;
  bufferSize?: number;
}

export interface StreamChunk {
  id: string;
  type: string;
  data: any;
  timestamp: Date;
  sequence: number;
  metadata?: Record<string, any>;
}

export interface StreamResult {
  id: string;
  type: string;
  data: any;
  chunks: number;
  duration: number;
  bytes: number;
  metadata?: Record<string, any>;
}

export interface StreamError {
  code: string;
  message: string;
  retryable: boolean;
  retryAfter?: number;
  details?: Record<string, any>;
}

// Rate limiting types
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: Date;
  retryAfter?: number;
  policy: RateLimitPolicy;
}

export interface RateLimitPolicy {
  requests: number;
  window: number; // seconds
  burst?: number;
  backoff?: 'linear' | 'exponential';
}

// Health check types
export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: Date;
  version: string;
  uptime: number;
  checks: HealthCheck[];
  metadata?: Record<string, any>;
}

export interface HealthCheck {
  name: string;
  status: 'pass' | 'fail' | 'warn';
  duration: number;
  output?: string;
  details?: Record<string, any>;
}

// API versioning types
export interface ApiVersion {
  version: string;
  status: 'current' | 'supported' | 'deprecated' | 'retired';
  releaseDate: Date;
  retirementDate?: Date;
  changes: VersionChange[];
  migration?: MigrationGuide;
}

export interface VersionChange {
  type: 'feature' | 'breaking' | 'bugfix' | 'security' | 'performance';
  description: string;
  impact: 'low' | 'medium' | 'high';
  endpoints?: string[];
}

export interface MigrationGuide {
  title: string;
  description: string;
  steps: MigrationStep[];
  codeExamples?: CodeExample[];
  estimatedTime?: string;
}

export interface MigrationStep {
  step: number;
  title: string;
  description: string;
  required: boolean;
  automation?: string;
}

export interface CodeExample {
  title: string;
  language: string;
  before: string;
  after: string;
  description?: string;
}

// Cache types
export interface CacheInfo {
  key: string;
  hit: boolean;
  age: number;
  ttl: number;
  size: number;
  compressed: boolean;
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalRequests: number;
  totalSize: number;
  averageAge: number;
  evictions: number;
}

// Performance monitoring types
export interface PerformanceMetrics {
  requestId: string;
  endpoint: string;
  method: string;
  statusCode: number;
  duration: number;
  databaseQueries?: QueryMetric[];
  cacheOperations?: CacheOperation[];
  externalCalls?: ExternalCallMetric[];
  memoryUsage?: MemoryMetric;
  cpuUsage?: number;
}

export interface QueryMetric {
  query: string;
  duration: number;
  rows?: number;
  cached: boolean;
}

export interface CacheOperation {
  operation: 'get' | 'set' | 'delete' | 'flush';
  key: string;
  hit: boolean;
  duration: number;
  size?: number;
}

export interface ExternalCallMetric {
  service: string;
  endpoint: string;
  method: string;
  duration: number;
  statusCode: number;
  retries: number;
}

export interface MemoryMetric {
  used: number;
  total: number;
  peak: number;
  allocations: number;
  garbage: number;
}

// WebSocket types
export interface WebSocketMessage {
  id?: string;
  type: string;
  data: any;
  timestamp?: Date;
  userId?: string;
  conversationId?: string;
}

export interface WebSocketEvent {
  event: WebSocketEventType;
  data?: any;
  timestamp: Date;
  connectionId: string;
}

export type WebSocketEventType = 
  | 'connected'
  | 'disconnected'
  | 'message'
  | 'error'
  | 'heartbeat'
  | 'typing_start'
  | 'typing_stop'
  | 'presence_update'
  | 'room_joined'
  | 'room_left';

export interface WebSocketConnection {
  id: string;
  userId?: string;
  connectedAt: Date;
  lastSeen: Date;
  rooms: string[];
  metadata?: Record<string, any>;
}

// Error types
export interface ApiException extends Error {
  status: number;
  code: string;
  details?: Record<string, any>;
  timestamp: Date;
  requestId?: string;
  endpoint?: string;
  method?: string;
}

export type ApiErrorCode = 
  | 'VALIDATION_ERROR'
  | 'AUTHENTICATION_ERROR'
  | 'AUTHORIZATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMIT_EXCEEDED'
  | 'QUOTA_EXCEEDED'
  | 'SERVER_ERROR'
  | 'SERVICE_UNAVAILABLE'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

// Generic utility types
export type ApiEndpoint = string;
export type ApiKey = string;
export type RequestId = string;
export type Timestamp = string | Date;

export type AsyncApiResponse<T> = Promise<ApiResponse<T>>;
export type ApiCallback<T> = (error: ApiException | null, response?: ApiResponse<T>) => void;

export type WithPagination<T> = T & {
  pagination: PaginationParams;
};

export type WithFilters<T> = T & {
  filters: FilterParams;
};

export type WithMeta<T> = ApiResponse<T> & {
  meta: Required<ApiMeta>;
};

// Type guards and validators
export interface ApiTypeGuard<T> {
  (value: any): value is T;
}

export interface ApiValidator<T> {
  validate: (value: any) => ValidationResult<T>;
  schema?: any;
}

export interface ValidationResult<T> {
  valid: boolean;
  data?: T;
  errors: ValidationError[];
}

export interface ValidationError {
  field: string;
  code: string;
  message: string;
  value?: any;
}

// Configuration types
export interface ApiClientConfig {
  baseURL: string;
  timeout: number;
  retries: number;
  retryDelay: number;
  headers: Record<string, string>;
  interceptors: ApiInterceptors;
  cache: CacheConfig;
  auth: AuthConfig;
  logging: LoggingConfig;
}

export interface ApiInterceptors {
  request: RequestInterceptor[];
  response: ResponseInterceptor[];
  error: ErrorInterceptor[];
}

export type RequestInterceptor = (config: ApiRequestConfig) => ApiRequestConfig | Promise<ApiRequestConfig>;
export type ResponseInterceptor = (response: Response) => Response | Promise<Response>;
export type ErrorInterceptor = (error: ApiException) => ApiException | Promise<ApiException>;

export interface CacheConfig {
  enabled: boolean;
  ttl: number;
  maxSize: number;
  strategy: 'memory' | 'localStorage' | 'sessionStorage' | 'indexedDB';
  keyPrefix: string;
}

export interface AuthConfig {
  tokenType: string;
  tokenStorage: 'localStorage' | 'sessionStorage' | 'memory';
  refreshTokens: boolean;
  autoLogout: boolean;
  redirectOnExpiry: boolean;
}

export interface LoggingConfig {
  enabled: boolean;
  level: 'debug' | 'info' | 'warn' | 'error';
  requests: boolean;
  responses: boolean;
  errors: boolean;
  performance: boolean;
}