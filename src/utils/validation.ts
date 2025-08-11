import { REGEX, LIMITS } from './constants';
import { ArtifactType, ArtifactLanguage } from '../types/artifacts';

// Base validation result type
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings?: ValidationWarning[];
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
  value?: any;
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
  value?: any;
}

// Validation rule types
export type ValidationRule<T = any> = {
  field: keyof T;
  validator: (value: any, data?: T) => ValidationError | null;
  required?: boolean;
  skipIfEmpty?: boolean;
};

export interface ValidationSchema<T = any> {
  rules: ValidationRule<T>[];
  async?: boolean;
}

// Basic validators
export const validators = {
  required: (message: string = 'Este campo es requerido') => 
    (value: any): ValidationError | null => {
      if (value === null || value === undefined || value === '') {
        return {
          field: '',
          message,
          code: 'REQUIRED',
          value
        };
      }
      return null;
    },

  minLength: (min: number, message?: string) => 
    (value: any): ValidationError | null => {
      const str = String(value || '');
      if (str.length < min) {
        return {
          field: '',
          message: message || `Debe tener al menos ${min} caracteres`,
          code: 'MIN_LENGTH',
          value: str.length
        };
      }
      return null;
    },

  maxLength: (max: number, message?: string) => 
    (value: any): ValidationError | null => {
      const str = String(value || '');
      if (str.length > max) {
        return {
          field: '',
          message: message || `No puede exceder ${max} caracteres`,
          code: 'MAX_LENGTH',
          value: str.length
        };
      }
      return null;
    },

  pattern: (regex: RegExp, message: string) => 
    (value: any): ValidationError | null => {
      const str = String(value || '');
      if (str && !regex.test(str)) {
        return {
          field: '',
          message,
          code: 'PATTERN_MISMATCH',
          value: str
        };
      }
      return null;
    },

  email: (message: string = 'Formato de email inválido') => 
    (value: any): ValidationError | null => {
      const str = String(value || '');
      if (str && !REGEX.EMAIL.test(str)) {
        return {
          field: '',
          message,
          code: 'INVALID_EMAIL',
          value: str
        };
      }
      return null;
    },

  url: (message: string = 'Formato de URL inválido') => 
    (value: any): ValidationError | null => {
      const str = String(value || '');
      if (str && !REGEX.URL.test(str)) {
        return {
          field: '',
          message,
          code: 'INVALID_URL',
          value: str
        };
      }
      return null;
    },

  number: (message: string = 'Debe ser un número válido') => 
    (value: any): ValidationError | null => {
      if (value !== null && value !== undefined && value !== '' && isNaN(Number(value))) {
        return {
          field: '',
          message,
          code: 'INVALID_NUMBER',
          value
        };
      }
      return null;
    },

  integer: (message: string = 'Debe ser un número entero') => 
    (value: any): ValidationError | null => {
      const num = Number(value);
      if (!isNaN(num) && !Number.isInteger(num)) {
        return {
          field: '',
          message,
          code: 'INVALID_INTEGER',
          value
        };
      }
      return null;
    },

  min: (min: number, message?: string) => 
    (value: any): ValidationError | null => {
      const num = Number(value);
      if (!isNaN(num) && num < min) {
        return {
          field: '',
          message: message || `Debe ser mayor o igual a ${min}`,
          code: 'MIN_VALUE',
          value: num
        };
      }
      return null;
    },

  max: (max: number, message?: string) => 
    (value: any): ValidationError | null => {
      const num = Number(value);
      if (!isNaN(num) && num > max) {
        return {
          field: '',
          message: message || `Debe ser menor o igual a ${max}`,
          code: 'MAX_VALUE',
          value: num
        };
      }
      return null;
    },

  oneOf: (options: any[], message?: string) => 
    (value: any): ValidationError | null => {
      if (value !== null && value !== undefined && !options.includes(value)) {
        return {
          field: '',
          message: message || `Debe ser uno de: ${options.join(', ')}`,
          code: 'INVALID_OPTION',
          value
        };
      }
      return null;
    },

  custom: (validatorFn: (value: any) => boolean, message: string, code: string = 'CUSTOM_VALIDATION') => 
    (value: any): ValidationError | null => {
      if (!validatorFn(value)) {
        return {
          field: '',
          message,
          code,
          value
        };
      }
      return null;
    },

  arrayMinLength: (min: number, message?: string) => 
    (value: any): ValidationError | null => {
      if (Array.isArray(value) && value.length < min) {
        return {
          field: '',
          message: message || `Debe tener al menos ${min} elementos`,
          code: 'ARRAY_MIN_LENGTH',
          value: value.length
        };
      }
      return null;
    },

  arrayMaxLength: (max: number, message?: string) => 
    (value: any): ValidationError | null => {
      if (Array.isArray(value) && value.length > max) {
        return {
          field: '',
          message: message || `No puede tener más de ${max} elementos`,
          code: 'ARRAY_MAX_LENGTH',
          value: value.length
        };
      }
      return null;
    },

  date: (message: string = 'Fecha inválida') => 
    (value: any): ValidationError | null => {
      if (value && !(value instanceof Date) && isNaN(Date.parse(value))) {
        return {
          field: '',
          message,
          code: 'INVALID_DATE',
          value
        };
      }
      return null;
    },

  futureDate: (message: string = 'La fecha debe ser futura') => 
    (value: any): ValidationError | null => {
      const date = value instanceof Date ? value : new Date(value);
      if (!isNaN(date.getTime()) && date <= new Date()) {
        return {
          field: '',
          message,
          code: 'FUTURE_DATE_REQUIRED',
          value
        };
      }
      return null;
    },

  pastDate: (message: string = 'La fecha debe ser pasada') => 
    (value: any): ValidationError | null => {
      const date = value instanceof Date ? value : new Date(value);
      if (!isNaN(date.getTime()) && date >= new Date()) {
        return {
          field: '',
          message,
          code: 'PAST_DATE_REQUIRED',
          value
        };
      }
      return null;
    }
};

