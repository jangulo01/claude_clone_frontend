import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { Artifact, ArtifactVersion, ArtifactExecution } from '../services/artifactService';

interface ArtifactState {
  // Current state
  artifacts: Record<string, Artifact>;
  versions: Record<string, ArtifactVersion[]>; // artifactId -> versions
  executions: Record<string, ArtifactExecution>; // executionId -> execution
  
  // UI state
  loading: boolean;
  saving: boolean;
  executing: boolean;
  error: string | null;
  
  // Current selections
  selectedArtifactId: string | null;
  selectedVersions: Record<string, number>; // artifactId -> selectedVersion
  
  // Filters and search
  filters: {
    search: string;
    type: Artifact['type'] | 'all';
    language: string | 'all';
    tags: string[];
    conversationId: string | null;
    sortBy: 'createdAt' | 'updatedAt' | 'title' | 'type' | 'size';
    sortOrder: 'asc' | 'desc';
    viewMode: 'grid' | 'list';
  };
  
  // Editor state
  editor: {
    activeArtifactId: string | null;
    isEditing: boolean;
    hasUnsavedChanges: boolean;
    autoSave: boolean;
    previewMode: 'code' | 'preview' | 'split';
  };
  
  // Gallery state
  gallery: {
    selectedItems: Set<string>;
    showDetails: boolean;
    groupBy: 'none' | 'type' | 'conversation' | 'date';
  };
  
  // Settings
  settings: {
    autoSave: boolean;
    autoSaveInterval: number; // seconds
    enableVersioning: boolean;
    maxVersions: number;
    defaultPreviewMode: 'code' | 'preview' | 'split';
    editorTheme: 'light' | 'dark';
    fontSize: number;
    tabSize: number;
    wordWrap: boolean;
    minimap: boolean;
    showLineNumbers: boolean;
  };
  
  // Statistics
  stats: {
    totalArtifacts: number;
    typeDistribution: Record<Artifact['type'], number>;
    languageDistribution: Record<string, number>;
    totalSize: number;
    averageSize: number;
    artifactsThisWeek: number;
    artifactsThisMonth: number;
    lastActivity?: Date;
  };
}

interface ArtifactActions {
  // Artifact management
  addArtifact: (artifact: Artifact) => void;
  updateArtifact: (id: string, updates: Partial<Artifact>) => void;
  removeArtifact: (id: string) => void;
  setArtifacts: (artifacts: Artifact[]) => void;
  duplicateArtifact: (id: string, newTitle?: string) => Artifact | null;
  
  // Selection management
  setSelectedArtifact: (id: string | null) => void;
  selectMultiple: (ids: string[]) => void;
  clearSelection: () => void;
  toggleSelection: (id: string) => void;
  
  // Version management
  addVersion: (artifactId: string, version: ArtifactVersion) => void;
  setVersions: (artifactId: string, versions: ArtifactVersion[]) => void;
  selectVersion: (artifactId: string, version: number) => void;
  getSelectedVersion: (artifactId: string) => ArtifactVersion | null;
  
  // Execution management
  addExecution: (execution: ArtifactExecution) => void;
  updateExecution: (id: string, updates: Partial<ArtifactExecution>) => void;
  removeExecution: (id: string) => void;
  
  // UI state management
  setLoading: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
  setExecuting: (executing: boolean) => void;
  setError: (error: string | null) => void;
  
  // Editor state
  setActiveArtifact: (id: string | null) => void;
  setEditing: (isEditing: boolean) => void;
  setUnsavedChanges: (hasChanges: boolean) => void;
  setPreviewMode: (mode: 'code' | 'preview' | 'split') => void;
  
  // Filters and search
  setFilters: (filters: Partial<ArtifactState['filters']>) => void;
  clearFilters: () => void;
  
  // Gallery state
  setGallerySettings: (settings: Partial<ArtifactState['gallery']>) => void;
  
  // Settings
  updateSettings: (settings: Partial<ArtifactState['settings']>) => void;
  resetSettings: () => void;
  
  // Statistics
  updateStats: (stats: Partial<ArtifactState['stats']>) => void;
  recalculateStats: () => void;
  
