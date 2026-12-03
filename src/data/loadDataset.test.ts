import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadDataset } from './loadDataset';

afterEach(() => vi.unstubAllGlobals());

describe('loadDataset', () => {
  it('fetches /data/<name>.json relative to the base URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, text: async () => '{"a":1}' });
    vi.stubGlobal('fetch', fetchMock);
    await expect(loadDataset('manifest')).resolves.toEqual({ a: 1 });
    expect(fetchMock).toHaveBeenCalledWith(`${import.meta.env.BASE_URL}data/manifest.json`);
  });

  it('names the file when the host returns HTML instead of JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: async () => '<!doctype html>' }));
    await expect(loadDataset('manifest')).rejects.toThrow('manifest.json is not published');
  });

  it('throws a specific error on a non-200 response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    await expect(loadDataset('kpis')).rejects.toThrow('Could not load kpis.json (404)');
  });
});
