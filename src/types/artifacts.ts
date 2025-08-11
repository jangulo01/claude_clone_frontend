// Base artifact types
export type ArtifactType = 'code' | 'html' | 'react' | 'markdown' | 'svg' | 'mermaid';

export type ArtifactLanguage = 
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'java'
  | 'cpp'
  | 'csharp'
  | 'go'
  | 'rust'
  | 'php'
  | 'ruby'
  | 'swift'
  | 'kotlin'
  | 'dart'
  | 'css'
  | 'scss'
  | 'less'
  | 'html'
  | 'xml'
  | 'json'
  | 'yaml'
  | 'sql'
  | 'bash'
  | 'powershell'
  | 'dockerfile'
  | 'makefile'
  | 'other';

export interface ArtifactMetadata {
  size?: number;
  tags?: string[];
  version?: number;
  parentId?: string;
  forkedFrom?: string;
  dependencies?: ArtifactDependency[];
  execution?: ExecutionMetadata;
  performance?: PerformanceMetadata;
  validation?: ValidationMetadata;
  collaboration?: CollaborationMetadata;
  analytics?: AnalyticsMetadata;
}

export interface ArtifactDependency {
  name: string;
  version: string;
  type: 'npm' | 'cdn' | 'local' | 'system';
  url?: string;
  required: boolean;
  description?: string;
}

export interface ExecutionMetadata {
  status: 'pending' | 'running' | 'success' | 'error' | 'cancelled';
  output?: string;
  error?: string;
  executedAt?: Date;
  duration?: number;
  environment?: string;
  exitCode?: number;
  logs?: ExecutionLog[];
}

export interface ExecutionLog {
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  timestamp: Date;
  source?: string;
}

export interface PerformanceMetadata {
  renderTime?: number;
  bundleSize?: number;
  complexity?: number;
  linesOfCode?: number;
  cyclomaticComplexity?: number;
  maintainabilityIndex?: number;
  technicalDebt?: number;
}

export interface ValidationMetadata {
  syntaxValid: boolean;
  lintScore?: number;
  securityScore?: number;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  suggestions: ValidationSuggestion[];
  lastValidated?: Date;
}

export interface ValidationError {
  line: number;
  column: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
  rule?: string;
  fixable?: boolean;
}

export interface ValidationWarning {
  line: number;
  column: number;
  message: string;
  suggestion?: string;
  rule?: string;
}

export interface ValidationSuggestion {
  type: 'optimization' | 'refactoring' | 'best-practice' | 'accessibility' | 'security';
  message: string;
  line?: number;
  column?: number;
  priority: 'low' | 'medium' | 'high';
  autoFixable?: boolean;
}

export interface CollaborationMetadata {
  shared: boolean;
  shareId?: string;
  permissions: 'view' | 'edit' | 'execute';
  collaborators?: string[];
  comments?: ArtifactComment[];
  reviews?: ArtifactReview[];
}

export interface ArtifactComment {
  id: string;
  userId: string;
  content: string;
  line?: number;
  column?: number;
  createdAt: Date;
  updatedAt?: Date;
  resolved?: boolean;
  replies?: ArtifactComment[];
}

export interface ArtifactReview {
  id: string;
  reviewerId: string;
  status: 'pending' | 'approved' | 'rejected' | 'changes-requested';
  summary: string;
  comments: ArtifactComment[];
  createdAt: Date;
  completedAt?: Date;
}

export interface AnalyticsMetadata {
  views: number;
  executions: number;
  forks: number;
  likes: number;
  downloads: number;
  lastAccessed?: Date;
  accessHistory?: AccessRecord[];
}

export interface AccessRecord {
  timestamp: Date;
  action: 'view' | 'edit' | 'execute' | 'fork' | 'download';
  userId?: string;
  duration?: number;
}

// Core artifact interface
export interface Artifact {
  id: string;
  type: ArtifactType;
  title: string;
  content: string;
  language?: ArtifactLanguage;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  messageId?: string;
  conversationId?: string;
  userId?: string;
  metadata?: ArtifactMetadata;
}

// Artifact version management
export interface ArtifactVersion {
  version: number;
  content: string;
  title: string;
  description?: string;
  createdAt: Date;
  createdBy?: string;
  changes: VersionChange[];
  metadata?: Partial<ArtifactMetadata>;
}

export interface VersionChange {
  type: 'addition' | 'deletion' | 'modification';
  line: number;
  column?: number;
  oldContent?: string;
  newContent?: string;
  description: string;
}

export interface VersionComparison {
  fromVersion: number;
  toVersion: number;
  differences: VersionDifference[];
  summary: string;
  stats: {
    additions: number;
    deletions: number;
    modifications: number;
    linesChanged: number;
  };
}

export interface VersionDifference {
  type: 'addition' | 'deletion' | 'modification';
  lineNumber: number;
  oldContent?: string;
  newContent?: string;
  context?: string;
}

