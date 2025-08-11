const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export interface ApiError {
  message: string;
  status: number;
  code?: string;
  details?: any;
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    hasMore?: boolean;
  };
}

interface RequestConfig extends RequestInit {
  params?: Record<string, any>;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
}

class ApiClient {
  private baseURL: string;
  private defaultHeaders: HeadersInit;
  private interceptors: {
    request: Array<(config: RequestConfig) => RequestConfig | Promise<RequestConfig>>;
    response: Array<(response: Response) => Response | Promise<Response>>;
    error: Array<(error: ApiError) => ApiError | Promise<ApiError>>;
  };

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    };
    this.interceptors = {
      request: [],
      response: [],
      error: []
    };

    this.setupDefaultInterceptors();
  }

  private setupDefaultInterceptors() {
    // Request interceptor for adding auth token
    this.addRequestInterceptor((config) => {
      const token = localStorage.getItem('authToken');
      if (token) {
        config.headers = {
          ...config.headers,
          Authorization: `Bearer ${token}`
        };
      }
      return config;
    });

    // Response interceptor for handling auth errors
    this.addResponseInterceptor(async (response) => {
      if (response.status === 401) {
        // Clear auth token and redirect to login
        localStorage.removeItem('authToken');
        window.dispatchEvent(new CustomEvent('auth:logout'));
      }
      return response;
    });

    // Error interceptor for formatting errors
    this.addErrorInterceptor((error) => {
      console.error('API Error:', error);
      return error;
    });
  }

  addRequestInterceptor(interceptor: (config: RequestConfig) => RequestConfig | Promise<RequestConfig>) {
    this.interceptors.request.push(interceptor);
  }

  addResponseInterceptor(interceptor: (response: Response) => Response | Promise<Response>) {
    this.interceptors.response.push(interceptor);
  }

  addErrorInterceptor(interceptor: (error: ApiError) => ApiError | Promise<ApiError>) {
    this.interceptors.error.push(interceptor);
  }

  private buildURL(endpoint: string, params?: Record<string, any>): string {
    const url = new URL(endpoint, this.baseURL);
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => url.searchParams.append(key, String(v)));
          } else {
            url.searchParams.append(key, String(value));
          }
        }
      });
    }

    return url.toString();
  }

  private async executeRequest<T>(
    endpoint: string,
    config: RequestConfig = {}
  ): Promise<ApiResponse<T>> {
    const {
      params,
      timeout = 30000,
      retries = 3,
      retryDelay = 1000,
      ...fetchConfig
    } = config;

    // Apply request interceptors
    let requestConfig = { ...config };
    for (const interceptor of this.interceptors.request) {
      requestConfig = await interceptor(requestConfig);
    }

    // Build URL
    const url = this.buildURL(endpoint, params);

    // Setup request
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const requestOptions: RequestInit = {
      ...fetchConfig,
      headers: {
        ...this.defaultHeaders,
        ...requestConfig.headers,
      },
      signal: controller.signal,
    };

    let lastError: ApiError;
    
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        // Make request
        let response = await fetch(url, requestOptions);

        // Apply response interceptors
        for (const interceptor of this.interceptors.response) {
          response = await interceptor(response);
        }

        clearTimeout(timeoutId);

        // Handle response
        if (!response.ok) {
          const errorData = await this.parseErrorResponse(response);
          throw errorData;
        }

        const data = await this.parseSuccessResponse<T>(response);
        return data;

      } catch (error) {
        const apiError = await this.handleError(error);
        lastError = apiError;

        // Don't retry on certain errors
        if (
          apiError.status >= 400 && apiError.status < 500 && 
          apiError.status !== 429 && // Retry on rate limits
          apiError.status !== 408    // Retry on timeouts
        ) {
          throw apiError;
        }

        // Wait before retry
        if (attempt < retries) {
          await this.delay(retryDelay * Math.pow(2, attempt));
        }
      }
    }

    clearTimeout(timeoutId);
    throw lastError!;
  }

  private async parseSuccessResponse<T>(response: Response): Promise<ApiResponse<T>> {
    const contentType = response.headers.get('content-type');
    
    if (contentType?.includes('application/json')) {
      const json = await response.json();
      
      // Handle different response formats
      if (json.data !== undefined) {
        return json as ApiResponse<T>;
      } else {
        return {
          data: json as T,
          success: true
        };
      }
    } else {
      const text = await response.text();
      return {
        data: text as unknown as T,
        success: true
      };
    }
  }

  private async parseErrorResponse(response: Response): Promise<ApiError> {
    let errorData: any = {};
    
    try {
      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        errorData = await response.json();
      } else {
        errorData.message = await response.text();
      }
    } catch {
      errorData.message = `HTTP ${response.status} ${response.statusText}`;
    }

    return {
      message: errorData.message || errorData.error || `HTTP ${response.status}`,
      status: response.status,
      code: errorData.code,
      details: errorData.details || errorData
    };
  }

  private async handleError(error: any): Promise<ApiError> {
    let apiError: ApiError;

    if (error.name === 'AbortError') {
      apiError = {
        message: 'Request timeout',
        status: 408,
        code: 'TIMEOUT'
      };
    } else if (error.message === 'Failed to fetch') {
      apiError = {
        message: 'Network error - please check your connection',
        status: 0,
        code: 'NETWORK_ERROR'
      };
    } else if (error.status) {
      apiError = error;
    } else {
      apiError = {
        message: error.message || 'An unexpected error occurred',
        status: 0,
        code: 'UNKNOWN_ERROR',
        details: error
      };
    }

    // Apply error interceptors
    for (const interceptor of this.interceptors.error) {
      apiError = await interceptor(apiError);
    }

    return apiError;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // HTTP Methods
  async get<T>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>(endpoint, {
      ...config,
      method: 'GET'
    });
  }

  async post<T>(endpoint: string, data?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>(endpoint, {
      ...config,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined
    });
  }

  async put<T>(endpoint: string, data?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>(endpoint, {
      ...config,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined
    });
  }

  async patch<T>(endpoint: string, data?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>(endpoint, {
      ...config,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined
    });
  }

  async delete<T>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.executeRequest<T>(endpoint, {
      ...config,
      method: 'DELETE'
    });
  }

  // File upload
  async upload<T>(
    endpoint: string, 
    file: File | FormData, 
    config?: Omit<RequestConfig, 'headers'>
  ): Promise<ApiResponse<T>> {
    const formData = file instanceof FormData ? file : new FormData();
    if (file instanceof File) {
      formData.append('file', file);
    }

    return this.executeRequest<T>(endpoint, {
      ...config,
      method: 'POST',
      body: formData,
      headers: {
        // Don't set Content-Type for FormData, let browser set it with boundary
        ...Object.fromEntries(
          Object.entries(config?.headers || {}).filter(([key]) => 
            key.toLowerCase() !== 'content-type'
          )
        )
      }
    });
  }

  // Streaming requests
  async stream(
    endpoint: string,
    config?: RequestConfig,
    onChunk?: (chunk: string) => void
  ): Promise<void> {
    const url = this.buildURL(endpoint, config?.params);
    
    // Apply request interceptors
    let requestConfig = { ...config };
    for (const interceptor of this.interceptors.request) {
      requestConfig = await interceptor(requestConfig);
    }

    const response = await fetch(url, {
      ...requestConfig,
      headers: {
        ...this.defaultHeaders,
        ...requestConfig.headers,
      }
    });

    if (!response.ok) {
      const error = await this.parseErrorResponse(response);
      throw error;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    
    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        onChunk?.(chunk);
      }
    } finally {
      reader.releaseLock();
    }
  }

  // Utility methods
  setBaseURL(url: string) {
    this.baseURL = url;
  }

  setDefaultHeader(key: string, value: string) {
    this.defaultHeaders = {
      ...this.defaultHeaders,
      [key]: value
    };
  }

  removeDefaultHeader(key: string) {
    const headers = { ...this.defaultHeaders };
    delete headers[key];
    this.defaultHeaders = headers;
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      await this.get('/health');
      return true;
    } catch {
      return false;
    }
  }
}

// Create and export singleton instance
export const api = new ApiClient();

// Export types and classes for advanced usage
export { ApiClient };
export default api;