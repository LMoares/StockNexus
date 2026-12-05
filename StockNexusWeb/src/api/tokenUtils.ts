import { jwtDecode, type JwtPayload } from "jwt-decode";

export type Role = "Admin" | "Employee" | "Manager";

export interface Session {
  token: string;
  expiresAt: number;
  id: string;
  email: string;
  name: string;
  initials: string;
  role: Role;
}

interface StockNexusClaims extends JwtPayload {
  email?: string;
  given_name?: string;
  family_name?: string;
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"?: string;
}

export function readSession(token: string | null): Session | null {
  if (!token) return null;

  try {
    const claims = jwtDecode<StockNexusClaims>(token);
    const role = claims["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
    const expiresAt = (claims.exp ?? 0) * 1000;
    if (expiresAt <= Date.now() || !claims.sub || !claims.email) return null;
    if (role !== "Admin" && role !== "Manager" && role !== "Employee") return null;

    const names = [claims.given_name, claims.family_name].filter((name): name is string =>
      typeof name === "string" && name.length > 0);
    return {
      token,
      role,
      expiresAt,
      id: claims.sub,
      email: claims.email,
      name: names.join(" ") || claims.email,
      initials: names.map((name) => name[0]).join("").toUpperCase() || claims.email[0].toUpperCase(),
    };
  } catch {
    return null;
  }
}
