import { FILE_SIZE, TIME } from './constants';

// Date and Time Formatting
export const formatDate = (date: Date | string, options?: Intl.DateTimeFormatOptions): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return 'Fecha inválida';
  }

  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options
  };

  return new Intl.DateTimeFormat('es-ES', defaultOptions).format(dateObj);
};

export const formatTime = (date: Date | string, options?: Intl.DateTimeFormatOptions): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return 'Hora inválida';
  }

  const defaultOptions: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    ...options
  };

  return new Intl.DateTimeFormat('es-ES', defaultOptions).format(dateObj);
};

export const formatDateTime = (date: Date | string, options?: Intl.DateTimeFormatOptions): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return 'Fecha y hora inválidas';
  }

  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...options
  };

  return new Intl.DateTimeFormat('es-ES', defaultOptions).format(dateObj);
};

export const formatRelativeTime = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - dateObj.getTime();

  if (diffMs < TIME.MINUTE) {
    return 'Ahora mismo';
  }

  if (diffMs < TIME.HOUR) {
    const minutes = Math.floor(diffMs / TIME.MINUTE);
    return `Hace ${minutes} minuto${minutes !== 1 ? 's' : ''}`;
  }

  if (diffMs < TIME.DAY) {
    const hours = Math.floor(diffMs / TIME.HOUR);
    return `Hace ${hours} hora${hours !== 1 ? 's' : ''}`;
  }

  if (diffMs < TIME.WEEK) {
    const days = Math.floor(diffMs / TIME.DAY);
    return `Hace ${days} día${days !== 1 ? 's' : ''}`;
  }

  if (diffMs < TIME.MONTH) {
    const weeks = Math.floor(diffMs / TIME.WEEK);
    return `Hace ${weeks} semana${weeks !== 1 ? 's' : ''}`;
  }

  if (diffMs < TIME.YEAR) {
    const months = Math.floor(diffMs / TIME.MONTH);
    return `Hace ${months} mes${months !== 1 ? 'es' : ''}`;
  }

  const years = Math.floor(diffMs / TIME.YEAR);
  return `Hace ${years} año${years !== 1 ? 's' : ''}`;
};

export const formatDuration = (durationMs: number): string => {
  if (durationMs < TIME.SECOND) {
    return `${durationMs}ms`;
  }

  if (durationMs < TIME.MINUTE) {
    const seconds = Math.floor(durationMs / TIME.SECOND);
    const ms = durationMs % TIME.SECOND;
    return ms > 0 ? `${seconds}.${Math.floor(ms / 100)}s` : `${seconds}s`;
  }

  if (durationMs < TIME.HOUR) {
    const minutes = Math.floor(durationMs / TIME.MINUTE);
    const seconds = Math.floor((durationMs % TIME.MINUTE) / TIME.SECOND);
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }

  const hours = Math.floor(durationMs / TIME.HOUR);
  const minutes = Math.floor((durationMs % TIME.HOUR) / TIME.MINUTE);
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
};

// Number Formatting
export const formatNumber = (number: number, options?: Intl.NumberFormatOptions): string => {
  const defaultOptions: Intl.NumberFormatOptions = {
    maximumFractionDigits: 2,
    ...options
  };

  return new Intl.NumberFormat('es-ES', defaultOptions).format(number);
};

export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount);
};

