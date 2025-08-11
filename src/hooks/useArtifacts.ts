import { useState, useEffect, useCallback, useMemo } from 'react';
import { artifactService } from '../services/artifactService';
import { useLocalStorage } from './useLocalStorage';
import { Artifact, ArtifactType, ArtifactStatus } from '../types/artifacts';

interface UseArtifactsOptions {
  conversationId?: string;
  messageId?: string;
  autoSave?: boolean;
  autoSaveDelay?: number;
}

interface UseArtifactsReturn {
  // State
  artifacts: Artifact[];
  currentArtifact: Artifact | null;
  loading: boolean;
  saving: boolean;
  error: Error | null;
  
  // Actions
  createArtifact: (artifact: Omit<Artifact, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Artifact>;
  updateArtifact: (id: string, updates: Partial<Artifact>) => Promise<void>;
  deleteArtifact: (id: string) => Promise<void>;
  duplicateArtifact: (id: string) => Promise<Artifact>;
  setCurrentArtifact: (artifact: Artifact | null) => void;
  
  // Content operations
  updateContent: (id: string, content: string) => Promise<void>;
  updateTitle: (id: string, title: string) => Promise<void>;
  updateMetadata: (id: string, metadata: Record<string, any>) => Promise<void>;
  
  // Execution and rendering
  executeArtifact: (id: string) => Promise<any>;
  validateArtifact: (artifact: Artifact) => Promise<{ isValid: boolean; errors: string[] }>;
  
  // Search and filtering
  searchArtifacts: (query: string) => Artifact[];
  filterByType: (type: ArtifactType) => Artifact[];
  filterByStatus: (status: ArtifactStatus) => Artifact[];
  
  // Utilities
  getArtifactById: (id: string) => Artifact | undefined;
  getArtifactsByMessage: (messageId: string) => Artifact[];
  getArtifactsByConversation: (conversationId: string) => Artifact[];
  refreshArtifacts: () => Promise<void>;
  
  // History and versioning
  getArtifactHistory: (id: string) => Promise<Artifact[]>;
  revertToVersion: (id: string, version: number) => Promise<void>;
  
  // Export and sharing
  exportArtifact: (id: string, format: 'json' | 'html' | 'md') => Promise<string>;
  shareArtifact: (id: string) => Promise<string>;
}

let autoSaveTimeouts: Map<string, NodeJS.Timeout> = new Map();

export const useArtifacts = (options: UseArtifactsOptions = {}): UseArtifactsReturn => {
  const {
    conversationId,
    messageId,
    autoSave = true,
    autoSaveDelay = 2000
  } = options;

  // State
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [currentArtifact, setCurrentArtifactState] = useState<Artifact | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  // Local storage for draft artifacts
  const [draftArtifacts, setDraftArtifacts] = useLocalStorage<Record<string, Partial<Artifact>>>('artifact-drafts', {});

  // Load artifacts on mount and when dependencies change
  useEffect(() => {
    refreshArtifacts();
  }, [conversationId, messageId]);

  // Auto-save current artifact
  useEffect(() => {
    if (currentArtifact && autoSave && currentArtifact.status === 'draft') {
      const timeoutId = setTimeout(async () => {
        try {
          await updateArtifact(currentArtifact.id, currentArtifact);
        } catch (error) {
          console.error('Auto-save failed:', error);
        }
      }, autoSaveDelay);

      autoSaveTimeouts.set(currentArtifact.id, timeoutId);

      return () => {
        const existingTimeout = autoSaveTimeouts.get(currentArtifact.id);
        if (existingTimeout) {
          clearTimeout(existingTimeout);
          autoSaveTimeouts.delete(currentArtifact.id);
        }
      };
    }
  }, [currentArtifact, autoSave, autoSaveDelay]);

  // Refresh artifacts
  const refreshArtifacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      let fetchedArtifacts: Artifact[];
      
      if (messageId) {
        fetchedArtifacts = await artifactService.getByMessage(messageId);
      } else if (conversationId) {
        fetchedArtifacts = await artifactService.getByConversation(conversationId);
      } else {
        fetchedArtifacts = await artifactService.getAll();
      }
      
      setArtifacts(fetchedArtifacts);
    } catch (err) {
      setError(err as Error);
      console.error('Error fetching artifacts:', err);
    } finally {
      setLoading(false);
    }
  }, [conversationId, messageId]);

  // Create new artifact
  const createArtifact = useCallback(async (artifactData: Omit<Artifact, 'id' | 'createdAt' | 'updatedAt'>) => {
    setError(null);
    
    try {
      const newArtifact = await artifactService.create({
        ...artifactData,
        conversationId: artifactData.conversationId || conversationId,
        messageId: artifactData.messageId || messageId,
        status: artifactData.status || 'draft'
      });
      
      setArtifacts(prev => [newArtifact, ...prev]);
      setCurrentArtifactState(newArtifact);
      
      return newArtifact;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }, [conversationId, messageId]);

  // Update artifact
  const updateArtifact = useCallback(async (id: string, updates: Partial<Artifact>) => {
    setError(null);
    setSaving(true);
    
    try {
      const updatedArtifact = await artifactService.update(id, updates);
      
      setArtifacts(prev => 
        prev.map(artifact => 
          artifact.id === id ? updatedArtifact : artifact
        )
      );
      
      if (currentArtifact?.id === id) {
        setCurrentArtifactState(updatedArtifact);
      }
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [currentArtifact]);

  // Delete artifact
  const deleteArtifact = useCallback(async (id: string) => {
    setError(null);
    
    try {
      await artifactService.delete(id);
      
      setArtifacts(prev => prev.filter(artifact => artifact.id !== id));
      
      if (currentArtifact?.id === id) {
        setCurrentArtifactState(null);
      }
      
      // Clear draft if exists
      setDraftArtifacts(prev => {
        const updated = { ...prev };
        delete updated[id];
        return updated;
      });
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }, [currentArtifact, setDraftArtifacts]);

  // Duplicate artifact
  const duplicateArtifact = useCallback(async (id: string) => {
    const originalArtifact = artifacts.find(a => a.id === id);
    if (!originalArtifact) {
      throw new Error('Artifact not found');
    }
    
    const duplicatedArtifact = await createArtifact({
      ...originalArtifact,
      title: `${originalArtifact.title} (Copy)`,
      status: 'draft'
    });
    
    return duplicatedArtifact;
  }, [artifacts, createArtifact]);

  // Set current artifact with draft management
  const setCurrentArtifact = useCallback((artifact: Artifact | null) => {
    // Save current artifact as draft if it has unsaved changes
    if (currentArtifact && currentArtifact.status === 'draft') {
      setDraftArtifacts(prev => ({
        ...prev,
        [currentArtifact.id]: currentArtifact
      }));
    }
    
    // Load draft if available
    if (artifact && draftArtifacts[artifact.id]) {
      const draftData = draftArtifacts[artifact.id];
      setCurrentArtifactState({
        ...artifact,
        ...draftData
      });
    } else {
      setCurrentArtifactState(artifact);
    }
  }, [currentArtifact, draftArtifacts, setDraftArtifacts]);

  // Content operations
  const updateContent = useCallback(async (id: string, content: string) => {
    await updateArtifact(id, { content });
  }, [updateArtifact]);

  const updateTitle = useCallback(async (id: string, title: string) => {
    await updateArtifact(id, { title });
  }, [updateArtifact]);

  const updateMetadata = useCallback(async (id: string, metadata: Record<string, any>) => {
    await updateArtifact(id, { metadata });
  }, [updateArtifact]);

  // Execute artifact
  const executeArtifact = useCallback(async (id: string) => {
    const artifact = artifacts.find(a => a.id === id);
    if (!artifact) {
      throw new Error('Artifact not found');
    }
    
    setError(null);
    
    try {
      const result = await artifactService.execute(artifact);
      await updateArtifact(id, { 
        status: 'executed',
        lastExecutedAt: new Date().toISOString(),
        executionResult: result
      });
      return result;
    } catch (err) {
      await updateArtifact(id, { 
        status: 'error',
        executionError: (err as Error).message
      });
      setError(err as Error);
      throw err;
    }
  }, [artifacts, updateArtifact]);

  // Validate artifact
  const validateArtifact = useCallback(async (artifact: Artifact) => {
    try {
      const validation = await artifactService.validate(artifact);
      return validation;
    } catch (err) {
      return {
        isValid: false,
        errors: [(err as Error).message]
      };
    }
  }, []);

  // Search and filtering
  const searchArtifacts = useCallback((query: string) => {
    const lowercaseQuery = query.toLowerCase();
    return artifacts.filter(artifact => 
      artifact.title.toLowerCase().includes(lowercaseQuery) ||
      artifact.content.toLowerCase().includes(lowercaseQuery) ||
      artifact.type.toLowerCase().includes(lowercaseQuery)
    );
  }, [artifacts]);

  const filterByType = useCallback((type: ArtifactType) => {
    return artifacts.filter(artifact => artifact.type === type);
  }, [artifacts]);

  const filterByStatus = useCallback((status: ArtifactStatus) => {
    return artifacts.filter(artifact => artifact.status === status);
  }, [artifacts]);

  // Utilities
  const getArtifactById = useCallback((id: string) => {
    return artifacts.find(artifact => artifact.id === id);
  }, [artifacts]);

  const getArtifactsByMessage = useCallback((messageId: string) => {
    return artifacts.filter(artifact => artifact.messageId === messageId);
  }, [artifacts]);

  const getArtifactsByConversation = useCallback((conversationId: string) => {
    return artifacts.filter(artifact => artifact.conversationId === conversationId);
  }, [artifacts]);

  // History and versioning
  const getArtifactHistory = useCallback(async (id: string) => {
    try {
      return await artifactService.getHistory(id);
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }, []);

  const revertToVersion = useCallback(async (id: string, version: number) => {
    try {
      const revertedArtifact = await artifactService.revertToVersion(id, version);
      await updateArtifact(id, revertedArtifact);
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }, [updateArtifact]);

  // Export and sharing
  const exportArtifact = useCallback(async (id: string, format: 'json' | 'html' | 'md') => {
    const artifact = artifacts.find(a => a.id === id);
    if (!artifact) {
      throw new Error('Artifact not found');
    }
    
    try {
      return await artifactService.export(artifact, format);
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }, [artifacts]);

  const shareArtifact = useCallback(async (id: string) => {
    try {
      const shareUrl = await artifactService.createShareLink(id);
      return shareUrl;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }, []);

  // Computed values
  const artifactStats = useMemo(() => {
    const stats = {
      total: artifacts.length,
      byType: {} as Record<ArtifactType, number>,
      byStatus: {} as Record<ArtifactStatus, number>
    };
    
    artifacts.forEach(artifact => {
      stats.byType[artifact.type] = (stats.byType[artifact.type] || 0) + 1;
      stats.byStatus[artifact.status] = (stats.byStatus[artifact.status] || 0) + 1;
    });
    
    return stats;
  }, [artifacts]);

  const recentArtifacts = useMemo(() => {
    return [...artifacts]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 10);
  }, [artifacts]);

  const favoriteArtifacts = useMemo(() => {
    return artifacts.filter(artifact => artifact.metadata?.isFavorite);
  }, [artifacts]);

  return {
    // State
    artifacts,
    currentArtifact,
    loading,
    saving,
    error,
    
    // Actions
    createArtifact,
    updateArtifact,
    deleteArtifact,
    duplicateArtifact,
    setCurrentArtifact,
    
    // Content operations
    updateContent,
    updateTitle,
    updateMetadata,
    
    // Execution and rendering
    executeArtifact,
    validateArtifact,
    
    // Search and filtering
    searchArtifacts,
    filterByType,
    filterByStatus,
    
    // Utilities
    getArtifactById,
    getArtifactsByMessage,
    getArtifactsByConversation,
    refreshArtifacts,
    
    // History and versioning
    getArtifactHistory,
    revertToVersion,
    
    // Export and sharing
    exportArtifact,
    shareArtifact,
    
    // Computed values (bonus)
    stats: artifactStats,
    recentArtifacts,
    favoriteArtifacts
  };
};

// Helper hook for managing a single artifact
export const useArtifact = (artifactId?: string) => {
  const {
    artifacts,
    currentArtifact,
    setCurrentArtifact,
    updateArtifact,
    executeArtifact,
    validateArtifact,
    getArtifactById,
    ...rest
  } = useArtifacts();

  useEffect(() => {
    if (artifactId) {
      const artifact = getArtifactById(artifactId);
      if (artifact) {
        setCurrentArtifact(artifact);
      }
    }
  }, [artifactId, getArtifactById, setCurrentArtifact]);

  return {
    artifact: currentArtifact,
    updateArtifact: currentArtifact 
      ? (updates: Partial<Artifact>) => updateArtifact(currentArtifact.id, updates)
      : undefined,
    executeArtifact: currentArtifact 
      ? () => executeArtifact(currentArtifact.id)
      : undefined,
    validateArtifact: currentArtifact 
      ? () => validateArtifact(currentArtifact)
      : undefined,
    ...rest
  };
};

// Hook for artifact templates
export const useArtifactTemplates = () => {
  const [templates, setTemplates] = useState<Partial<Artifact>[]>([]);
  
  useEffect(() => {
    // Load artifact templates
    const loadTemplates = async () => {
      try {
        const loadedTemplates = await artifactService.getTemplates();
        setTemplates(loadedTemplates);
      } catch (error) {
        console.error('Error loading templates:', error);
      }
    };
    
    loadTemplates();
  }, []);
  
  const createFromTemplate = useCallback(async (templateId: string, customData: Partial<Artifact> = {}) => {
    const template = templates.find(t => t.id === templateId);
    if (!template) {
      throw new Error('Template not found');
    }
    
    const artifactData = {
      ...template,
      ...customData,
      title: customData.title || `${template.title} (from template)`,
      status: 'draft' as ArtifactStatus
    };
    
    delete artifactData.id;
    return artifactData;
  }, [templates]);
  
  return {
    templates,
    createFromTemplate
  };
};