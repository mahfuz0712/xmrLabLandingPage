let accessToken: string | null = null;

export async function setAccessToken(token: string): Promise<void> {
  if (typeof token !== "string") return;
  accessToken = token.trim();
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function clearAccessToken(): void {
  accessToken = "";
}

export function hasAccessToken(): boolean {
  return accessToken !== null && accessToken.length > 0;
}