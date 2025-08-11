import React from 'react';
import { Loader2, Brain, MessageSquare, Code, Search } from 'lucide-react';

interface LoadingProps {
  variant?: 'spinner' | 'dots' | 'pulse' | 'skeleton' | 'typing' | 'brain' | 'search';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  text?: string;
  subtext?: string;
  fullScreen?: boolean;
  overlay?: boolean;
  className?: string;
  color?: 'blue' | 'gray' | 'purple' | 'green' | 'red';
}

export const Loading: React.FC<LoadingProps> = ({
  variant = 'spinner',
  size = 'md',
  text,
  subtext,
  fullScreen = false,
  overlay = false,
  className = '',
  color = 'blue'
}) => {
  const sizeClasses = {
    xs: { spinner: 'w-4 h-4', text: 'text-xs', container: 'gap-2' },
    sm: { spinner: 'w-5 h-5', text: 'text-sm', container: 'gap-2' },
    md: { spinner: 'w-6 h-6', text: 'text-base', container: 'gap-3' },
    lg: { spinner: 'w-8 h-8', text: 'text-lg', container: 'gap-4' },
    xl: { spinner: 'w-12 h-12', text: 'text-xl', container: 'gap-4' }
  };

  const colorClasses = {
    blue: {
      spinner: 'text-blue-600',
      dots: 'bg-blue-600',
      text: 'text-blue-700',
      bg: 'bg-blue-50'
    },
    gray: {
      spinner: 'text-gray-600',
      dots: 'bg-gray-600',
      text: 'text-gray-700',
      bg: 'bg-gray-50'
    },
    purple: {
      spinner: 'text-purple-600',
      dots: 'bg-purple-600',
      text: 'text-purple-700',
      bg: 'bg-purple-50'
    },
    green: {
      spinner: 'text-green-600',
      dots: 'bg-green-600',
      text: 'text-green-700',
      bg: 'bg-green-50'
    },
    red: {
      spinner: 'text-red-600',
      dots: 'bg-red-600',
      text: 'text-red-700',
      bg: 'bg-red-50'
    }
  };

  const renderSpinner = () => (
    <Loader2 className={`${sizeClasses[size].spinner} ${colorClasses[color].spinner} animate-spin`} />
  );

  const renderDots = () => (
    <div className="flex space-x-1">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className={`${sizeClasses[size].spinner.replace('w-', 'w-').replace('h-', 'h-').replace(/\d+/, '2')} ${colorClasses[color].dots} rounded-full animate-pulse`}
          style={{
            animationDelay: `${index * 0.2}s`,
            animationDuration: '1s'
          }}
        />
      ))}
    </div>
  );

  const renderPulse = () => (
    <div className="flex space-x-2">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className={`${sizeClasses[size].spinner.replace(/\d+/, '3')} ${colorClasses[color].dots} rounded-full animate-bounce`}
          style={{
            animationDelay: `${index * 0.1}s`
          }}
        />
      ))}
    </div>
  );

  const renderSkeleton = () => (
    <div className="animate-pulse space-y-3">
      <div className="flex space-x-3">
        <div className="rounded-full bg-gray-300 h-10 w-10"></div>
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-gray-300 rounded w-3/4"></div>
          <div className="h-4 bg-gray-300 rounded w-1/2"></div>
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-gray-300 rounded"></div>
        <div className="h-4 bg-gray-300 rounded w-5/6"></div>
        <div className="h-4 bg-gray-300 rounded w-4/6"></div>
      </div>
    </div>
  );

  const renderTyping = () => (
    <div className="flex items-center space-x-2">
      <MessageSquare className={`${sizeClasses[size].spinner} ${colorClasses[color].spinner}`} />
      <div className="flex space-x-1">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className={`w-2 h-2 ${colorClasses[color].dots} rounded-full animate-bounce`}
            style={{
              animationDelay: `${index * 0.3}s`,
              animationDuration: '0.8s'
            }}
          />
        ))}
      </div>
    </div>
  );

  const renderBrain = () => (
    <div className="flex items-center space-x-2">
      <Brain className={`${sizeClasses[size].spinner} ${colorClasses[color].spinner} animate-pulse`} />
      <div className="flex space-x-1">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className={`w-1 ${sizeClasses[size].spinner.replace('w-', 'h-')} ${colorClasses[color].dots} rounded-full animate-pulse`}
            style={{
              animationDelay: `${index * 0.15}s`,
              animationDuration: '1.2s'
            }}
          />
        ))}
      </div>
    </div>
  );

  const renderSearch = () => (
    <div className="flex items-center space-x-2">
      <Search className={`${sizeClasses[size].spinner} ${colorClasses[color].spinner} animate-pulse`} />
      <div className="flex space-x-1">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className={`w-2 h-2 ${colorClasses[color].dots} rounded-full animate-ping`}
            style={{
              animationDelay: `${index * 0.4}s`,
              animationDuration: '1s'
            }}
          />
        ))}
      </div>
    </div>
  );

  const renderVariant = () => {
    switch (variant) {
      case 'dots':
        return renderDots();
      case 'pulse':
        return renderPulse();
      case 'skeleton':
        return renderSkeleton();
      case 'typing':
        return renderTyping();
      case 'brain':
        return renderBrain();
      case 'search':
        return renderSearch();
      case 'spinner':
      default:
        return renderSpinner();
    }
  };

  const containerClasses = [
    'flex flex-col items-center justify-center',
    sizeClasses[size].container,
    fullScreen ? 'fixed inset-0 z-50' : '',
    overlay ? `${colorClasses[color].bg} bg-opacity-75` : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={containerClasses}>
      {renderVariant()}
      
      {(text || subtext) && variant !== 'skeleton' && (
        <div className="text-center">
          {text && (
            <div className={`font-medium ${sizeClasses[size].text} ${colorClasses[color].text}`}>
              {text}
            </div>
          )}
          {subtext && (
            <div className={`mt-1 ${sizeClasses[size === 'xs' ? 'xs' : 'sm'].text} text-gray-600`}>
              {subtext}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Preset loading components for common use cases
export const LoadingSpinner: React.FC<Omit<LoadingProps, 'variant'>> = (props) => (
  <Loading {...props} variant="spinner" />
);

export const LoadingDots: React.FC<Omit<LoadingProps, 'variant'>> = (props) => (
  <Loading {...props} variant="dots" />
);

export const LoadingTyping: React.FC<Omit<LoadingProps, 'variant'>> = (props) => (
  <Loading {...props} variant="typing" />
);

export const LoadingBrain: React.FC<Omit<LoadingProps, 'variant'>> = (props) => (
  <Loading {...props} variant="brain" />
);

export const LoadingSkeleton: React.FC<Omit<LoadingProps, 'variant'>> = (props) => (
  <Loading {...props} variant="skeleton" />
);

export const LoadingOverlay: React.FC<Omit<LoadingProps, 'overlay' | 'fullScreen'>> = (props) => (
  <Loading {...props} overlay={true} fullScreen={true} />
);