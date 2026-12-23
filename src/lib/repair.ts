/** Około 1 px przypiętej sekcji: już tak mały ruch w dół uruchamia animację. */
export const START = 0.0005;
/** Za tym miejscem telefon zawsze jest naprawiony, więc powrót z dołu strony nie cofa animacji od razu. */
export const END = 0.96;

export type Course = { end: boolean; last: number };

/**
 * Dokąd zmierza animacja: do końca (naprawiony) czy do początku (rozbity).
 * Między progami liczy się kierunek ostatniego ruchu, a nie miejsce, w którym ktoś przestał przewijać.
 */
export function steer({ end, last }: Course, s: number): Course {
  // Z samej góry rusza każdy ruch, a w trakcie drobne drgnięcie palca nie zawraca animacji.
  if (last === 0 || Math.abs(s - last) > 0.004) {
    end = s > last;
    last = s;
  }
  if (s < START) return { end: false, last: 0 };
  if (s > END) end = true;
  return { end, last };
}
