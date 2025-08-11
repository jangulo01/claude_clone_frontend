import { api } from './api';

export interface Artifact {
  id: string;
  type: 'code' | 'html' | 'react' | 'markdown' | 'svg' | 'mermaid';
  title: string;
  content: string;
  language?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  messageId?: string;
  conversationId?: string;
  metadata?: {
    size?: number;
    tags?: string[];
    version?: number;
    parentId?: string;
    dependencies?: string[];
    execution?: {
      status: 'pending' | 'running' | 'success' | 'error';
      output?: string;
      error?: string;
      executedAt?: Date;
    };
    performance?: {
      renderTime?: number;
      bundleSize?: number;
      complexity?: number;
    };
  };
}

export interface ArtifactVersion {
  version: number;
  content: string;
  title: string;
  description?: string;
  createdAt: Date;
  changes: Array<{
    type: 'addition' | 'deletion' | 'modification';
    line: number;
    description: string;
  }>;
}

export interface ArtifactFilters {
  type?: Artifact['type'];
  language?: string;
  conversationId?: string;
  messageId?: string;
  tags?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  search?: string;
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'title' | 'type' | 'size';
  sortOrder?: 'asc' | 'desc';
}

export interface ArtifactStats {
  totalArtifacts: number;
  typeDistribution: Record<Artifact['type'], number>;
  languageDistribution: Record<string, number>;
  averageSize: number;
  totalSize: number;
  artifactsThisWeek: number;
  artifactsThisMonth: number;
  mostUsedTags: Array<{
    tag: string;
    count: number;
  }>;
}

export interface ArtifactExecution {
  id: string;
  artifactId: string;
  status: 'pending' | 'running' | 'success' | 'error';
  startedAt: Date;
  completedAt?: Date;
  output?: string;
  error?: string;
  logs: Array<{
    level: 'info' | 'warn' | 'error';
    message: string;
    timestamp: Date;
  }>;
}

export interface ArtifactDependency {
  name: string;
  version: string;
  type: 'npm' | 'cdn' | 'local';
  url?: string;
  required: boolean;
}

export interface ArtifactTemplate {
  id: string;
  name: string;
  description: string;
  type: Artifact['type'];
  language?: string;
  content: string;
  tags: string[];
  category: string;
  popularity: number;
}

class ArtifactService {
  private readonly baseUrl = '/api/artifacts';

  // CRUD Operations
  async getArtifacts(filters?: ArtifactFilters): Promise<Artifact[]> {
    const response = await api.get<Artifact[]>(this.baseUrl, {
      params: {
        type: filters?.type,
        language: filters?.language,
        conversationId: filters?.conversationId,
        messageId: filters?.messageId,
        tags: filters?.tags,
        search: filters?.search,
        startDate: filters?.dateRange?.start?.toISOString(),
        endDate: filters?.dateRange?.end?.toISOString(),
        limit: filters?.limit,
        offset: filters?.offset,
        sortBy: filters?.sortBy || 'updatedAt',
        sortOrder: filters?.sortOrder || 'desc'
      }
    });

    return response.data.map(this.transformArtifact);
  }

  async getArtifact(id: string): Promise<Artifact> {
    const response = await api.get<Artifact>(`${this.baseUrl}/${id}`);
    return this.transformArtifact(response.data);
  }

  async createArtifact(artifact: Omit<Artifact, 'id' | 'createdAt' | 'updatedAt'>): Promise<Artifact> {
    const response = await api.post<Artifact>(this.baseUrl, {
      ...artifact,
      metadata: {
        size: artifact.content.length,
        version: 1,
        ...artifact.metadata
      }
    });

    return this.transformArtifact(response.data);
  }

  async updateArtifact(id: string, updates: Partial<Artifact>): Promise<Artifact> {
    const response = await api.patch<Artifact>(`${this.baseUrl}/${id}`, {
      ...updates,
      metadata: {
        ...updates.metadata,
        size: updates.content?.length || updates.metadata?.size
      }
    });

    return this.transformArtifact(response.data);
  }

  async deleteArtifact(id: string): Promise<void> {
    await api.delete(`${this.baseUrl}/${id}`);
  }

  async duplicateArtifact(id: string, newTitle?: string): Promise<Artifact> {
    const response = await api.post<Artifact>(`${this.baseUrl}/${id}/duplicate`, {
      title: newTitle
    });

    return this.transformArtifact(response.data);
  }

