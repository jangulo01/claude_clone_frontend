import React, { forwardRef, useState } from 'react';
import { Eye, EyeOff, AlertCircle, CheckCircle, X } from 'lucide-react';

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  description?: string;
  error?: string;
  success?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'filled' | 'underline';
  clearable?: boolean;
  onClear?: () => void;
  loading?: boolean;
  fullWidth?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
  label,
  description,
  error,
  success,
  leftIcon,
  rightIcon,
  size = 'md',
  variant = 'default',
  type = 'text',
  clearable = false,
  onClear,
  loading = false,
  fullWidth = true,
  className = '',
  value,
  disabled,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const hasError = Boolean(error);
  const hasSuccess = Boolean(success);
  const hasValue = Boolean(value && String(value).length > 0);
  const isPassword = type === 'password';

  const baseClasses = [
    'transition-all duration-200',
    'focus:outline-none',
    disabled ? 'cursor-not-allowed opacity-50' : 'cursor-text'
  ];

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-4 py-3 text-base'
  };

  const variantClasses = {
    default: [
      'border rounded-lg bg-white',
      hasError ? 'border-red-300 focus:border-red-500 focus:ring-red-500' :
      hasSuccess ? 'border-green-300 focus:border-green-500 focus:ring-green-500' :
      'border-gray-300 focus:border-blue-500 focus:ring-blue-500',
      'focus:ring-2 focus:ring-opacity-20'
    ],
    filled: [
      'border-0 rounded-lg',
      hasError ? 'bg-red-50 focus:bg-red-100' :
      hasSuccess ? 'bg-green-50 focus:bg-green-100' :
      'bg-gray-100 focus:bg-gray-200'
    ],
    underline: [
      'border-0 border-b-2 rounded-none bg-transparent px-0',
      hasError ? 'border-red-300 focus:border-red-500' :
      hasSuccess ? 'border-green-300 focus:border-green-500' :
      'border-gray-300 focus:border-blue-500'
    ]
  };

  const iconSizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-4 w-4',
    lg: 'h-5 w-5'
  };

  const inputClasses = [
    ...baseClasses,
    ...variantClasses[variant],
    sizeClasses[size],
    leftIcon ? 'pl-10' : '',
    (rightIcon || isPassword || clearable || hasError || hasSuccess) ? 'pr-10' : '',
    fullWidth ? 'w-full' : '',
    className
  ].filter(Boolean).join(' ');

  const iconSize = iconSizeClasses[size];

  const renderIcon = (icon: React.ReactNode, position: 'left' | 'right') => {
    if (React.isValidElement(icon)) {
      return React.cloneElement(icon as React.ReactElement, {
        className: `${iconSize} ${icon.props.className || ''}`.trim()
      });
    }
    return icon;
  };

  const handleClear = () => {
    onClear?.();
    if (props.onChange) {
      props.onChange({
        target: { value: '' }
      } as React.ChangeEvent<HTMLInputElement>);
    }
  };

  const getRightIcon = () => {
    if (loading) {
      return (
        <div className="animate-spin">
          <div className={`${iconSize} border-2 border-gray-300 border-t-blue-600 rounded-full`} />
        </div>
      );
    }

    if (hasError) {
      return <AlertCircle className={`${iconSize} text-red-500`} />;
    }

    if (hasSuccess) {
      return <CheckCircle className={`${iconSize} text-green-500`} />;
    }

    if (isPassword) {
      return (
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className={`${iconSize} text-gray-400 hover:text-gray-600 transition-colors`}
          tabIndex={-1}
        >
          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      );
    }

    if (clearable && hasValue && !disabled) {
      return (
        <button
          type="button"
          onClick={handleClear}
          className={`${iconSize} text-gray-400 hover:text-gray-600 transition-colors`}
          tabIndex={-1}
        >
          <X size={16} />
        </button>
      );
    }

    if (rightIcon) {
      return renderIcon(rightIcon, 'right');
    }

    return null;
  };

  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={fullWidth ? 'w-full' : ''}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      
      {description && (
        <p className="text-xs text-gray-600 mb-2">{description}</p>
      )}

      <div className="relative">
        {leftIcon && (
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none">
            {renderIcon(leftIcon, 'left')}
          </div>
        )}

        <input
          ref={ref}
          type={inputType}
          value={value}
          disabled={disabled}
          className={inputClasses}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          {...props}
        />

        {getRightIcon() && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            {getRightIcon()}
          </div>
        )}
      </div>

      {error && (
        <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
          <AlertCircle size={12} />
          {error}
        </p>
      )}

      {success && !error && (
        <p className="mt-1 text-xs text-green-600 flex items-center gap-1">
          <CheckCircle size={12} />
          {success}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';