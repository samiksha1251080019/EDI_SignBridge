type LetterDisplayCardProps = {
  letter: string;
};

export function LetterDisplayCard({ letter }: LetterDisplayCardProps) {
  return (
    <div
      className="sw-media-card sw-letter-media sw-page-in sw-delay-1"
      data-testid="card-letter-image"
    >
      <div className="sw-letter-frame">
        <span className="sw-current-letter" data-testid="text-current-letter">
          {letter}
        </span>
      </div>
    </div>
  );
}
