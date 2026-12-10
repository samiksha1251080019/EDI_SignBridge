type AlphabetGridProps = {
  letters: readonly string[];
  currentLetter: string;
  onSelectIndex: (index: number) => void;
};

export function AlphabetGrid({
  letters,
  currentLetter,
  onSelectIndex,
}: AlphabetGridProps) {
  return (
    <section className="sw-alphabet-section sw-page-in sw-delay-3">
      <div className="sw-alphabet-top">
        <h2 className="sw-alphabet-title">Pick a letter</h2>
        <span className="sw-alphabet-help">You can hop around anytime.</span>
      </div>
      <div className="sw-alphabet-grid" role="list" aria-label="Choose a letter">
        {letters.map((item, index) => (
          <button
            aria-label={`Learn the letter ${item}`}
            aria-pressed={item === currentLetter}
            className={`sw-letter-button ${item === currentLetter ? 'sw-letter-button-active' : ''}`}
            data-testid={`button-letter-${item}`}
            key={item}
            onClick={() => onSelectIndex(index)}
            role="listitem"
            type="button"
          >
            {item}
          </button>
        ))}
      </div>
    </section>
  );
}
