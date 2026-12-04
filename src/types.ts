export type Category = 'skola' | 'hudba' | 'sport' | 'praca' | 'domacnost';

export const CATEGORIES: { id: Category; label: string; emoji: string }[] = [
  { id: 'skola', label: 'škola', emoji: '📚' },
  { id: 'hudba', label: 'hudba', emoji: '🎸' },
  { id: 'sport', label: 'šport', emoji: '💪' },
  { id: 'praca', label: 'práca', emoji: '💼' },
  { id: 'domacnost', label: 'domácnosť', emoji: '🏠' },
];

export type Task = {
  id: string;
  /** Spúšťač: „keď ___“ (implementation intention). Môže byť prázdny. */
  when: string;
  /** Čo spravím — ideálne malý prvý krok. */
  what: string;
  category: Category;
  /** Termín (ms). */
  due: number;
  createdAt: number;
  startedAt?: number;
  doneAt?: number;
};

export type Pet = {
  id: string;
  name: string;
  seed: number;
  bornAt: number;
  /** Zdravie 0–100 platné k času healthAt. Medzi udalosťami sa dopočítava z času. */
  health: number;
  healthAt: number;
  diedAt?: number;
  /** Počet hotových úloh podľa kategórie — podklad pre rast vo fáze 2. */
  traits: Record<Category, number>;
};

export type Grave = {
  name: string;
  seed: number;
  bornAt: number;
  diedAt: number;
  cause: string;
};

export type LogEvent = {
  type: 'created' | 'started' | 'done' | 'deleted' | 'hatched' | 'died';
  at: number;
  taskId?: string;
  /** Pri „done“: či to bolo načas. */
  onTime?: boolean;
  category?: Category;
};

export type AppData = {
  version: 1;
  pet: Pet | null;
  tasks: Task[];
  log: LogEvent[];
  graveyard: Grave[];
};

export const EMPTY_DATA: AppData = {
  version: 1,
  pet: null,
  tasks: [],
  log: [],
  graveyard: [],
};
