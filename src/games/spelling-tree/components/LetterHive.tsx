
interface LetterHiveProps {
  center: string;
  outerLetters: string[];
  onLetter: (letter: string) => void;
  disabled?: boolean;
}

export default function LetterHive({
  center,
  outerLetters,
  onLetter,
  disabled = false,
}: LetterHiveProps) {
  return (
    <div
      className="st-hive"
      role="group"
      aria-label="Available letters"
    >
      <button
        type="button"
        className="st-hex st-hex-center"
        onClick={() => onLetter(center)}
        disabled={disabled}
        aria-label={`${center.toUpperCase()}, required letter`}
      >
        {center.toUpperCase()}
      </button>

      {outerLetters.map((letter, index) => (
        <button
          key={letter}
          type="button"
          className={`st-hex st-hex-${index}`}
          onClick={() => onLetter(letter)}
          disabled={disabled}
          aria-label={letter.toUpperCase()}
        >
          {letter.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
