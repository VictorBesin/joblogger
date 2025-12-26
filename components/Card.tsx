import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  action?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, className = '', title, action }) => {
  return (
    <div className={`bg-slate-900/50 backdrop-blur-sm border border-slate-800/60 rounded-2xl shadow-sm p-6 ${className}`}>
      {(title || action) && (
        <div className="flex justify-between items-center mb-6 border-b border-slate-800/50 pb-4">
          {title && <h3 className="text-lg font-bold text-slate-200 tracking-tight">{title}</h3>}
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
};