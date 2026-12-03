/** The single place that knows where data files live. Components never fetch. */
export async function loadDataset<T = unknown>(name: string): Promise<T> {
  const url = `${import.meta.env.BASE_URL}data/${name}.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${name}.json (${res.status})`);
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    // Static hosts answer a missing file with index.html; say so instead of a parse error.
    throw new Error(`${name}.json is not published (the server returned a page, not JSON)`);
  }
}
