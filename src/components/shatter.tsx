import type { CSSProperties } from "react";

// Odłamki (w %) wokół punktu uderzenia 62% 46%. Razem pokrywają cały wiersz z zapasem na ogonki liter.
const pieces = [
  { cut: "-10% -30%, 21% -30%, 27% 130%, -10% 130%", x: -0.05, y: 0.012, r: -0.5 },
  { cut: "21% -30%, 54% -30%, 62% 46%, 50% 130%, 27% 130%", x: -0.022, y: -0.018, r: 0.35 },
  { cut: "54% -30%, 68% -30%, 62% 46%", x: 0.004, y: -0.06, r: 2 },
  { cut: "68% -30%, 92% -30%, 87% 130%, 75% 130%, 62% 46%", x: 0.034, y: 0.02, r: 0.9 },
  { cut: "92% -30%, 115% -30%, 115% 130%, 87% 130%", x: 0.06, y: -0.014, r: 1.2 },
  { cut: "75% 130%, 63% 130%, 62% 46%", x: 0.016, y: 0.055, r: -2.2 },
  { cut: "63% 130%, 50% 130%, 62% 46%", x: -0.02, y: 0.045, r: 1.6 },
];

/** Napis rozpada się na odłamki, z których składa się nowy. Postęp podaje --p z RepairHero. */
export function Shatter({ from, to, delay = 0 }: { from: string; to: string; delay?: number }) {
  return (
    <span className="grid w-max" style={{ "--d": delay } as CSSProperties}>
      {[from, to].map((text, i) => (
        <span key={text} className={i ? "shatter shatter-in" : "shatter shatter-out"}>
          <span>{text}</span>
          {pieces.map(({ cut, x, y, r }) => (
            <span
              key={cut}
              style={{ clipPath: `polygon(${cut})`, "--x": `${x}em`, "--y": `${y}em`, "--r": `${r}deg` } as CSSProperties}
            >
              {text}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