  // Utility actions
  getArtifact: (id: string) => Artifact | null;
  getFilteredArtifacts: () => Artifact[];
  getArtifactsByType: (type: Artifact['type']) => Artifact[];
  getArtifactsByConversation: (conversationId: string) => Artifact[];
  searchArtifacts: (query: string) => Artifact[];
  exportArtifacts: (ids: string[]) => any[];
  importArtifacts: (artifacts: Artifact[]) => void;
  clearAll: () => void;
}

type ArtifactStore = ArtifactState & ArtifactActions;

const defaultFilters: ArtifactState['filters'] = {
  search: '',
  type: 'all',
  language: 'all',
  tags: [],
  conversationId: null,
  sortBy: 'updatedAt',
  sortOrder: 'desc',
  viewMode: 'grid'
};

const defaultEditor: ArtifactState['editor'] = {
  activeArtifactId: null,
  isEditing: false,
  hasUnsavedChanges: false,
  autoSave: true,
  previewMode: 'split'
};

const defaultGallery: ArtifactState['gallery'] = {
  selectedItems: new Set(),
  showDetails: false,
  groupBy: 'none'
};

const defaultSettings: ArtifactState['settings'] = {
  autoSave: true,
  autoSaveInterval: 5,
  enableVersioning: true,
  maxVersions: 10,
  defaultPreviewMode: 'split',
  editorTheme: 'light',
  fontSize: 14,
  tabSize: 2,
  wordWrap: true,
  minimap: true,
  showLineNumbers: true
};

const defaultStats: ArtifactState['stats'] = {
  totalArtifacts: 0,
  typeDistribution: {
    code: 0,
    html: 0,
    react: 0,
    markdown: 0,
    svg: 0,
    mermaid: 0
  },
  languageDistribution: {},
  totalSize: 0,
  averageSize: 0,
  artifactsThisWeek: 0,
  artifactsThisMonth: 0
};

