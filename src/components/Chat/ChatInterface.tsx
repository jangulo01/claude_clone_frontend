import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Paperclip, Mic, Square, Settings, Menu, X } from 'lucide-react';
import { MessageList } from './MessageList';
import { ConversationSidebar } from './ConversationSidebar';
import { ArtifactRenderer } from '../Artifacts/ArtifactRenderer';
import { ContextSearch } from '../Context/ContextSearch';
import { useConversation } from '../../hooks/useConversation';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { Message, Conversation, Artifact } from '../../types/chat';
import { cn } from '../../utils/helpers';

interface ChatInterfaceProps {
  className?: string;
  initialConversationId?: string;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  className,
  initialConversationId
}) => {
  // State management
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(
    initialConversationId || null
  );
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [selectedArtifact, setSelectedArtifact] = useState<Artifact | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [showContextSearch, setShowContextSearch] = useState(false);
  
  // Refs
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Hooks
  const {
    conversation,
    messages,
    loading,
    sendMessage,
    createNewConversation,
    refreshConversation,
    error
  } = useConversation(currentConversationId);
  
  const { isConnected, lastMessage } = useWebSocket(currentConversationId);
  
  const [sidebarState, setSidebarState] = useLocalStorage('sidebar-open', true);

  // Effects
  useEffect(() => {
    setIsSidebarOpen(sidebarState);
  }, [sidebarState]);

  useEffect(() => {
    if (lastMessage) {
      setIsTyping(false);
    }
  }, [lastMessage]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-focus input when conversation changes
  useEffect(() => {
    if (inputRef.current && !loading) {
      inputRef.current.focus();
    }
  }, [currentConversationId, loading]);

  // Handlers
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleSendMessage = useCallback(async () => {
    if (!inputMessage.trim() || loading) return;

    const messageContent = inputMessage.trim();
    setInputMessage('');
    setIsTyping(true);

    try {
      let conversationId = currentConversationId;
      
      // Create new conversation if none exists
      if (!conversationId) {
        const newConversation = await createNewConversation(messageContent);
        conversationId = newConversation.id;
        setCurrentConversationId(conversationId);
      }

      await sendMessage(messageContent);
      
    } catch (error) {
      console.error('Error sending message:', error);
      setIsTyping(false);
    }
  }, [inputMessage, currentConversationId, loading, sendMessage, createNewConversation]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  const handleNewConversation = useCallback(async () => {
    setCurrentConversationId(null);
    setInputMessage('');
    setSelectedArtifact(null);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleConversationSelect = useCallback((conversationId: string) => {
    setCurrentConversationId(conversationId);
    setSelectedArtifact(null);
  }, []);

  const handleToggleSidebar = useCallback(() => {
    const newState = !isSidebarOpen;
    setIsSidebarOpen(newState);
    setSidebarState(newState);
  }, [isSidebarOpen, setSidebarState]);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      // TODO: Implement file upload functionality
      console.log('Files selected:', files);
    }
  }, []);

  const handleVoiceRecording = useCallback(() => {
    if (isRecording) {
      // Stop recording
      setIsRecording(false);
      // TODO: Implement voice recording stop
    } else {
      // Start recording
      setIsRecording(true);
      // TODO: Implement voice recording start
    }
  }, [isRecording]);

  const handleArtifactSelect = useCallback((artifact: Artifact) => {
    setSelectedArtifact(artifact);
  }, []);

  const handleContextSearch = useCallback((query: string) => {
    setShowContextSearch(true);
    // TODO: Implement context search
  }, []);

  // Auto-resize textarea
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);
    
    // Auto-resize
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
  }, []);

  return (
    <div className={cn(
      'flex h-screen bg-gray-50 dark:bg-gray-900',
      className
    )}>
      {/* Sidebar */}
      <div className={cn(
        'transition-all duration-300 ease-in-out',
        isSidebarOpen ? 'w-80' : 'w-0'
      )}>
        <ConversationSidebar
          isOpen={isSidebarOpen}
          currentConversationId={currentConversationId}
          onConversationSelect={handleConversationSelect}
          onNewConversation={handleNewConversation}
          onToggleSidebar={handleToggleSidebar}
        />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {!isSidebarOpen && (
                <button
                  onClick={handleToggleSidebar}
                  className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <Menu className="w-5 h-5" />
                </button>
              )}
              
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-green-500" title="Connected" />
                <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {conversation?.title || 'New Conversation'}
                </h1>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowContextSearch(!showContextSearch)}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Search Context"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          {/* Connection Status */}
          {!isConnected && (
            <div className="mt-2 px-3 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 text-sm rounded-md">
              Reconnecting...
            </div>
          )}
        </header>

        {/* Context Search Panel */}
        {showContextSearch && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border-b border-blue-200 dark:border-blue-800 p-4">
            <ContextSearch
              conversationId={currentConversationId}
              onSearch={handleContextSearch}
              onClose={() => setShowContextSearch(false)}
            />
          </div>
        )}

        {/* Chat Content */}
        <div className="flex-1 flex">
          {/* Messages */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 overflow-y-auto">
              {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 text-sm">
                  Error: {error.message}
                  <button
                    onClick={refreshConversation}
                    className="ml-2 underline hover:no-underline"
                  >
                    Retry
                  </button>
                </div>
              )}
              
              <MessageList
                messages={messages}
                loading={loading}
                isTyping={isTyping}
                onArtifactSelect={handleArtifactSelect}
                className="p-4"
              />
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4">
              <div className="max-w-4xl mx-auto">
                <div className="flex items-end space-x-3">
                  {/* File Upload */}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Attach file"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>

                  {/* Message Input */}
                  <div className="flex-1 relative">
                    <textarea
                      ref={inputRef}
                      value={inputMessage}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      placeholder="Message Claude..."
                      disabled={loading}
                      className={cn(
                        'w-full min-h-[44px] max-h-[200px] p-3 pr-12',
                        'bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600',
                        'rounded-xl resize-none',
                        'text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400',
                        'focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent',
                        'disabled:opacity-50 disabled:cursor-not-allowed',
                        'transition-colors'
                      )}
                      rows={1}
                    />
                    
                    {/* Character Count */}
                    {inputMessage.length > 0 && (
                      <div className="absolute bottom-1 right-1 text-xs text-gray-400 dark:text-gray-500">
                        {inputMessage.length}
                      </div>
                    )}
                  </div>

                  {/* Voice Recording */}
                  <button
                    onClick={handleVoiceRecording}
                    disabled={loading}
                    className={cn(
                      'p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
                      isRecording
                        ? 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/20'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700'
                    )}
                    title={isRecording ? "Stop recording" : "Start voice recording"}
                  >
                    {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>

                  {/* Send Button */}
                  <button
                    onClick={handleSendMessage}
                    disabled={!inputMessage.trim() || loading}
                    className={cn(
                      'p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
                      inputMessage.trim() && !loading
                        ? 'text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600'
                        : 'text-gray-400 dark:text-gray-500 bg-gray-200 dark:bg-gray-700'
                    )}
                    title="Send message"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>

                {/* Input Hints */}
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Press Enter to send, Shift+Enter for new line
                </div>
              </div>
            </div>
          </div>

          {/* Artifact Panel */}
          {selectedArtifact && (
            <div className="w-1/2 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                  {selectedArtifact.title}
                </h3>
                <button
                  onClick={() => setSelectedArtifact(null)}
                  className="p-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="h-full overflow-hidden">
                <ArtifactRenderer
                  artifact={selectedArtifact}
                  className="h-full"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,text/*,.pdf,.doc,.docx,.txt,.json,.csv"
        onChange={handleFileUpload}
        className="hidden"
      />
    </div>
  );
};