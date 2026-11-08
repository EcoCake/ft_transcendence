import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { PublicProfile } from '../types/user';

type Result = { username: string; profile: PublicProfile | null };

//GET /users/:username for someone elses profile. null = own profile, nothing to fetch
export const usePublicProfile = (username: string | null) => {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!username) return;
    let cancelled = false;

    api.get<PublicProfile>(`/users/${encodeURIComponent(username)}`)
      .then((profile) => !cancelled && setResult({ username, profile }))
      .catch(() => !cancelled && setResult({ username, profile: null })); //404 or backend down -> page uses the fallback

    return () => {
      cancelled = true;
    };
  }, [username]);

  //only trust an answer that belongs to the username we are showing NOW
  return result?.username === username ? result.profile : null;
};