export const artifactStore = create<ArtifactStore>()(
  subscribeWithSelector(
    persist(
      immer((set, get) => ({
        // Initial state
        artifacts: {},
        versions: {},
        executions: {},
        loading: false,
        saving: false,
        executing: false,
        error: null,
        selectedArtifactId: null,
        selectedVersions: {},
        filters: defaultFilters,
        editor: defaultEditor,
        gallery: defaultGallery,
        settings: defaultSettings,
        stats: defaultStats,

        // Artifact management
        addArtifact: (artifact) => set((state) => {
          state.artifacts[artifact.id] = artifact;
          state.versions[artifact.id] = [];
          state.error = null;
          
          // Update stats
          get().recalculateStats();
          state.stats.lastActivity = new Date();
        }),

        updateArtifact: (id, updates) => set((state) => {
          if (state.artifacts[id]) {
            const oldArtifact = state.artifacts[id];
            state.artifacts[id] = {
              ...oldArtifact,
              ...updates,
              updatedAt: new Date()
            };
            
            // If versioning is enabled and content changed, create version
            if (state.settings.enableVersioning && updates.content && updates.content !== oldArtifact.content) {
              const newVersion: ArtifactVersion = {
                version: (state.versions[id]?.length || 0) + 1,
                content: oldArtifact.content,
                title: oldArtifact.title,
                description: `Version ${(state.versions[id]?.length || 0) + 1}`,
                createdAt: new Date(),
                changes: [] // Would be calculated by diff algorithm
              };
              
              if (!state.versions[id]) state.versions[id] = [];
              state.versions[id].push(newVersion);
              
              // Trim versions if exceeding max
              if (state.versions[id].length > state.settings.maxVersions) {
                state.versions[id] = state.versions[id].slice(-state.settings.maxVersions);
              }
            }
            
            state.stats.lastActivity = new Date();
            get().recalculateStats();
          }
        }),

        removeArtifact: (id) => set((state) => {
          delete state.artifacts[id];
          delete state.versions[id];
          delete state.selectedVersions[id];
          
          if (state.selectedArtifactId === id) {
            state.selectedArtifactId = null;
          }
          
          if (state.editor.activeArtifactId === id) {
            state.editor.activeArtifactId = null;
            state.editor.isEditing = false;
            state.editor.hasUnsavedChanges = false;
          }
          
          // Remove from gallery selection
          state.gallery.selectedItems.delete(id);
          
          get().recalculateStats();
        }),

        setArtifacts: (artifacts) => set((state) => {
          state.artifacts = {};
          artifacts.forEach(artifact => {
            state.artifacts[artifact.id] = artifact;
            if (!state.versions[artifact.id]) {
              state.versions[artifact.id] = [];
            }
          });
          get().recalculateStats();
        }),

        duplicateArtifact: (id, newTitle) => {
          const artifact = get().artifacts[id];
          if (!artifact) return null;
          
          const duplicated: Artifact = {
            ...artifact,
            id: `artifact_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            title: newTitle || `${artifact.title} (Copy)`,
            createdAt: new Date(),
            updatedAt: new Date(),
            metadata: {
              ...artifact.metadata,
              parentId: artifact.id,
              version: 1
            }
          };
          
          get().addArtifact(duplicated);
          return duplicated;
        },

        // Selection management
        setSelectedArtifact: (id) => set((state) => {
          state.selectedArtifactId = id;
          state.error = null;
        }),

        selectMultiple: (ids) => set((state) => {
          state.gallery.selectedItems.clear();
          ids.forEach(id => state.gallery.selectedItems.add(id));
        }),

        clearSelection: () => set((state) => {
          state.gallery.selectedItems.clear();
        }),

        toggleSelection: (id) => set((state) => {
          if (state.gallery.selectedItems.has(id)) {
            state.gallery.selectedItems.delete(id);
          } else {
            state.gallery.selectedItems.add(id);
          }
        }),

        // Version management
        addVersion: (artifactId, version) => set((state) => {
          if (!state.versions[artifactId]) {
            state.versions[artifactId] = [];
          }
          state.versions[artifactId].push(version);
          
          // Trim if exceeding max
          if (state.versions[artifactId].length > state.settings.maxVersions) {
            state.versions[artifactId] = state.versions[artifactId].slice(-state.settings.maxVersions);
          }
        }),

        setVersions: (artifactId, versions) => set((state) => {
          state.versions[artifactId] = versions;
        }),

        selectVersion: (artifactId, version) => set((state) => {
          state.selectedVersions[artifactId] = version;
        }),

        getSelectedVersion: (artifactId) => {
          const state = get();
          const selectedVersion = state.selectedVersions[artifactId];
          if (selectedVersion && state.versions[artifactId]) {
            return state.versions[artifactId].find(v => v.version === selectedVersion) || null;
          }
          return null;
        },

        // Execution management
        addExecution: (execution) => set((state) => {
          state.executions[execution.id] = execution;
        }),

        updateExecution: (id, updates) => set((state) => {
          if (state.executions[id]) {
            state.executions[id] = { ...state.executions[id], ...updates };
          }
        }),

        removeExecution: (id) => set((state) => {
          delete state.executions[id];
        }),

        // UI state management
        setLoading: (loading) => set((state) => {
          state.loading = loading;
        }),

        setSaving: (saving) => set((state) => {
          state.saving = saving;
        }),

        setExecuting: (executing) => set((state) => {
          state.executing = executing;
        }),

        setError: (error) => set((state) => {
          state.error = error;
        }),

        // Editor state
        setActiveArtifact: (id) => set((state) => {
          state.editor.activeArtifactId = id;
          if (!id) {
            state.editor.isEditing = false;
            state.editor.hasUnsavedChanges = false;
          }
        }),

        setEditing: (isEditing) => set((state) => {
          state.editor.isEditing = isEditing;
        }),

        setUnsavedChanges: (hasChanges) => set((state) => {
          state.editor.hasUnsavedChanges = hasChanges;
        }),

        setPreviewMode: (mode) => set((state) => {
          state.editor.previewMode = mode;
        }),

        // Filters and search
        setFilters: (filters) => set((state) => {
          state.filters = { ...state.filters, ...filters };
        }),

        clearFilters: () => set((state) => {
          state.filters = defaultFilters;
        }),

        // Gallery state
        setGallerySettings: (settings) => set((state) => {
          state.gallery = { ...state.gallery, ...settings };
        }),

        // Settings
        updateSettings: (settings) => set((state) => {
          state.settings = { ...state.settings, ...settings };
        }),

        resetSettings: () => set((state) => {
          state.settings = defaultSettings;
        }),

        // Statistics
        updateStats: (stats) => set((state) => {
          state.stats = { ...state.stats, ...stats };
        }),

        recalculateStats: () => set((state) => {
          const artifacts = Object.values(state.artifacts);
          const now = new Date();
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          
          // Reset type distribution
          const typeDistribution: Record<Artifact['type'], number> = {
            code: 0,
            html: 0,
            react: 0,
            markdown: 0,
            svg: 0,
            mermaid: 0
          };
          
          const languageDistribution: Record<string, number> = {};
          let totalSize = 0;
          let artifactsThisWeek = 0;
          let artifactsThisMonth = 0;
          
          artifacts.forEach(artifact => {
            // Type distribution
            typeDistribution[artifact.type]++;
            
            // Language distribution
            if (artifact.language) {
              languageDistribution[artifact.language] = (languageDistribution[artifact.language] || 0) + 1;
            }
            
            // Size
            totalSize += artifact.content.length;
            
            // Time-based counts
            const createdAt = new Date(artifact.createdAt);
            if (createdAt > weekAgo) artifactsThisWeek++;
            if (createdAt > monthAgo) artifactsThisMonth++;
          });
          
          state.stats = {
            totalArtifacts: artifacts.length,
            typeDistribution,
            languageDistribution,
            totalSize,
            averageSize: artifacts.length > 0 ? totalSize / artifacts.length : 0,
            artifactsThisWeek,
            artifactsThisMonth,
            lastActivity: state.stats.lastActivity
          };
        }),

        // Utility actions
        getArtifact: (id) => {
          const state = get();
          return state.artifacts[id] || null;
        },

        getFilteredArtifacts: () => {
          const state = get();
          const { artifacts, filters } = state;
          let filtered = Object.values(artifacts);

          // Apply search filter
          if (filters.search) {
            const search = filters.search.toLowerCase();
            filtered = filtered.filter(artifact => 
              artifact.title.toLowerCase().includes(search) ||
              artifact.content.toLowerCase().includes(search) ||
              artifact.description?.toLowerCase().includes(search) ||
              artifact.metadata?.tags?.some(tag => tag.toLowerCase().includes(search))
            );
          }

          // Apply type filter
          if (filters.type !== 'all') {
            filtered = filtered.filter(artifact => artifact.type === filters.type);
          }

          // Apply language filter
          if (filters.language !== 'all') {
            filtered = filtered.filter(artifact => artifact.language === filters.language);
          }

          // Apply tags filter
          if (filters.tags.length > 0) {
            filtered = filtered.filter(artifact =>
              artifact.metadata?.tags?.some(tag => filters.tags.includes(tag))
            );
          }

          // Apply conversation filter
          if (filters.conversationId) {
            filtered = filtered.filter(artifact => artifact.conversationId === filters.conversationId);
          }

          // Sort
          filtered.sort((a, b) => {
            let aValue: any = a[filters.sortBy];
            let bValue: any = b[filters.sortBy];
            
            if (filters.sortBy === 'size') {
              aValue = a.content.length;
              bValue = b.content.length;
            }
            
            if (aValue instanceof Date) aValue = aValue.getTime();
            if (bValue instanceof Date) bValue = bValue.getTime();
            
            let comparison = 0;
            if (aValue < bValue) comparison = -1;
            if (aValue > bValue) comparison = 1;
            
            return filters.sortOrder === 'asc' ? comparison : -comparison;
          });

          return filtered;
        },

        getArtifactsByType: (type) => {
          const state = get();
          return Object.values(state.artifacts).filter(artifact => artifact.type === type);
        },

        getArtifactsByConversation: (conversationId) => {
          const state = get();
          return Object.values(state.artifacts).filter(artifact => artifact.conversationId === conversationId);
        },

        searchArtifacts: (query) => {
          const state = get();
          const searchTerm = query.toLowerCase().trim();
          if (!searchTerm) return Object.values(state.artifacts);

          return Object.values(state.artifacts).filter(artifact => 
            artifact.title.toLowerCase().includes(searchTerm) ||
            artifact.content.toLowerCase().includes(searchTerm) ||
            artifact.description?.toLowerCase().includes(searchTerm) ||
            artifact.metadata?.tags?.some(tag => tag.toLowerCase().includes(searchTerm))
          );
        },

        exportArtifacts: (ids) => {
          const state = get();
          return ids.map(id => {
            const artifact = state.artifacts[id];
            const versions = state.versions[id] || [];
            
            return {
              artifact,
              versions,
              exportedAt: new Date().toISOString()
            };
          }).filter(Boolean);
        },

        importArtifacts: (artifacts) => set((state) => {
          artifacts.forEach(artifact => {
            const transformedArtifact = {
              ...artifact,
              createdAt: new Date(artifact.createdAt),
              updatedAt: new Date(artifact.updatedAt)
            };
            
            state.artifacts[artifact.id] = transformedArtifact;
            if (!state.versions[artifact.id]) {
              state.versions[artifact.id] = [];
            }
          });
          
          get().recalculateStats();
        }),

        clearAll: () => set((state) => {
          state.artifacts = {};
          state.versions = {};
          state.executions = {};
          state.selectedArtifactId = null;
          state.selectedVersions = {};
          state.editor = defaultEditor;
          state.gallery = defaultGallery;
          state.filters = defaultFilters;
          state.stats = defaultStats;
          state.loading = false;
          state.saving = false;
          state.executing = false;
          state.error = null;
        })
      })),
      {
        name: 'artifact-store',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({
          artifacts: state.artifacts,
          versions: state.versions,
          selectedVersions: state.selectedVersions,
          settings: state.settings,
          filters: state.filters,
          editor: {
            ...state.editor,
            activeArtifactId: state.editor.activeArtifactId,
            previewMode: state.editor.previewMode
          }
        }),
        version: 1,
        migrate: (persistedState: any, version: number) => {
          if (version === 0) {
            return {
              ...persistedState,
              settings: { ...defaultSettings, ...persistedState.settings },
              gallery: defaultGallery,
              stats: defaultStats
            };
          }
          return persistedState;
        }
      }
    )
  )
);

// Selectors for common use cases
export const artifactSelectors = {
  getSelectedArtifact: (state: ArtifactStore) => 
    state.selectedArtifactId ? state.artifacts[state.selectedArtifactId] : null,
  
  getActiveArtifact: (state: ArtifactStore) => 
    state.editor.activeArtifactId ? state.artifacts[state.editor.activeArtifactId] : null,
  
  getRecentArtifacts: (state: ArtifactStore, limit = 10) =>
    Object.values(state.artifacts)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, limit),
  
  getArtifactsByTag: (state: ArtifactStore, tag: string) =>
    Object.values(state.artifacts)
      .filter(artifact => artifact.metadata?.tags?.includes(tag)),
  
  getPopularLanguages: (state: ArtifactStore, limit = 5) =>
    Object.entries(state.stats.languageDistribution)
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit)
      .map(([language, count]) => ({ language, count })),
  
  getSelectedItems: (state: ArtifactStore) =>
    Array.from(state.gallery.selectedItems)
      .map(id => state.artifacts[id])
      .filter(Boolean),
  
  hasUnsavedWork: (state: ArtifactStore) =>
    state.editor.hasUnsavedChanges || state.saving
};

// Auto-save functionality
let autoSaveTimeout: NodeJS.Timeout;

artifactStore.subscribe(
  (state) => ({
    activeArtifactId: state.editor.activeArtifactId,
    hasUnsavedChanges: state.editor.hasUnsavedChanges,
    autoSave: state.editor.autoSave,
    interval: state.settings.autoSaveInterval
  }),
  ({ activeArtifactId, hasUnsavedChanges, autoSave, interval }) => {
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }
    
    if (autoSave && hasUnsavedChanges && activeArtifactId) {
      autoSaveTimeout = setTimeout(() => {
        // Trigger auto-save event
        window.dispatchEvent(new CustomEvent('artifact:autosave', {
          detail: { artifactId: activeArtifactId }
        }));
      }, interval * 1000);
    }
  }
);

// Keyboard shortcuts
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    const state = artifactStore.getState();
    
    // Ctrl+S / Cmd+S - Save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      if (state.editor.activeArtifactId && state.editor.hasUnsavedChanges) {
        window.dispatchEvent(new CustomEvent('artifact:save', {
          detail: { artifactId: state.editor.activeArtifactId }
        }));
      }
    }
    
    // Ctrl+Shift+D / Cmd+Shift+D - Duplicate
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'D') {
      e.preventDefault();
      if (state.selectedArtifactId) {
        state.duplicateArtifact(state.selectedArtifactId);
      }
    }
    
    // Escape - Cancel editing
    if (e.key === 'Escape' && state.editor.isEditing) {
      state.setEditing(false);
      if (state.editor.hasUnsavedChanges) {
        // Could show confirmation dialog here
      }
    }
  });
}