import React, { useMemo, useRef, useEffect, useState } from 'react'
import { FixedSizeList as List } from 'react-window'
import { useInView } from 'react-intersection-observer'
import { format, isToday, isYesterday, isSameDay } from 'date-fns'
import { 
  Bot, 
  User, 
  AlertTriangle, 
  RefreshCw,
  ChevronDown,
  Clock
} from 'lucide-react'

// Import components
import MessageBubble from './MessageBubble'
import MessageActions from './MessageActions'
import MessageTimestamp from './MessageTimestamp'
import TypingIndicator from './TypingIndicator'

// Import hooks
import { useVirtualList } from '@/hooks/useVirtualList'

// Import types
import type { ChatMessage, Artifact, MessageStatus } from '@/types'

interface MessageListProps {
  messages: ChatMessage[]
  isLoading?: boolean
  onUpdateMessage?: (messageId: string, content: string) => void
  onDeleteMessage?: (messageId: string) => void
  onSelectArtifact?: (artifact: Artifact) => void
  onResendMessage?: (messageId: string) => void
  className?: string
}

interface MessageGroupProps {
  messages: ChatMessage[]
  date: Date
  onUpdateMessage?: (messageId: string, content: string) => void
  onDeleteMessage?: (messageId: string) => void
  onSelectArtifact?: (artifact: Artifact) => void
  onResendMessage?: (messageId: string) => void
}

interface MessageItemProps {
  message: ChatMessage
  showAvatar?: boolean
  showTimestamp?: boolean
  onUpdateMessage?: (messageId: string, content: string) => void
  onDeleteMessage?: (messageId: string) => void
  onSelectArtifact?: (artifact: Artifact) => void
  onResendMessage?: (messageId: string) => void
}

// Date divider component
const DateDivider: React.FC<{ date: Date }> = ({ date }) => {
  const formatDate = (date: Date) => {
    if (isToday(date)) return 'Today'
    if (isYesterday(date)) return 'Yesterday'
    return format(date, 'MMMM d, yyyy')
  }

  return (
    <div className="flex items-center my-6">
      <div className="flex-1 border-t border-gray-200 dark:border-gray-700"></div>
      <div className="px-4 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-xs font-medium text-gray-500 dark:text-gray-400">
        {formatDate(date)}
      </div>
      <div className="flex-1 border-t border-gray-200 dark:border-gray-700"></div>
    </div>
  )
}

