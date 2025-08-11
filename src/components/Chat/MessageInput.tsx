import React, { useState, useRef, useCallback, useEffect, forwardRef } from 'react'
import { 
  Send, 
  Paperclip, 
  Mic, 
  MicOff,
  Smile,
  Image,
  File,
  X,
  AlertCircle,
  Loader2
} from 'lucide-react'

// Import components
import EmojiPicker from './EmojiPicker'
import FileUpload from './FileUpload'
import VoiceInput from './VoiceInput'

// Import hooks
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { usePasteHandler } from '@/hooks/usePasteHandler'

// Import types
import type { FileAttachment } from '@/types'

interface MessageInputProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  onKeyDown?: (e: React.KeyboardEvent) => void
  onFileUpload?: (files: FileAttachment[]) => void
  disabled?: boolean
  placeholder?: string
  maxLength?: number
  className?: string
}

const MessageInput = forwardRef<HTMLTextAreaElement, MessageInputProps>(({
  value,
  onChange,
  onSend,
  onKeyDown,
  onFileUpload,
  disabled = false,
  placeholder = "Type your message...",
  maxLength = 10000,
  className = '',
}, ref) => {
  // State
  const [isFocused, setIsFocused] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [showFileUpload, setShowFileUpload] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [attachments, setAttachments] = useState<FileAttachment[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [characterCount, setCharacterCount] = useState(0)

  // Refs
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const emojiPickerRef = useRef<HTMLDivElement>(null)

  // Local storage for draft
  const [draft, setDraft] = useLocalStorage('message-draft', '')

  // Merge refs
  const mergedRef = useCallback((node: HTMLTextAreaElement) => {
    textareaRef.current = node
    if (typeof ref === 'function') {
      ref(node)
    } else if (ref) {
      ref.current = node
    }
  }, [ref])

  // Auto-resize textarea
  const adjustTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    textarea.style.height = 'auto'
    const scrollHeight = textarea.scrollHeight
    const maxHeight = 200 // Max height in pixels
    
    if (scrollHeight > maxHeight) {
      textarea.style.height = `${maxHeight}px`
      textarea.style.overflowY = 'auto'
    } else {
      textarea.style.height = `${Math.max(scrollHeight, 44)}px`
      textarea.style.overflowY = 'hidden'
    }
  }, [])

  // Handle input change
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value
    if (newValue.length <= maxLength) {
      onChange(newValue)
      setCharacterCount(newValue.length)
      setDraft(newValue)
      adjustTextareaHeight()
    }
  }, [onChange, maxLength, setDraft, adjustTextareaHeight])

  // Handle key down
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Handle send shortcut
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.shiftKey) {
      e.preventDefault()
      if (!disabled && value.trim()) {
        onSend()
      }
      return
    }

    // Handle line break
    if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
      // On mobile or when configured, send on Enter
      if (window.innerWidth < 768) {
        e.preventDefault()
        if (!disabled && value.trim()) {
          onSend()
        }
        return
      }
    }

    onKeyDown?.(e)
  }, [disabled, value, onSend, onKeyDown])

  // Handle emoji selection
  const handleEmojiSelect = useCallback((emoji: string) => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart || 0
    const end = textarea.selectionEnd || 0
    const newValue = value.substring(0, start) + emoji + value.substring(end)
    
    onChange(newValue)
    setCharacterCount(newValue.length)
    
    // Restore cursor position
    setTimeout(() => {
      textarea.setSelectionRange(start + emoji.length, start + emoji.length)
      textarea.focus()
    }, 0)

    setShowEmojiPicker(false)
  }, [value, onChange])

  // Handle file selection
  const handleFileSelect = useCallback((files: File[]) => {
    const newAttachments: FileAttachment[] = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
    }))

    setAttachments(prev => [...prev, ...newAttachments])
    onFileUpload?.(newAttachments)
    setShowFileUpload(false)
  }, [onFileUpload])

  // Handle attachment removal
  const handleRemoveAttachment = useCallback((attachmentId: string) => {
    setAttachments(prev => {
      const updated = prev.filter(att => att.id !== attachmentId)
      const removed = prev.find(att => att.id === attachmentId)
      
      // Cleanup preview URL
      if (removed?.preview) {
        URL.revokeObjectURL(removed.preview)
      }
      
      return updated
    })
  }, [])

  // Handle drag and drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)

    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      handleFileSelect(files)
    }
  }, [handleFileSelect])

  // Handle paste
  const { handlePaste } = usePasteHandler({
    onFilesPasted: handleFileSelect,
    onTextPasted: (text) => {
      const textarea = textareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart || 0
      const end = textarea.selectionEnd || 0
      const newValue = value.substring(0, start) + text + value.substring(end)
      
      if (newValue.length <= maxLength) {
        onChange(newValue)
        setCharacterCount(newValue.length)
      }
    }
  })

  // Voice recording handlers
  const handleVoiceStart = useCallback(() => {
    setIsRecording(true)
  }, [])

  const handleVoiceStop = useCallback((transcript: string) => {
    setIsRecording(false)
    if (transcript) {
      onChange(value + (value ? ' ' : '') + transcript)
      setCharacterCount((value + (value ? ' ' : '') + transcript).length)
    }
  }, [value, onChange])

  const handleVoiceError = useCallback((error: string) => {
    setIsRecording(false)
    console.error('Voice input error:', error)
  }, [])

  // Initialize from draft
  useEffect(() => {
    if (draft && !value) {
      onChange(draft)
      setCharacterCount(draft.length)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Adjust height on value change
  useEffect(() => {
    adjustTextareaHeight()
  }, [value, adjustTextareaHeight])

  // Close emoji picker on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false)
      }
    }

    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showEmojiPicker])

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'ctrl+/': () => setShowEmojiPicker(!showEmojiPicker),
    'ctrl+u': () => fileInputRef.current?.click(),
    'escape': () => {
      setShowEmojiPicker(false)
      setShowFileUpload(false)
    }
  })

  const canSend = !disabled && (value.trim() || attachments.length > 0)
  const isNearLimit = characterCount > maxLength * 0.9

  return (
    <div className={`relative bg-white dark:bg-gray-800 ${className}`}>
      {/* Attachments preview */}
      {attachments.length > 0 && (
        <div className="border-b border-gray-200 dark:border-gray-700 p-3">
          <div className="flex flex-wrap gap-2">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="relative group bg-gray-100 dark:bg-gray-700 rounded-lg p-2 pr-8"
              >
                <div className="flex items-center space-x-2">
                  {attachment.preview ? (
                    <img
                      src={attachment.preview}
                      alt={attachment.name}
                      className="w-8 h-8 rounded object-cover"
                    />
                  ) : (
                    <File className="w-5 h-5 text-gray-500" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                      {attachment.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {(attachment.size / 1024 / 1024).toFixed(1)} MB
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveAttachment(attachment.id)}
                  className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main input area */}
      <div
        className={`relative border-2 transition-colors ${
          dragOver
            ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/20'
            : isFocused
              ? 'border-primary-300 dark:border-primary-600'
              : 'border-transparent'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex items-end space-x-2 p-4">
          {/* File upload button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            className="flex-shrink-0 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            aria-label="Attach file"
          >
            <Paperclip className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>

          {/* Text input */}
          <div className="flex-1 relative">
            <textarea
              ref={mergedRef}
              value={value}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onPaste={handlePaste}
              placeholder={placeholder}
              disabled={disabled}
              className="w-full resize-none border-0 outline-none bg-transparent text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
              style={{
                minHeight: '44px',
                maxHeight: '200px',
                lineHeight: '1.5',
              }}
              rows={1}
            />

            {/* Character count */}
            {isNearLimit && (
              <div className={`absolute bottom-1 right-1 text-xs ${
                characterCount >= maxLength 
                  ? 'text-red-500' 
                  : 'text-yellow-500'
              }`}>
                {characterCount}/{maxLength}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex-shrink-0 flex items-center space-x-1">
            {/* Emoji picker */}
            <div className="relative" ref={emojiPickerRef}>
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                disabled={disabled}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Add emoji"
              >
                <Smile className="w-5 h-5 text-gray-500 dark:text-gray-400" />
              </button>

              {showEmojiPicker && (
                <div className="absolute bottom-full right-0 mb-2 z-50">
                  <EmojiPicker onEmojiSelect={handleEmojiSelect} />
                </div>
              )}
            </div>

            {/* Voice input */}
            <VoiceInput
              onStart={handleVoiceStart}
              onStop={handleVoiceStop}
              onError={handleVoiceError}
              disabled={disabled}
              isRecording={isRecording}
            />

            {/* Send button */}
            <button
              type="button"
              onClick={onSend}
              disabled={!canSend}
              className={`p-2 rounded-lg transition-all ${
                canSend
                  ? 'bg-primary-500 text-white hover:bg-primary-600 shadow-sm'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
              }`}
              aria-label="Send message"
            >
              {disabled ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Drag overlay */}
        {dragOver && (
          <div className="absolute inset-0 bg-primary-500/10 border-2 border-dashed border-primary-400 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <File className="w-8 h-8 text-primary-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-primary-700 dark:text-primary-300">
                Drop files here to attach
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => {
          const files = Array.from(e.target.files || [])
          if (files.length > 0) {
            handleFileSelect(files)
          }
          e.target.value = '' // Reset input
        }}
        className="hidden"
        accept="image/*,text/*,.pdf,.doc,.docx"
      />

      {/* Keyboard shortcuts hint */}
      <div className="px-4 pb-2 text-xs text-gray-500 dark:text-gray-400">
        <span className="hidden sm:inline">
          Press {navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'}+Enter to send
        </span>
        <span className="sm:hidden">
          Press Enter to send
        </span>
      </div>
    </div>
  )
})

MessageInput.displayName = 'MessageInput'

export default MessageInput