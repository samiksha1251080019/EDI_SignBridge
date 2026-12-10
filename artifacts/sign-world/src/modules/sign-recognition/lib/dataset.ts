import { assetUrl } from '@/lib/media';
import { buildDataset, type Dataset, type RawSample } from './classifier';
import type { Hand } from './features';

export const USER_SAMPLES_KEY = 'signworld.userSamples.v1';

export function loadUserSamples(): RawSample[] {
  try {
    const raw = window.localStorage.getItem(USER_SAMPLES_KEY);
    const parsed = raw ? (JSON.parse(raw) as RawSample[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserSample(letter: string, hands: Hand[]): number {
  const all = loadUserSamples();
  all.push({ letter: letter.toUpperCase(), source: 'recorded', hands });
  window.localStorage.setItem(USER_SAMPLES_KEY, JSON.stringify(all));
  return all.filter((s) => s.letter === letter.toUpperCase()).length;
}

export function clearUserSamples(): void {
  window.localStorage.removeItem(USER_SAMPLES_KEY);
}

let referencePromise: Promise<RawSample[]> | null = null;

function loadReference(): Promise<RawSample[]> {
  referencePromise ??= fetch(assetUrl('/data/isl-landmarks.json'))
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load sign dataset (${r.status})`);
      return r.json() as Promise<{ samples: RawSample[] }>;
    })
    .then((j) => j.samples)
    .catch((e) => {
      referencePromise = null; // allow retry
      throw e;
    });
  return referencePromise;
}

/** Bundled reference landmarks + any samples recorded on this device. */
export async function loadDataset(): Promise<Dataset> {
  const reference = await loadReference();
  return buildDataset([...reference, ...loadUserSamples()]);
}