// Validation engine
export function validate<T>(data: T, schema: ValidationSchema<T>): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  for (const rule of schema.rules) {
    const value = data[rule.field as keyof T];
    
    // Skip validation if field is empty and skipIfEmpty is true
    if (rule.skipIfEmpty && (value === null || value === undefined || value === '')) {
      continue;
    }

    // Check required field
    if (rule.required && (value === null || value === undefined || value === '')) {
      errors.push({
        field: String(rule.field),
        message: 'Este campo es requerido',
        code: 'REQUIRED',
        value
      });
      continue;
    }

    // Run validator
    const error = rule.validator(value, data);
    if (error) {
      errors.push({
        ...error,
        field: String(rule.field)
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

// Specific domain validators

// Message validation
export function validateMessage(content: string): ValidationResult {
  const schema: ValidationSchema = {
    rules: [
      {
        field: 'content',
        validator: validators.required('El mensaje no puede estar vacío'),
        required: true
      },
      {
        field: 'content',
        validator: validators.maxLength(LIMITS.MAX_MESSAGE_LENGTH, 
          `El mensaje no puede exceder ${LIMITS.MAX_MESSAGE_LENGTH} caracteres`)
      }
    ]
  };

  return validate({ content }, schema);
}

// Conversation validation
export function validateConversation(title: string): ValidationResult {
  const schema: ValidationSchema = {
    rules: [
      {
        field: 'title',
        validator: validators.required('El título es requerido'),
        required: true
      },
      {
        field: 'title',
        validator: validators.maxLength(LIMITS.MAX_CONVERSATION_TITLE_LENGTH,
          `El título no puede exceder ${LIMITS.MAX_CONVERSATION_TITLE_LENGTH} caracteres`)
      }
    ]
  };

  return validate({ title }, schema);
}

// Artifact validation
export function validateArtifact(artifact: {
  type: ArtifactType;
  title: string;
  content: string;
  language?: ArtifactLanguage;
}): ValidationResult {
  const schema: ValidationSchema = {
    rules: [
      {
        field: 'type',
        validator: validators.required('El tipo es requerido'),
        required: true
      },
      {
        field: 'type',
        validator: validators.oneOf(['code', 'html', 'react', 'markdown', 'svg', 'mermaid'],
          'Tipo de artefacto inválido')
      },
      {
        field: 'title',
        validator: validators.required('El título es requerido'),
        required: true
      },
      {
        field: 'title',
        validator: validators.maxLength(LIMITS.MAX_ARTIFACT_TITLE_LENGTH,
          `El título no puede exceder ${LIMITS.MAX_ARTIFACT_TITLE_LENGTH} caracteres`)
      },
      {
        field: 'content',
        validator: validators.required('El contenido es requerido'),
        required: true
      },
      {
        field: 'content',
        validator: validators.maxLength(LIMITS.MAX_ARTIFACT_SIZE,
          `El contenido no puede exceder ${LIMITS.MAX_ARTIFACT_SIZE} caracteres`)
      }
    ]
  };

  return validate(artifact, schema);
}

// Code validation
export function validateCode(content: string, language?: string): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Basic validation
  if (!content || content.trim().length === 0) {
    errors.push({
      field: 'content',
      message: 'El código no puede estar vacío',
      code: 'REQUIRED'
    });
  }

  if (content.length > LIMITS.MAX_ARTIFACT_SIZE) {
    errors.push({
      field: 'content',
      message: `El código no puede exceder ${LIMITS.MAX_ARTIFACT_SIZE} caracteres`,
      code: 'MAX_LENGTH',
      value: content.length
    });
  }

  // Language-specific validation
  if (language) {
    const languageValidation = validateCodeByLanguage(content, language);
    errors.push(...languageValidation.errors);
    warnings.push(...(languageValidation.warnings || []));
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

// Language-specific code validation
function validateCodeByLanguage(content: string, language: string): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  switch (language.toLowerCase()) {
    case 'javascript':
    case 'typescript':
      return validateJavaScript(content);
    
    case 'python':
      return validatePython(content);
    
    case 'html':
      return validateHTML(content);
    
    case 'css':
      return validateCSS(content);
    
    case 'json':
      return validateJSON(content);
    
    default:
      // Generic validation for unsupported languages
      return { valid: true, errors: [], warnings: [] };
  }
}

// JavaScript/TypeScript validation
function validateJavaScript(content: string): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Check for basic syntax issues
  const openBraces = (content.match(/\{/g) || []).length;
  const closeBraces = (content.match(/\}/g) || []).length;
  
  if (openBraces !== closeBraces) {
    errors.push({
      field: 'content',
      message: 'Llaves no balanceadas',
      code: 'UNBALANCED_BRACES'
    });
  }

  const openParens = (content.match(/\(/g) || []).length;
  const closeParens = (content.match(/\)/g) || []).length;
  
  if (openParens !== closeParens) {
    errors.push({
      field: 'content',
      message: 'Paréntesis no balanceados',
      code: 'UNBALANCED_PARENTHESES'
    });
  }

  // Check for potential security issues
  if (content.includes('eval(')) {
    warnings.push({
      field: 'content',
      message: 'Uso de eval() puede ser peligroso',
      code: 'SECURITY_WARNING'
    });
  }

  if (content.includes('innerHTML')) {
    warnings.push({
      field: 'content',
      message: 'Uso de innerHTML puede ser vulnerable a XSS',
      code: 'SECURITY_WARNING'
    });
  }

  return { valid: errors.length === 0, errors, warnings };
}

// Python validation
function validatePython(content: string): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Check indentation consistency
  const lines = content.split('\n');
  let expectedIndent = 0;
  let inconsistentIndentation = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().length === 0) continue;

    const indent = line.length - line.trimStart().length;
    
    if (line.trim().endsWith(':')) {
      expectedIndent += 4;
    }

    // Basic indentation check (simplified)
    if (indent % 4 !== 0) {
      inconsistentIndentation = true;
      break;
    }
  }

  if (inconsistentIndentation) {
    warnings.push({
      field: 'content',
      message: 'Indentación inconsistente detectada',
      code: 'INDENTATION_WARNING'
    });
  }

  return { valid: errors.length === 0, errors, warnings };
}