export const formatPercentage = (value: number, decimals: number = 1): string => {
  return new Intl.NumberFormat('es-ES', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
};

export const formatLargeNumber = (number: number): string => {
  if (number < 1000) {
    return number.toString();
  }

  if (number < 1000000) {
    return `${(number / 1000).toFixed(1)}K`;
  }

  if (number < 1000000000) {
    return `${(number / 1000000).toFixed(1)}M`;
  }

  return `${(number / 1000000000).toFixed(1)}B`;
};

// File Size Formatting
export const formatFileSize = (bytes: number, decimals: number = 2): string => {
  if (bytes === 0) return '0 Bytes';

  const k = FILE_SIZE.KB;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

// Token Formatting
export const formatTokenCount = (tokens: number): string => {
  if (tokens < 1000) {
    return `${tokens} tokens`;
  }

  if (tokens < 1000000) {
    return `${(tokens / 1000).toFixed(1)}K tokens`;
  }

  return `${(tokens / 1000000).toFixed(1)}M tokens`;
};

export const formatTokenCost = (tokens: number, costPer1k: number): string => {
  const cost = (tokens / 1000) * costPer1k;
  return formatCurrency(cost);
};

// Text Formatting
export const truncateText = (text: string, maxLength: number, suffix: string = '...'): string => {
  if (text.length <= maxLength) {
    return text;
  }

  return text.slice(0, maxLength - suffix.length) + suffix;
};

export const truncateWords = (text: string, maxWords: number, suffix: string = '...'): string => {
  const words = text.split(/\s+/);
  
  if (words.length <= maxWords) {
    return text;
  }

  return words.slice(0, maxWords).join(' ') + suffix;
};

export const capitalizeFirst = (text: string): string => {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const capitalizeWords = (text: string): string => {
  return text.replace(/\b\w/g, (char) => char.toUpperCase());
};

export const camelToKebab = (text: string): string => {
  return text.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
};

export const kebabToCamel = (text: string): string => {
  return text.replace(/-([a-z])/g, (_, char) => char.toUpperCase());
};

export const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

// Code Formatting
export const formatCodeSize = (content: string): string => {
  const lines = content.split('\n').length;
  const chars = content.length;
  const words = content.split(/\s+/).filter(word => word.length > 0).length;

  if (lines === 1 && chars < 100) {
    return `${chars} caracteres`;
  }

  return `${lines} líneas, ${words} palabras`;
};

export const extractCodeLanguage = (filename: string): string => {
  const extension = filename.split('.').pop()?.toLowerCase();
  
  const languageMap: Record<string, string> = {
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    py: 'python',
    java: 'java',
    cpp: 'cpp',
    c: 'c',
    cs: 'csharp',
    go: 'go',
    rs: 'rust',
    php: 'php',
    rb: 'ruby',
    swift: 'swift',
    kt: 'kotlin',
    dart: 'dart',
    css: 'css',
    scss: 'scss',
    less: 'less',
    html: 'html',
    xml: 'xml',
    json: 'json',
    yaml: 'yaml',
    yml: 'yaml',
    sql: 'sql',
    sh: 'bash',
    bash: 'bash',
    ps1: 'powershell',
    dockerfile: 'dockerfile',
  };

  return languageMap[extension || ''] || 'text';
};

// Search and Highlight Formatting
export const highlightSearchTerms = (text: string, searchTerms: string[]): string => {
  if (!searchTerms.length) return text;

  let highlightedText = text;
  
  searchTerms.forEach(term => {
    if (term.length > 1) {
      const regex = new RegExp(`(${escapeRegExp(term)})`, 'gi');
      highlightedText = highlightedText.replace(
        regex,
        '<mark class="bg-yellow-200 px-1 rounded">$1</mark>'
      );
    }
  });

  return highlightedText;
};

export const escapeRegExp = (string: string): string => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

export const extractSnippet = (text: string, searchTerm: string, contextLength: number = 150): string => {
  if (!searchTerm) {
    return truncateText(text, contextLength);
  }

  const lowerText = text.toLowerCase();
  const lowerTerm = searchTerm.toLowerCase();
  const index = lowerText.indexOf(lowerTerm);

  if (index === -1) {
    return truncateText(text, contextLength);
  }

  const start = Math.max(0, index - Math.floor(contextLength / 2));
  const end = Math.min(text.length, start + contextLength);
  
  let snippet = text.slice(start, end);
  
  if (start > 0) {
    snippet = '...' + snippet;
  }
  
  if (end < text.length) {
    snippet = snippet + '...';
  }

  return snippet;
};

// URL and Link Formatting
export const formatUrl = (url: string): string => {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname + urlObj.pathname;
  } catch {
    return url;
  }
};

export const isValidUrl = (string: string): boolean => {
  try {
    new URL(string);
    return true;
  } catch {
    return false;
  }
};

export const addHttps = (url: string): string => {
  if (url.match(/^https?:\/\//)) {
    return url;
  }
  return `https://${url}`;
};

// JSON Formatting
export const formatJson = (obj: any, indent: number = 2): string => {
  try {
    return JSON.stringify(obj, null, indent);
  } catch {
    return 'Invalid JSON';
  }
};

export const parseJsonSafe = (jsonString: string): any => {
  try {
    return JSON.parse(jsonString);
  } catch {
    return null;
  }
};

// Error Message Formatting
export const formatErrorMessage = (error: any): string => {
  if (typeof error === 'string') {
    return error;
  }

  if (error?.message) {
    return error.message;
  }

  if (error?.error) {
    return typeof error.error === 'string' ? error.error : error.error.message;
  }

  return 'Ha ocurrido un error desconocido';
};

// Version Formatting
export const formatVersion = (version: string): string => {
  const parts = version.split('.');
  
  if (parts.length >= 3) {
    return `v${parts[0]}.${parts[1]}.${parts[2]}`;
  }
  
  return `v${version}`;
};

export const compareVersions = (a: string, b: string): number => {
  const aParts = a.split('.').map(Number);
  const bParts = b.split('.').map(Number);
  
  const maxLength = Math.max(aParts.length, bParts.length);
  
  for (let i = 0; i < maxLength; i++) {
    const aPart = aParts[i] || 0;
    const bPart = bParts[i] || 0;
    
    if (aPart > bPart) return 1;
    if (aPart < bPart) return -1;
  }
  
  return 0;
};

// Hash and ID Formatting
export const generateShortId = (length: number = 8): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return result;
};

export const formatHashShort = (hash: string, length: number = 8): string => {
  if (hash.length <= length) {
    return hash;
  }
  
  return `${hash.slice(0, length)}...`;
};

// Color Formatting
export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

export const rgbToHex = (r: number, g: number, b: number): string => {
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

// Template and Placeholder Formatting
export const formatTemplate = (template: string, variables: Record<string, any>): string => {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return variables[key] !== undefined ? String(variables[key]) : match;
  });
};

export const extractPlaceholders = (template: string): string[] => {
  const matches = template.match(/\{\{(\w+)\}\}/g);
  return matches ? matches.map(match => match.slice(2, -2)) : [];
};

// Utility function for safely formatting any value
export const formatValue = (value: any, type: 'string' | 'number' | 'date' | 'currency' | 'fileSize' | 'auto' = 'auto'): string => {
  if (value === null || value === undefined) {
    return '-';
  }

  if (type === 'auto') {
    if (typeof value === 'number') {
      type = 'number';
    } else if (value instanceof Date) {
      type = 'date';
    } else {
      type = 'string';
    }
  }

  switch (type) {
    case 'number':
      return formatNumber(Number(value));
    case 'date':
      return formatDateTime(value);
    case 'currency':
      return formatCurrency(Number(value));
    case 'fileSize':
      return formatFileSize(Number(value));
    case 'string':
    default:
      return String(value);
  }
};