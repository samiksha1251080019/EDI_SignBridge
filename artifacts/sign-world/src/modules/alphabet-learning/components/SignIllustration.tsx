import { Hand, Sparkles } from 'lucide-react';

type SignIllustrationProps = {
  letter: string;
};

export function SignIllustration({ letter }: SignIllustrationProps) {
  return (
    <svg
      aria-label={`Illustrated hand placeholder for the ${letter} sign`}
      className="sw-sign-illustration"
      data-testid="img-sign-illustration"
      viewBox="0 0 260 245"
      role="img"
    >
      <circle cx="130" cy="122" r="103" fill="hsl(43 97% 61% / .22)" />
      <path d="M74 185c7-25 4-46 4-69 0-9 6-14 13-12 5 1 8 5 8 11V77c0-8 5-13 12-13s12 5 12 13v30V57c0-8 5-13 12-13s12 5 12 13v50V69c0-8 5-13 12-13s12 5 12 13v45l5-18c2-8 8-12 15-10 8 2 10 9 8 17l-12 48c-7 29-24 48-53 48H99c-13 0-22-5-25-14Z" fill="hsl(42 100% 96%)" stroke="hsl(236 33% 18%)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M111 111V91M135 108V77M159 111V91" fill="none" stroke="hsl(342 72% 59%)" strokeWidth="4" strokeLinecap="round" />
      <path d="M83 155c22 7 38 7 53 3" fill="none" stroke="hsl(236 33% 18% / .32)" strokeWidth="3" strokeLinecap="round" />
      <path d="m45 65 8 10m-16 0 12 2m143-18-8 10m16 0-12 2" fill="none" stroke="hsl(236 33% 18%)" strokeWidth="3" strokeLinecap="round" />
      <text x="130" y="222" fill="hsl(236 33% 18%)" fontFamily="DM Sans, sans-serif" fontSize="11" fontWeight="700" letterSpacing="2" textAnchor="middle">SIGN PLACEHOLDER</text>
      <foreignObject x="20" y="18" width="30" height="30">
        <Sparkles aria-hidden="true" size={22} color="hsl(236 33% 18%)" />
      </foreignObject>
      <foreignObject x="205" y="188" width="32" height="32">
        <Hand aria-hidden="true" size={22} color="hsl(342 72% 59%)" />
      </foreignObject>
    </svg>
  );
}
