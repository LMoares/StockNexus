import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { readSession } from "./api/tokenUtils";
import { SessionContext } from "./useSession";

const sessionKey = "stocknexus.session";

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(() => readSession(sessionStorage.getItem(sessionKey)));
  const signIn = useCallback((token: string) => {
    const validSession = readSession(token);
    if (!validSession) throw new Error("StockNexus could not start a session. Sign in again.");
    setSession(validSession);
  }, []);

  const signOut = useCallback((token?: string) => {
    setSession((current) => !token || current?.token === token ? null : current);
  }, []);

  useEffect(() => {
    if (!session) {
      sessionStorage.removeItem(sessionKey);
      return;
    }

    sessionStorage.setItem(sessionKey, session.token);
    const expiry = window.setTimeout(
      () => signOut(session.token),
      Math.max(0, session.expiresAt - Date.now()),
    );
    return () => window.clearTimeout(expiry);
  }, [session, signOut]);

  const context = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut]);
  return <SessionContext.Provider value={context}>{children}</SessionContext.Provider>;
}
