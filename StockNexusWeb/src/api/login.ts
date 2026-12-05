import { apiRequest } from "./apiRequest";

export async function login(email: string, password: string): Promise<string> {
  const { token } = await apiRequest<{ token: string }>("/login", undefined, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return token;
}
