import React from 'react';
import { useTranslation } from 'react-i18next';
import { parseHashtags } from '../../utils/hashtags';
import type { SearchFilterType } from '../../hooks/useFeed';

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  activeFilter: SearchFilterType;
  onFilterChange: (filter: SearchFilterType) => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onQueryChange,
  activeFilter,
  onFilterChange,
}) => {
  const { t } = useTranslation();

  const filterTabs: { id: SearchFilterType; label: string }[] = [
    { id: 'tags', label: t('search.tags', '#Tags') },
    { id: 'users', label: t('search.users', '@Users') },
  ];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && query.trim()) {
      e.preventDefault();
      const trimmed = query.trim();

      if (activeFilter === 'tags') {
        onQueryChange(parseHashtags(trimmed).join(' '));
      } else if (activeFilter === 'users') {
        if (!trimmed.startsWith('@')) {
          onQueryChange(`@${trimmed}`);
        }
      }
    }
  };

  return (
    <div className="bg-brand-surface border border-brand-muted/20 rounded-2xl p-4 space-y-3">
      <div className="relative flex items-center">
        <span className="absolute left-3.5 text-brand-muted text-sm">🔍</span>
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            activeFilter === 'tags'
              ? t('search.tagPlaceholder', 'Search tags... (Press Enter to format)')
              : t('search.userPlaceholder', 'Search users... (Press Enter to format)')
          }
          className="w-full bg-brand-surface/60 border border-brand-muted/15 rounded-xl pl-9 pr-8 py-2 text-sm text-brand-text placeholder:text-brand-muted/60 focus:outline-none focus:border-brand-accent transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            className="absolute right-3 text-xs text-brand-muted hover:text-brand-text font-bold"
          >
            ✕
          </button>
        )}
      </div>

      <div className="flex gap-2 border-t border-brand-muted/10 pt-2">
        {filterTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              onFilterChange(tab.id);
              onQueryChange('');
            }}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              activeFilter === tab.id
                ? 'bg-brand-accent/15 text-brand-accent font-bold'
                : 'text-brand-muted hover:text-brand-text hover:bg-brand-surface/80'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
};