  // Conversation-specific operations
  async getArtifactsByConversation(conversationId: string): Promise<Artifact[]> {
    const response = await api.get<Artifact[]>(`${this.baseUrl}/conversation/${conversationId}`);
    return response.data.map(this.transformArtifact);
  }

  async getArtifactsByMessage(messageId: string): Promise<Artifact[]> {
    const response = await api.get<Artifact[]>(`${this.baseUrl}/message/${messageId}`);
    return response.data.map(this.transformArtifact);
  }

  // Version management
  async getVersions(id: string): Promise<ArtifactVersion[]> {
    const response = await api.get<ArtifactVersion[]>(`${this.baseUrl}/${id}/versions`);
    
    return response.data.map(version => ({
      ...version,
      createdAt: new Date(version.createdAt)
    }));
  }

  async getVersion(id: string, version: number): Promise<Artifact> {
    const response = await api.get<Artifact>(`${this.baseUrl}/${id}/versions/${version}`);
    return this.transformArtifact(response.data);
  }

  async createVersion(id: string, artifact: Artifact): Promise<ArtifactVersion> {
    const response = await api.post<ArtifactVersion>(`${this.baseUrl}/${id}/versions`, artifact);
    
    return {
      ...response.data,
      createdAt: new Date(response.data.createdAt)
    };
  }

  async deleteVersion(id: string, version: number): Promise<void> {
    await api.delete(`${this.baseUrl}/${id}/versions/${version}`);
  }

  async restoreVersion(id: string, version: number): Promise<Artifact> {
    const response = await api.post<Artifact>(`${this.baseUrl}/${id}/versions/${version}/restore`);
    return this.transformArtifact(response.data);
  }

  async compareVersions(id: string, v1: number, v2: number): Promise<{
    differences: Array<{
      type: 'addition' | 'deletion' | 'modification';
      lineNumber: number;
      oldContent?: string;
      newContent?: string;
    }>;
    summary: string;
  }> {
    const response = await api.get(`${this.baseUrl}/${id}/versions/compare`, {
      params: { v1, v2 }
    });

    return response.data;
  }

  // Execution and testing
  async executeArtifact(id: string, options?: {
    environment?: 'sandbox' | 'isolated' | 'preview';
    timeout?: number;
    parameters?: Record<string, any>;
  }): Promise<ArtifactExecution> {
    const response = await api.post<ArtifactExecution>(`${this.baseUrl}/${id}/execute`, options);
    
    return {
      ...response.data,
      startedAt: new Date(response.data.startedAt),
      completedAt: response.data.completedAt ? new Date(response.data.completedAt) : undefined,
      logs: response.data.logs.map(log => ({
        ...log,
        timestamp: new Date(log.timestamp)
      }))
    };
  }

  async getExecutionStatus(executionId: string): Promise<ArtifactExecution> {
    const response = await api.get<ArtifactExecution>(`${this.baseUrl}/executions/${executionId}`);
    
    return {
      ...response.data,
      startedAt: new Date(response.data.startedAt),
      completedAt: response.data.completedAt ? new Date(response.data.completedAt) : undefined,
      logs: response.data.logs.map(log => ({
        ...log,
        timestamp: new Date(log.timestamp)
      }))
    };
  }

  async cancelExecution(executionId: string): Promise<void> {
    await api.delete(`${this.baseUrl}/executions/${executionId}`);
  }

  async validateArtifact(id: string): Promise<{
    valid: boolean;
    errors: Array<{
      line: number;
      column: number;
      message: string;
      severity: 'error' | 'warning' | 'info';
    }>;
    warnings: Array<{
      line: number;
      column: number;
      message: string;
      suggestion?: string;
    }>;
    performance: {
      complexity: number;
      maintainability: number;
      readability: number;
    };
  }> {
    const response = await api.post(`${this.baseUrl}/${id}/validate`);
    return response.data;
  }

  // Dependencies management
  async getDependencies(id: string): Promise<ArtifactDependency[]> {
    const response = await api.get<ArtifactDependency[]>(`${this.baseUrl}/${id}/dependencies`);
    return response.data;
  }

  async addDependency(id: string, dependency: Omit<ArtifactDependency, 'required'>): Promise<void> {
    await api.post(`${this.baseUrl}/${id}/dependencies`, dependency);
  }

  async removeDependency(id: string, dependencyName: string): Promise<void> {
    await api.delete(`${this.baseUrl}/${id}/dependencies/${dependencyName}`);
  }