// Message item component
const MessageItem: React.FC<MessageItemProps> = ({
  message,
  showAvatar = true,
  showTimestamp = true,
  onUpdateMessage,
  onDeleteMessage,
  onSelectArtifact,
  onResendMessage,
}) => {
  const [isHovered, setIsHovered] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(message.content)

  const isUser = message.role === 'user'
  const isSystem = message.role === 'system'
  const isError = message.status === 'error'
  const isPending = message.status === 'pending'

  const handleEdit = () => {
    if (onUpdateMessage && editContent.trim() !== message.content) {
      onUpdateMessage(message.id, editContent.trim())
    }
    setIsEditing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleEdit()
    } else if (e.key === 'Escape') {
      setIsEditing(false)
      setEditContent(message.content)
    }
  }

  return (
    <div
      className={`group flex items-start space-x-3 py-4 px-6 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${
        isSystem ? 'bg-yellow-50 dark:bg-yellow-900/10' : ''
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Avatar */}
      {showAvatar && (
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser 
            ? 'bg-primary-500 text-white' 
            : isSystem
              ? 'bg-yellow-500 text-white'
              : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
        }`}>
          {isUser ? (
            <User className="w-4 h-4" />
          ) : isSystem ? (
            <AlertTriangle className="w-4 h-4" />
          ) : (
            <Bot className="w-4 h-4" />
          )}
        </div>
      )}

      {/* Message content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline space-x-2 mb-1">
          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
            {isUser ? 'You' : isSystem ? 'System' : 'Claude'}
          </span>
          {showTimestamp && (
            <MessageTimestamp 
              timestamp={message.timestamp} 
              status={message.status}
              className="text-xs text-gray-500 dark:text-gray-400"
            />
          )}
        </div>

        {/* Message bubble */}
        <div className="relative">
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-none"
                rows={Math.max(2, editContent.split('\n').length)}
                autoFocus
              />
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => {
                    setIsEditing(false)
                    setEditContent(message.content)
                  }}
                  className="btn btn-ghost btn-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEdit}
                  className="btn btn-primary btn-sm"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <MessageBubble
              message={message}
              onSelectArtifact={onSelectArtifact}
              className={`${
                isUser 
                  ? 'bg-primary-500 text-white ml-auto max-w-[80%]' 
                  : isSystem
                    ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-800'
                    : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700 max-w-[80%]'
              } ${isPending ? 'opacity-70' : ''} ${isError ? 'border-red-300 dark:border-red-700' : ''}`}
            />
          )}

          {/* Status indicators */}
          {isPending && (
            <div className="absolute -bottom-6 right-0 flex items-center space-x-1 text-xs text-gray-500 dark:text-gray-400">
              <div className="animate-spin rounded-full h-3 w-3 border border-gray-300 border-t-primary-500"></div>
              <span>Sending...</span>
            </div>
          )}

          {isError && (
            <div className="absolute -bottom-6 right-0 flex items-center space-x-1 text-xs text-red-500 dark:text-red-400">
              <AlertTriangle className="w-3 h-3" />
              <span>Failed to send</span>
              {onResendMessage && (
                <button
                  onClick={() => onResendMessage(message.id)}
                  className="underline hover:no-underline"
                >
                  Retry
                </button>
              )}
            </div>
          )}
        </div>

        {/* Artifacts */}
        {message.artifacts && message.artifacts.length > 0 && (
          <div className="mt-3 space-y-2">
            {message.artifacts.map((artifact) => (
              <button
                key={artifact.id}
                onClick={() => onSelectArtifact?.(artifact)}
                className="flex items-center space-x-2 p-2 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors w-full text-left"
              >
                <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {artifact.title}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {artifact.type}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Message actions */}
      {(isHovered || isEditing) && !isPending && !isSystem && (
        <MessageActions
          message={message}
          onEdit={isUser ? () => setIsEditing(true) : undefined}
          onDelete={onDeleteMessage ? () => onDeleteMessage(message.id) : undefined}
          onResend={isError && onResendMessage ? () => onResendMessage(message.id) : undefined}
          className="opacity-0 group-hover:opacity-100 transition-opacity"
        />
      )}
    </div>
  )
}

// Message group component
const MessageGroup: React.FC<MessageGroupProps> = ({
  messages,
  date,
  onUpdateMessage,
  onDeleteMessage,
  onSelectArtifact,
  onResendMessage,
}) => {
  return (
    <div>
      <DateDivider date={date} />
      {messages.map((message, index) => {
        const prevMessage = messages[index - 1]
        const showAvatar = !prevMessage || prevMessage.role !== message.role
        const showTimestamp = index === 0 || 
          !prevMessage || 
          prevMessage.role !== message.role ||
          message.timestamp.getTime() - prevMessage.timestamp.getTime() > 5 * 60 * 1000 // 5 minutes

        return (
          <MessageItem
            key={message.id}
            message={message}
            showAvatar={showAvatar}
            showTimestamp={showTimestamp}
            onUpdateMessage={onUpdateMessage}
            onDeleteMessage={onDeleteMessage}
            onSelectArtifact={onSelectArtifact}
            onResendMessage={onResendMessage}
          />
        )
      })}
    </div>
  )
}

// Main MessageList component
const MessageList: React.FC<MessageListProps> = ({
  messages,
  isLoading = false,
  onUpdateMessage,
  onDeleteMessage,
  onSelectArtifact,
  onResendMessage,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [autoScroll, setAutoScroll] = useState(true)
  const [showScrollButton, setShowScrollButton] = useState(false)

  // Intersection observer for auto-scroll detection
  const { ref: bottomRef, inView: isAtBottom } = useInView({
    threshold: 0.1,
  })

  // Group messages by date
  const messageGroups = useMemo(() => {
    const groups: { date: Date; messages: ChatMessage[] }[] = []
    
    messages.forEach((message) => {
      const messageDate = new Date(message.timestamp)
      const lastGroup = groups[groups.length - 1]
      
      if (!lastGroup || !isSameDay(lastGroup.date, messageDate)) {
        groups.push({ date: messageDate, messages: [message] })
      } else {
        lastGroup.messages.push(message)
      }
    })
    
    return groups
  }, [messages])

  // Auto-scroll behavior
  useEffect(() => {
    if (autoScroll && isAtBottom) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, autoScroll, isAtBottom, bottomRef])

  // Handle scroll events
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100
      
      setAutoScroll(isNearBottom)
      setShowScrollButton(!isNearBottom && messages.length > 0)
    }

    container.addEventListener('scroll', handleScroll)
    return () => container.removeEventListener('scroll', handleScroll)
  }, [messages.length])

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    setAutoScroll(true)
  }

  if (messages.length === 0 && !isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Bot className="w-8 h-8 text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No messages yet
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            Start the conversation by sending a message below.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative flex-1 overflow-hidden ${className}`}>
      <div
        ref={containerRef}
        className="h-full overflow-y-auto scrollbar-thin"
      >
        <div className="py-4">
          {messageGroups.map((group, index) => (
            <MessageGroup
              key={group.date.toISOString()}
              messages={group.messages}
              date={group.date}
              onUpdateMessage={onUpdateMessage}
              onDeleteMessage={onDeleteMessage}
              onSelectArtifact={onSelectArtifact}
              onResendMessage={onResendMessage}
            />
          ))}
          
          {/* Loading indicator */}
          {isLoading && (
            <div className="px-6 py-4">
              <TypingIndicator />
            </div>
          )}
          
          {/* Bottom marker for auto-scroll */}
          <div ref={bottomRef} className="h-1" />
        </div>
      </div>

      {/* Scroll to bottom button */}
      {showScrollButton && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-4 right-4 w-10 h-10 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors z-10"
          aria-label="Scroll to bottom"
        >
          <ChevronDown className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
      )}
    </div>
  )
}

export default MessageList