// Artifact execution
export interface ArtifactExecution {
  id: string;
  artifactId: string;
  status: 'pending' | 'running' | 'success' | 'error' | 'cancelled' | 'timeout';
  startedAt: Date;
  completedAt?: Date;
  output?: string;
  error?: string;
  exitCode?: number;
  environment: ExecutionEnvironment;
  resources: ResourceUsage;
  logs: ExecutionLog[];
  parameters?: Record<string, any>;
}

export interface ExecutionEnvironment {
  type: 'sandbox' | 'container' | 'vm' | 'browser' | 'node' | 'python' | 'local';
  version?: string;
  limits: ResourceLimits;
  config?: Record<string, any>;
}

export interface ResourceLimits {
  memory: number; // MB
  cpu: number; // percentage
  disk: number; // MB
  network: boolean;
  timeout: number; // seconds
}

export interface ResourceUsage {
  memory: number; // MB used
  cpu: number; // percentage used
  disk: number; // MB used
  networkRequests: number;
  executionTime: number; // seconds
}

// Artifact templates
export interface ArtifactTemplate {
  id: string;
  name: string;
  description: string;
  type: ArtifactType;
  language?: ArtifactLanguage;
  content: string;
  variables: TemplateVariable[];
  tags: string[];
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  popularity: number;
  rating: number;
  downloads: number;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TemplateVariable {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'select' | 'multiselect';
  label: string;
  description?: string;
  required: boolean;
  defaultValue?: any;
  options?: TemplateVariableOption[];
  validation?: {
    pattern?: string;
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
  };
}

export interface TemplateVariableOption {
  value: any;
  label: string;
  description?: string;
}

// Artifact filters and search
export interface ArtifactFilters {
  search?: string;
  type?: ArtifactType | 'all';
  language?: ArtifactLanguage | 'all';
  tags?: string[];
  conversationId?: string;
  messageId?: string;
  userId?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  sizeRange?: {
    min: number;
    max: number;
  };
  complexity?: {
    min: number;
    max: number;
  };
  hasExecutions?: boolean;
  status?: ExecutionMetadata['status'];
  shared?: boolean;
  sortBy?: 'createdAt' | 'updatedAt' | 'title' | 'type' | 'size' | 'popularity' | 'views';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface ArtifactSearchResult extends Artifact {
  relevanceScore: number;
  matchedFields: string[];
  snippet: string;
  highlightedContent?: string;
}

// Artifact operations
export interface ArtifactOperation {
  type: 'create' | 'update' | 'delete' | 'execute' | 'fork' | 'share' | 'validate';
  artifactId: string;
  userId?: string;
  timestamp: Date;
  parameters?: Record<string, any>;
  result?: OperationResult;
}

export interface OperationResult {
  success: boolean;
  message?: string;
  data?: any;
  errors?: string[];
  warnings?: string[];
  duration?: number;
}

// Artifact sharing and collaboration
export interface ArtifactShare {
  id: string;
  artifactId: string;
  permissions: 'view' | 'edit' | 'execute' | 'fork';
  expiresAt?: Date;
  password?: string;
  allowDownload: boolean;
  allowFork: boolean;
  url: string;
  accessCount: number;
  createdAt: Date;
  createdBy: string;
  lastAccessed?: Date;
}

export interface ArtifactCollaboration {
  artifactId: string;
  collaborators: Collaborator[];
  settings: CollaborationSettings;
  history: CollaborationEvent[];
}

export interface Collaborator {
  userId: string;
  role: 'owner' | 'editor' | 'viewer' | 'reviewer';
  permissions: CollaboratorPermissions;
  joinedAt: Date;
  lastActive?: Date;
  invitedBy?: string;
}

export interface CollaboratorPermissions {
  read: boolean;
  write: boolean;
  execute: boolean;
  share: boolean;
  delete: boolean;
  manageCollaborators: boolean;
}

export interface CollaborationSettings {
  allowPublicView: boolean;
  allowPublicFork: boolean;
  requireApproval: boolean;
  defaultPermissions: CollaboratorPermissions;
  maxCollaborators: number;
}

export interface CollaborationEvent {
  id: string;
  type: 'joined' | 'left' | 'invited' | 'removed' | 'role-changed' | 'permission-changed';
  userId: string;
  targetUserId?: string;
  details?: Record<string, any>;
  timestamp: Date;
}

// Artifact export/import
export interface ArtifactExportOptions {
  format: 'json' | 'zip' | 'git' | 'standalone';
  includeVersions: boolean;
  includeMetadata: boolean;
  includeDependencies: boolean;
  includeComments: boolean;
  includeAnalytics: boolean;
  compression?: 'none' | 'gzip' | 'brotli';
}

export interface ArtifactExport {
  artifact: Artifact;
  versions?: ArtifactVersion[];
  dependencies?: ArtifactDependency[];
  comments?: ArtifactComment[];
  reviews?: ArtifactReview[];
  analytics?: AnalyticsMetadata;
  exportedAt: Date;
  exportedBy: string;
  format: string;
  version: string;
}

export interface ArtifactImportResult {
  success: boolean;
  artifact?: Artifact;
  warnings: string[];
  errors: string[];
  skipped: string[];
  conflicts: ImportConflict[];
}

export interface ImportConflict {
  type: 'name' | 'id' | 'dependency' | 'version';
  message: string;
  suggested?: string;
  resolutions: string[];
}

// Artifact analytics and insights
export interface ArtifactAnalytics {
  artifactId: string;
  timeframe: 'day' | 'week' | 'month' | 'year' | 'all';
  metrics: {
    views: number;
    uniqueViews: number;
    executions: number;
    successfulExecutions: number;
    forks: number;
    downloads: number;
    shares: number;
    comments: number;
    ratings: number;
    averageRating: number;
  };
  timeline: TimelinePoint[];
  topReferrers: ReferrerData[];
  userEngagement: EngagementData;
  performanceMetrics: PerformanceInsights;
}

export interface TimelinePoint {
  date: Date;
  views: number;
  executions: number;
  forks: number;
  downloads: number;
}

export interface ReferrerData {
  source: string;
  views: number;
  conversions: number;
}

export interface EngagementData {
  averageViewDuration: number;
  bounceRate: number;
  returnVisitors: number;
  engagementScore: number;
}

export interface PerformanceInsights {
  averageExecutionTime: number;
  successRate: number;
  errorPatterns: ErrorPattern[];
  optimizationSuggestions: OptimizationSuggestion[];
}

export interface ErrorPattern {
  pattern: string;
  frequency: number;
  lastOccurred: Date;
  affectedVersions: number[];
}

export interface OptimizationSuggestion {
  type: 'performance' | 'size' | 'readability' | 'security';
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  effort: 'low' | 'medium' | 'high';
  autoFixable: boolean;
}

// Event types
export interface ArtifactEvent {
  type: ArtifactEventType;
  artifactId: string;
  userId?: string;
  timestamp: Date;
  data?: any;
  source?: 'user' | 'system' | 'api' | 'webhook';
}

export type ArtifactEventType = 
  | 'created'
  | 'updated'
  | 'deleted'
  | 'executed'
  | 'forked'
  | 'shared'
  | 'unshared'
  | 'commented'
  | 'reviewed'
  | 'validated'
  | 'optimized'
  | 'downloaded'
  | 'viewed'
  | 'liked'
  | 'unliked'
  | 'tagged'
  | 'untagged'
  | 'version_created'
  | 'version_restored'
  | 'dependency_added'
  | 'dependency_removed'
  | 'collaborator_added'
  | 'collaborator_removed'
  | 'permission_changed';

// Error types
export interface ArtifactError extends Error {
  code: ArtifactErrorCode;
  artifactId?: string;
  operation?: string;
  retryable: boolean;
  timestamp: Date;
  context?: any;
}

export type ArtifactErrorCode = 
  | 'ARTIFACT_NOT_FOUND'
  | 'PERMISSION_DENIED'
  | 'VALIDATION_FAILED'
  | 'EXECUTION_FAILED'
  | 'COMPILATION_ERROR'
  | 'DEPENDENCY_ERROR'
  | 'SIZE_LIMIT_EXCEEDED'
  | 'RATE_LIMIT_EXCEEDED'
  | 'QUOTA_EXCEEDED'
  | 'UNSUPPORTED_TYPE'
  | 'UNSUPPORTED_LANGUAGE'
  | 'TEMPLATE_ERROR'
  | 'EXPORT_ERROR'
  | 'IMPORT_ERROR'
  | 'COLLABORATION_ERROR'
  | 'SHARE_ERROR'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR';

// Utility types
export type ArtifactWithoutId = Omit<Artifact, 'id'>;
export type ArtifactUpdate = Partial<Omit<Artifact, 'id' | 'createdAt'>>;
export type ArtifactCreate = Omit<Artifact, 'id' | 'createdAt' | 'updatedAt'>;

export type RequiredArtifactFields = Required<Pick<Artifact, 'type' | 'title' | 'content'>>;
export type OptionalArtifactFields = Partial<Omit<Artifact, 'type' | 'title' | 'content'>>;

export type ArtifactTypeConfig = {
  [K in ArtifactType]: {
    name: string;
    description: string;
    fileExtension: string;
    mimeType: string;
    supportsExecution: boolean;
    supportedLanguages?: ArtifactLanguage[];
    defaultLanguage?: ArtifactLanguage;
    icon: string;
    color: string;
  };
};

export type LanguageConfig = {
  [K in ArtifactLanguage]: {
    name: string;
    fileExtensions: string[];
    mimeType: string;
    supportsExecution: boolean;
    syntax: string;
    icon: string;
    color: string;
  };
};