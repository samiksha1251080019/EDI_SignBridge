export const ALPHABET_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const MOVING_SIGN_LETTERS = new Set(['H', 'J', 'Y']);

export function getSignMediaType(letter: string): 'video' | 'image' {
  return MOVING_SIGN_LETTERS.has(letter) ? 'video' : 'image';
}

export function getSignImageUrl(letter: string): string {
  return `/media/sign-images/${letter}.png`;
}

export function getSignVideoUrl(letter: string): string {
  return `/media/sign-videos/${letter}.mp4`;
}
