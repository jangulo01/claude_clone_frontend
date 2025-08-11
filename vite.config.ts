import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react({
      // Enable React Fast Refresh
      fastRefresh: true,
      // Include .tsx files in Fast Refresh
      include: "**/*.tsx",
    }),
  ],
  
  // Path resolution
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/components': path.resolve(__dirname, './src/components'),
      '@/hooks': path.resolve(__dirname, './src/hooks'),
      '@/services': path.resolve(__dirname, './src/services'),
      '@/store': path.resolve(__dirname, './src/store'),
      '@/types': path.resolve(__dirname, './src/types'),
      '@/utils': path.resolve(__dirname, './src/utils'),
      '@/shared': path.resolve(__dirname, '../shared/src'),
    },
  },

  // Development server configuration
  server: {
    port: 3000,
    host: true, // Listen on all addresses
    strictPort: true,
    open: true, // Auto-open browser
    cors: true,
    proxy: {
      // Proxy API requests to backend
      '/api': {
        target: process.env.VITE_API_URL || 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      // Proxy WebSocket connections
      '/ws': {
        target: process.env.VITE_WS_URL || 'ws://localhost:8000',
        ws: true,
        changeOrigin: true,
      },
    },
    // Watch additional directories
    watch: {
      ignored: ['!**/node_modules/@shared/**'],
    },
  },

  // Preview server (for production builds)
  preview: {
    port: 3000,
    host: true,
    strictPort: true,
    cors: true,
  },

  // Build configuration
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    minify: 'esbuild',
    
    // Chunk splitting strategy
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunk for large libraries
          vendor: [
            'react',
            'react-dom',
            'react-router-dom',
          ],
          // UI libraries chunk
          ui: [
            'framer-motion',
            'lucide-react',
            '@monaco-editor/react',
            'monaco-editor',
          ],
          // Utilities chunk
          utils: [
            'axios',
            'date-fns',
            'lodash-es',
            'uuid',
          ],
          // Chat-specific chunk
          chat: [
            'socket.io-client',
            'react-markdown',
            'react-syntax-highlighter',
          ],
        },
        // Asset file naming
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name!.split('.')
          const ext = info[info.length - 1]
          if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
            return `assets/images/[name]-[hash][extname]`
          }
          if (/woff2?|eot|ttf|otf/i.test(ext)) {
            return `assets/fonts/[name]-[hash][extname]`
          }
          return `assets/[name]-[hash][extname]`
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
      },
    },
    
    // Bundle size warnings
    chunkSizeWarningLimit: 1000,
    
    // Optimization
    cssCodeSplit: true,
    reportCompressedSize: false,
    
    // Assets handling
    assetsInlineLimit: 4096, // Inline assets smaller than 4KB
  },

  // Environment variables
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },

  // CSS configuration
  css: {
    devSourcemap: true,
    modules: {
      localsConvention: 'camelCase',
    },
    preprocessorOptions: {
      scss: {
        additionalData: `@import "@/styles/variables.scss";`,
      },
    },
  },

  // Dependency optimization
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'axios',
      'socket.io-client',
      'date-fns',
      'uuid',
      'lodash-es',
      'framer-motion',
      'lucide-react',
    ],
    exclude: [
      '@shared', // Don't pre-bundle shared package
    ],
  },

  // ESBuild configuration
  esbuild: {
    target: 'es2020',
    logOverride: {
      'this-is-undefined-in-esm': 'silent',
    },
  },

  // Testing configuration (for Vitest)
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{js,ts,jsx,tsx}'],
    exclude: ['node_modules', 'dist', 'build'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test/',
        '**/*.d.ts',
        '**/*.config.*',
        'dist/',
      ],
    },
  },

  // Worker configuration
  worker: {
    format: 'es',
    plugins: [react()],
  },

  // Experimental features
  experimental: {
    renderBuiltUrl(filename, { hostType }) {
      if (hostType === 'js') {
        return { js: `/${filename}` }
      } else {
        return { relative: true }
      }
    },
  },

  // Environment-specific configurations
  ...(process.env.NODE_ENV === 'development' && {
    // Development-only settings
    define: {
      ...defineConfig.define,
      __DEV__: true,
    },
  }),

  ...(process.env.NODE_ENV === 'production' && {
    // Production-only settings
    build: {
      ...defineConfig.build,
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
        },
      },
    },
  }),
}