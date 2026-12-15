export async function readApiJson<T extends object>(response: Response): Promise<T> {
  const value: unknown = await response.json();
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The API returned an invalid response.');
  }
  return value as T;
}
