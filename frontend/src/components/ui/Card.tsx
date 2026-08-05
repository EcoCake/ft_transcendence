import React, { useState } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

//extends framer-motions own prop type not React.HTMLAttributes<HTMLDivElement>:
//the two disagree on overlapping handlers (like onAnimationStart) which forces
//an any cast at the spread below if you extend the plain DOM type instead
interface CardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  variant?: 'default' | 'pop';
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  ...props
}) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{ y: -4, scale: 1.005 }}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      className={`relative bg-brand-surface rounded-2xl border border-brand-muted/30 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-200 min-w-0 ${className}`}
      {...props}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden transition-opacity duration-300"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(350px circle at ${mousePos.x}px ${mousePos.y}px, rgba(244, 172, 183, 0.35), transparent 70%)`,
        }}
      />
      <div className="relative z-10 min-w-0">{children}</div>
    </motion.div>
  );
};