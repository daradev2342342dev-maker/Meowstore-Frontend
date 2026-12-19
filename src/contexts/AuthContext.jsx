import { createContext, useContext, useEffect, useState } from 'react';
import { supabase, api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let currentId;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setProfile(previous => previous?.id === session?.user?.id ? previous : null);
      const nextId = session?.user?.id;
      if (!nextId || nextId !== currentId) setLoading(Boolean(nextId));
      currentId = nextId;
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    api.get('/users/me')
      .then(res => { if (active) setProfile(res.data.data); })
      .catch(() => { if (active) setProfile(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setLoading(false);
    setUser(null);
    setProfile(null);
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