// HTML validation
function validateHTML(content: string): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Check for balanced tags (simplified)
  const openTags = content.match(/<(\w+)[^>]*>/g) || [];
  const closeTags = content.match(/<\/(\w+)>/g) || [];

  if (openTags.length !== closeTags.length) {
    warnings.push({
      field: 'content',
      message: 'Posibles etiquetas HTML no balanceadas',
      code: 'UNBALANCED_TAGS'
    });
  }

  // Check for required attributes
  if (content.includes('<img') && !content.includes('alt=')) {
    warnings.push({
      field: 'content',
      message: 'Las imágenes deberían tener atributo alt para accesibilidad',
      code: 'ACCESSIBILITY_WARNING'
    });
  }

  return { valid: errors.length === 0, errors, warnings };
}

// CSS validation
function validateCSS(content: string): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Check for balanced braces
  const openBraces = (content.match(/\{/g) || []).length;
  const closeBraces = (content.match(/\}/g) || []).length;

  if (openBraces !== closeBraces) {
    errors.push({
      field: 'content',
      message: 'Llaves CSS no balanceadas',
      code: 'UNBALANCED_BRACES'
    });
  }

  // Check for missing semicolons (simplified)
  const declarations = content.match(/[^{}]+\{[^{}]*\}/g) || [];
  declarations.forEach(declaration => {
    const rules = declaration.match(/\{([^}]*)\}/);
    if (rules && rules[1]) {
      const ruleText = rules[1].trim();
      if (ruleText && !ruleText.endsWith(';') && !ruleText.endsWith('}')) {
        warnings.push({
          field: 'content',
          message: 'Posibles punto y coma faltantes en CSS',
          code: 'MISSING_SEMICOLON'
        });
      }
    }
  });

  return { valid: errors.length === 0, errors, warnings };
}

// JSON validation
function validateJSON(content: string): ValidationResult {
  const errors: ValidationError[] = [];

  try {
    JSON.parse(content);
  } catch (error) {
    errors.push({
      field: 'content',
      message: `JSON inválido: ${(error as Error).message}`,
      code: 'INVALID_JSON'
    });
  }

  return { valid: errors.length === 0, errors };
}

