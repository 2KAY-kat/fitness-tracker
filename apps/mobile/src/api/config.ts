const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

if (!configuredBaseUrl) {
  throw new Error(
    "EXPO_PUBLIC_API_URL is missing. Set it in apps/mobile/.env before using the API.",
  );
}

export const API_BASE_URL = configuredBaseUrl.replace(/\/+$/, "");

export async function checkApiHealth(): Promise<{
  status: string;
  database: string;
  time: string;
}> {
  const response = await fetch(`${API_BASE_URL}/health`);

  if (!response.ok) {
    throw new Error(`WeightLess API health check failed: HTTP ${response.status}`);
  }

  return response.json();
}
