import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { UserSearchResult } from '../types/user';

const DEBOUNCE_MS = 250; //wait until typing pauses instead of one request per key

interface SearchState {
  query: string; //which query these results belong to
  users: UserSearchResult[];
  failed: boolean;
}

//navbar @users search against the backend, so people who never posted show up too
//(filtering the feed only ever found post authors)
export const useUserSearch = (rawQuery: string, enabled: boolean) => {
  const query = rawQuery.trim().replace(/^@/, '');
  const isActive = enabled && query.length > 0;
  const [state, setState] = useState<SearchState>({ query: '', users: [], failed: false });

  useEffect(() => {
    if (!isActive) return;
    let cancelled = false; //an older slower response must not overwrite a newer one
    const timer = setTimeout(() => {
      api
        .get<UserSearchResult[]>(`/users?q=${encodeURIComponent(query)}`)
        .then((users) => !cancelled && setState({ query, users, failed: false }))
        .catch(() => !cancelled && setState({ query, users: [], failed: true }));
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isActive]);

  //results are only shown for the query they were fetched for, no stale list while typing
  const isCurrent = state.query === query;
  return {
    isActive,
    users: isActive && isCurrent ? state.users : [],
    isSearching: isActive && !isCurrent,
    failed: isActive && isCurrent && state.failed,
  };
};
