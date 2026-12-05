import { createContext, useCallback, useContext } from "react";
import { apiRequest, ApiError } from "./api/apiRequest";
import type { Session } from "./api/tokenUtils";

interface SessionContextValue {
  session: Session | null;
  signIn: (token: string) => void;
  signOut: (token?: string) => void;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("The session provider is missing.");
  return context;
}

export function useApi() {
  const { session, signOut } = useSession();
  const token = session?.token;

  return useCallback(async <T>(endpoint: string, options?: RequestInit): Promise<T> => {
    if (!token) throw new ApiError(401, ["Sign in to continue."]);
    try {
      return await apiRequest<T>(endpoint, token, options);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) signOut(token);
      throw error;
    }
  }, [token, signOut]);
}