// Search query validation
export function validateSearchQuery(query: string): ValidationResult {
  const schema: ValidationSchema = {
    rules: [
      {
        field: 'query',
        validator: validators.required('La consulta de búsqueda no puede estar vacía'),
        required: true
      },
      {
        field: 'query',
        validator: validators.minLength(LIMITS.MIN_SEARCH_QUERY_LENGTH,
          `La consulta debe tener al menos ${LIMITS.MIN_SEARCH_QUERY_LENGTH} caracteres`)
      },
      {
        field: 'query',
        validator: validators.maxLength(LIMITS.MAX_SEARCH_QUERY_LENGTH,
          `La consulta no puede exceder ${LIMITS.MAX_SEARCH_QUERY_LENGTH} caracteres`)
      }
    ]
  };

  return validate({ query }, schema);
}

// File validation
export function validateFile(file: File, options?: {
  maxSize?: number;
  allowedTypes?: string[];
  allowedExtensions?: string[];
}): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  const maxSize = options?.maxSize || LIMITS.MAX_FILE_SIZE;
  const allowedTypes = options?.allowedTypes;
  const allowedExtensions = options?.allowedExtensions;

  // Size validation
  if (file.size > maxSize) {
    errors.push({
      field: 'file',
      message: `El archivo no puede exceder ${Math.round(maxSize / (1024 * 1024))}MB`,
      code: 'FILE_TOO_LARGE',
      value: file.size
    });
  }

  // Type validation
  if (allowedTypes && !allowedTypes.includes(file.type)) {
    errors.push({
      field: 'file',
      message: `Tipo de archivo no permitido: ${file.type}`,
      code: 'INVALID_FILE_TYPE',
      value: file.type
    });
  }

  // Extension validation
  if (allowedExtensions) {
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !allowedExtensions.includes(extension)) {
      errors.push({
        field: 'file',
        message: `Extensión de archivo no permitida: ${extension}`,
        code: 'INVALID_FILE_EXTENSION',
        value: extension
      });
    }
  }

  // Warning for large files
  if (file.size > maxSize * 0.8) {
    warnings.push({
      field: 'file',
      message: 'El archivo es bastante grande y puede tardar en subirse',
      code: 'LARGE_FILE_WARNING'
    });
  }

  return { valid: errors.length === 0, errors, warnings };
}

// Tag validation
export function validateTags(tags: string[]): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  if (tags.length > LIMITS.MAX_TAGS_PER_ARTIFACT) {
    errors.push({
      field: 'tags',
      message: `No puede tener más de ${LIMITS.MAX_TAGS_PER_ARTIFACT} etiquetas`,
      code: 'TOO_MANY_TAGS',
      value: tags.length
    });
  }

  tags.forEach((tag, index) => {
    if (tag.length > LIMITS.MAX_TAG_LENGTH) {
      errors.push({
        field: `tags.${index}`,
        message: `La etiqueta "${tag}" excede ${LIMITS.MAX_TAG_LENGTH} caracteres`,
        code: 'TAG_TOO_LONG',
        value: tag.length
      });
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(tag)) {
      errors.push({
        field: `tags.${index}`,
        message: `La etiqueta "${tag}" contiene caracteres inválidos`,
        code: 'INVALID_TAG_CHARACTERS',
        value: tag
      });
    }
  });

  // Check for duplicates
  const uniqueTags = new Set(tags);
  if (uniqueTags.size !== tags.length) {
    warnings.push({
      field: 'tags',
      message: 'Se detectaron etiquetas duplicadas',
      code: 'DUPLICATE_TAGS'
    });
  }

  return { valid: errors.length === 0, errors, warnings };
}

// Password validation
export function validatePassword(password: string): ValidationResult {
  const schema: ValidationSchema = {
    rules: [
      {
        field: 'password',
        validator: validators.required('La contraseña es requerida'),
        required: true
      },
      {
        field: 'password',
        validator: validators.minLength(8, 'La contraseña debe tener al menos 8 caracteres')
      },
      {
        field: 'password',
        validator: validators.pattern(REGEX.PASSWORD,
          'La contraseña debe contener al menos: 1 mayúscula, 1 minúscula, 1 número y 1 carácter especial')
      }
    ]
  };

  return validate({ password }, schema);
}

// Utility function to get field errors
export function getFieldErrors(result: ValidationResult, field: string): ValidationError[] {
  return result.errors.filter(error => error.field === field);
}

// Utility function to check if field has errors
export function hasFieldError(result: ValidationResult, field: string): boolean {
  return getFieldErrors(result, field).length > 0;
}

// Utility function to get first error message for a field
export function getFieldErrorMessage(result: ValidationResult, field: string): string | null {
  const errors = getFieldErrors(result, field);
  return errors.length > 0 ? errors[0].message : null;
}