  async updateDependency(id: string, dependencyName: string, updates: Partial<ArtifactDependency>): Promise<void> {
    await api.patch(`${this.baseUrl}/${id}/dependencies/${dependencyName}`, updates);
  }

  async checkDependencyUpdates(id: string): Promise<Array<{
    name: string;
    currentVersion: string;
    latestVersion: string;
    updateAvailable: boolean;
    breaking: boolean;
  }>> {
    const response = await api.get(`${this.baseUrl}/${id}/dependencies/check-updates`);
    return response.data;
  }

  // Search and discovery
  async searchArtifacts(query: string, filters?: Omit<ArtifactFilters, 'search'>): Promise<Artifact[]> {
    const response = await api.get<Artifact[]>(`${this.baseUrl}/search`, {
      params: {
        q: query,
        ...filters,
        startDate: filters?.dateRange?.start?.toISOString(),
        endDate: filters?.dateRange?.end?.toISOString()
      }
    });

    return response.data.map(this.transformArtifact);
  }

  async getSimilarArtifacts(id: string, limit: number = 5): Promise<Array<Artifact & { similarity: number }>> {
    const response = await api.get(`${this.baseUrl}/${id}/similar`, {
      params: { limit }
    });

    return response.data.map((item: any) => ({
      ...this.transformArtifact(item),
      similarity: item.similarity
    }));
  }

  async getRecommendedArtifacts(userId?: string, limit: number = 10): Promise<Artifact[]> {
    const response = await api.get<Artifact[]>(`${this.baseUrl}/recommended`, {
      params: { userId, limit }
    });

    return response.data.map(this.transformArtifact);
  }

  // Templates
  async getTemplates(category?: string): Promise<ArtifactTemplate[]> {
    const response = await api.get<ArtifactTemplate[]>(`${this.baseUrl}/templates`, {
      params: { category }
    });

    return response.data;
  }

  async createFromTemplate(templateId: string, customizations?: {
    title?: string;
    variables?: Record<string, string>;
  }): Promise<Artifact> {
    const response = await api.post<Artifact>(`${this.baseUrl}/templates/${templateId}/create`, customizations);
    return this.transformArtifact(response.data);
  }

  async saveAsTemplate(id: string, template: Omit<ArtifactTemplate, 'id' | 'popularity'>): Promise<ArtifactTemplate> {
    const response = await api.post<ArtifactTemplate>(`${this.baseUrl}/${id}/save-as-template`, template);
    return response.data;
  }

  // Analytics and stats
  async getStats(): Promise<ArtifactStats> {
    const response = await api.get<ArtifactStats>(`${this.baseUrl}/stats`);
    return response.data;
  }

  async getUsageAnalytics(id: string, timeframe: 'day' | 'week' | 'month' = 'week'): Promise<{
    views: number;
    executions: number;
    forks: number;
    timeline: Array<{
      date: Date;
      views: number;
      executions: number;
    }>;
  }> {
    const response = await api.get(`${this.baseUrl}/${id}/analytics`, {
      params: { timeframe }
    });

    return {
      ...response.data,
      timeline: response.data.timeline.map((point: any) => ({
        ...point,
        date: new Date(point.date)
      }))
    };
  }

  // Export/Import
  async exportArtifact(id: string, format: 'json' | 'zip' | 'tar' = 'json'): Promise<Blob> {
    const response = await api.get(`${this.baseUrl}/${id}/export`, {
      params: { format },
      headers: {
        'Accept': format === 'json' ? 'application/json' : 'application/octet-stream'
      }
    });

    return new Blob([JSON.stringify(response.data)], {
      type: format === 'json' ? 'application/json' : 'application/octet-stream'
    });
  }

  async importArtifact(file: File): Promise<Artifact> {
    const response = await api.upload<Artifact>(`${this.baseUrl}/import`, file);
    return this.transformArtifact(response.data);
  }

  async exportMultiple(ids: string[], format: 'json' | 'zip' = 'zip'): Promise<Blob> {
    const response = await api.post(`${this.baseUrl}/export-multiple`, 
      { ids, format },
      {
        headers: {
          'Accept': 'application/octet-stream'
        }
      }
    );

    return new Blob([JSON.stringify(response.data)], {
      type: 'application/octet-stream'
    });
  }

  // Collaboration
  async shareArtifact(id: string, options: {
    permissions: 'view' | 'edit' | 'execute';
    expiresAt?: Date;
    password?: string;
  }): Promise<{ shareId: string; url: string }> {
    const response = await api.post(`${this.baseUrl}/${id}/share`, {
      ...options,
      expiresAt: options.expiresAt?.toISOString()
    });

    return response.data;
  }

