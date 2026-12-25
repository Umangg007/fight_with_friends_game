import { POWERS } from '../../shared/game';

type Ability = typeof POWERS[number];

const icons: Record<Ability, string> = {
  mega: 'M14 1 4 14h7l-1 9 11-15h-8z',
  triple: 'm2 13 6-7-1 6-6 5zm6 4L19 3l-3 10-9 7zm7 1 8-9-2 8-7 5z',
  pierce: 'm4 20 10-13-4-1 12-4-4 13-2-5-9 12z',
  heal: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
};

export function PowerIcon({ kind }: { kind: Ability }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={icons[kind]} fill="currentColor" /></svg>;
}
