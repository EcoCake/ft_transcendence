import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

//extends framer-motions own prop type, not React.ButtonHTMLAttributes:
//the two disagree on overlapping handlers (like onAnimationStart) which forces
//an any cast at the spread below if you extend the plain DOM type instead
interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  children,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = "inline-flex items-center justify-center text-center font-bold transition-all duration-150 rounded-xl focus:outline-none select-none min-w-0";

  const variantStyles = {
    primary: "bg-brand-accent text-white shadow-sm hover:brightness-105 active:brightness-95",
    secondary: "bg-brand-muted/20 text-brand-text hover:bg-brand-muted/30",
    outline: "border-2 border-brand-muted/40 text-brand-text hover:bg-brand-muted/10",
    danger: "bg-rose-500 text-white hover:bg-rose-600",
  };

  const sizeStyles = {
    sm: "px-4 py-2.5 text-xs",
    md: "px-5 py-3 text-sm",
    lg: "px-6 py-3.5 text-base",
  };

  return (
    <motion.button
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      disabled={disabled}
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
      {...props}
    >
      <span className="truncate max-w-full">{children}</span>
    </motion.button>
  );
};