  async getSharedArtifact(shareId: string, password?: string): Promise<Artifact> {
    const response = await api.get<Artifact>(`${this.baseUrl}/shared/${shareId}`, {
      params: { password }
    });

    return this.transformArtifact(response.data);
  }

  async revokeShare(shareId: string): Promise<void> {
    await api.delete(`${this.baseUrl}/shared/${shareId}`);
  }

  // Code improvement and AI assistance
  async improveCode(id: string, instructions?: string): Promise<{
    improvedContent: string;
    changes: Array<{
      type: 'addition' | 'deletion' | 'modification';
      line: number;
      description: string;
    }>;
    explanation: string;
  }> {
    const response = await api.post(`${this.baseUrl}/${id}/improve`, {
      instructions
    });

    return response.data;
  }

  async explainCode(id: string): Promise<{
    explanation: string;
    breakdown: Array<{
      section: string;
      explanation: string;
      importance: 'low' | 'medium' | 'high';
    }>;
  }> {
    const response = await api.post(`${this.baseUrl}/${id}/explain`);
    return response.data;
  }

  async generateTests(id: string): Promise<{
    testCode: string;
    framework: string;
    coverage: Array<{
      function: string;
      covered: boolean;
      testCase: string;
    }>;
  }> {
    const response = await api.post(`${this.baseUrl}/${id}/generate-tests`);
    return response.data;
  }

  async optimizePerformance(id: string): Promise<{
    optimizedContent: string;
    improvements: Array<{
      type: 'performance' | 'memory' | 'size';
      description: string;
      impact: 'low' | 'medium' | 'high';
    }>;
    metrics: {
      before: Record<string, number>;
      after: Record<string, number>;
    };
  }> {
    const response = await api.post(`${this.baseUrl}/${id}/optimize`);
    return response.data;
  }

  // Utility methods
  private transformArtifact(data: any): Artifact {
    return {
      ...data,
      createdAt: new Date(data.createdAt),
      updatedAt: new Date(data.updatedAt),
      metadata: {
        ...data.metadata,
        execution: data.metadata?.execution ? {
          ...data.metadata.execution,
          executedAt: data.metadata.execution.executedAt ? 
            new Date(data.metadata.execution.executedAt) : undefined
        } : undefined
      }
    };
  }

  getFileExtension(type: Artifact['type'], language?: string): string {
    switch (type) {
      case 'html': return 'html';
      case 'react': return 'jsx';
      case 'markdown': return 'md';
      case 'svg': return 'svg';
      case 'mermaid': return 'mmd';
      case 'code':
        switch (language) {
          case 'javascript': return 'js';
          case 'typescript': return 'ts';
          case 'python': return 'py';
          case 'css': return 'css';
          case 'json': return 'json';
          case 'html': return 'html';
          case 'sql': return 'sql';
          default: return 'txt';
        }
      default: return 'txt';
    }
  }

  getMimeType(type: Artifact['type'], language?: string): string {
    switch (type) {
      case 'html': return 'text/html';
      case 'react': return 'text/jsx';
      case 'markdown': return 'text/markdown';
      case 'svg': return 'image/svg+xml';
      case 'mermaid': return 'text/plain';
      case 'code':
        switch (language) {
          case 'javascript': return 'text/javascript';
          case 'typescript': return 'text/typescript';
          case 'python': return 'text/x-python';
          case 'css': return 'text/css';
          case 'json': return 'application/json';
          case 'html': return 'text/html';
          case 'sql': return 'text/x-sql';
          default: return 'text/plain';
        }
      default: return 'text/plain';
    }
  }

  estimateComplexity(content: string, type: Artifact['type']): number {
    // Simple complexity estimation based on content analysis
    const lines = content.split('\n').length;
    const chars = content.length;
    const functions = (content.match(/function|def|=>|class/g) || []).length;
    const conditions = (content.match(/if|else|switch|case|for|while/g) || []).length;
    
    let complexity = Math.log(lines) + Math.log(chars / 100) + functions * 2 + conditions * 1.5;
    
    // Type-specific adjustments
    switch (type) {
      case 'react':
        complexity += (content.match(/useState|useEffect|useCallback/g) || []).length;
        break;
      case 'html':
        complexity += (content.match(/<[^>]+>/g) || []).length * 0.1;
        break;
    }
    
    return Math.min(Math.max(Math.round(complexity), 1), 10);
  }
}

export const artifactService = new ArtifactService();