import { SignMediaCard } from '@/modules/alphabet-learning/components/SignMediaCard';
import { getSignImageUrl, getSignMediaType } from '@/modules/alphabet-learning/data/alphabet';

/** Sign picture, or video for the moving signs H, J, Y. */
export function SignView({ letter, hideAlt = false }: { letter: string; hideAlt?: boolean }) {
  if (getSignMediaType(letter) === 'video') return <SignMediaCard letter={letter} />;
  return (
    <img
      alt={hideAlt ? 'A sign' : `Sign for the letter ${letter}`}
      className="sw-story-sign-img"
      src={getSignImageUrl(letter)}
    />
  );
}
