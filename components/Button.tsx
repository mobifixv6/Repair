
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  isLoading,
  ...props 
}) => {
  const baseStyle = "px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 active:scale-95";
  
  const hasCustomBg = /\bbg-[a-z]+/.test(className);
  const hasCustomText = /\btext-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|primary|secondary)/.test(className);

  const variants = {
    primary: `${hasCustomBg ? '' : 'bg-primary hover:bg-teal-800'} ${hasCustomText ? '' : 'text-white'} shadow-md`,
    secondary: `${hasCustomBg ? '' : 'bg-secondary hover:bg-amber-600'} ${hasCustomText ? '' : 'text-white'} shadow-md`,
    danger: `${hasCustomBg ? '' : 'bg-red-500 hover:bg-red-600'} ${hasCustomText ? '' : 'text-white'}`,
    ghost: "bg-transparent text-gray-600 hover:bg-gray-100 border border-gray-300"
  };

  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${isLoading ? 'opacity-70 cursor-not-allowed' : ''} ${className}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? (
        <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full block"></span>
      ) : children}
    </button>
  );
};