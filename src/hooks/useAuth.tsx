import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import type { Profile } from "../types";
const Context = createContext<{
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
}>({
  session: null,
  profile: null,
  loading: true,
  error: "",
  reload: async () => {},
});
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null),
    [profile, setProfile] = useState<Profile | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  async function reload() {
    const {
      data: { session: s },
    } = await supabase.auth.getSession();
    setSession(s);
    if (s) {
      const { data, error: e } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", s.user.id)
        .single();
      setProfile(data);
      setError(e?.message || "");
    } else {
      setProfile(null);
      setError("");
    }
    setLoading(false);
  }
  useEffect(() => {
    void reload();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => void reload(), 0);
    });
    return () => subscription.unsubscribe();
  }, []);
  return (
    <Context.Provider value={{ session, profile, loading, error, reload }}>
      {children}
    </Context.Provider>
  );
}
export const useAuth = () => useContext(Context);
