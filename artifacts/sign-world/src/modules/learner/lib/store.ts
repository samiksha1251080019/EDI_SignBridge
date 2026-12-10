import type {
  Assignment,
  AttemptEvent,
  Learner,
  LearnerState,
  StoryProgress,
} from '../types.ts';

export const STORAGE_KEY = 'signworld.learners.v1';
/** Keep storage small: only the newest events per child are kept. */
export const MAX_EVENTS = 1500;

const EMPTY: LearnerState = { version: 1, activeLearnerId: null, learners: [] };

let state: LearnerState = load();
const listeners = new Set<() => void>();

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

function load(): LearnerState {
  if (!hasStorage()) return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as LearnerState;
    if (parsed?.version !== 1 || !Array.isArray(parsed.learners)) return EMPTY;
    return parsed;
  } catch {
    return EMPTY;
  }
}

function commit(next: LearnerState): void {
  state = next;
  if (hasStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota / private mode: keep working in memory */
    }
  }
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

export const getState = (): LearnerState => state;

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function updateLearner(id: string, fn: (l: Learner) => Learner): void {
  commit({ ...state, learners: state.learners.map((l) => (l.id === id ? fn(l) : l)) });
}

export function addLearner(name: string): Learner {
  const learner: Learner = {
    id: newId('kid'),
    name: name.trim() || `Learner ${state.learners.length + 1}`,
    createdAt: new Date().toISOString(),
    events: [],
    assignments: [],
    stories: {},
  };
  commit({
    ...state,
    learners: [...state.learners, learner],
    activeLearnerId: state.activeLearnerId ?? learner.id,
  });
  return learner;
}

export function renameLearner(id: string, name: string): void {
  updateLearner(id, (l) => ({ ...l, name: name.trim() || l.name }));
}

export function removeLearner(id: string): void {
  const learners = state.learners.filter((l) => l.id !== id);
  commit({
    ...state,
    learners,
    activeLearnerId: state.activeLearnerId === id ? (learners[0]?.id ?? null) : state.activeLearnerId,
  });
}

export function setActiveLearner(id: string): void {
  if (state.learners.some((l) => l.id === id)) commit({ ...state, activeLearnerId: id });
}

/** Active learner, creating a default profile the first time something is recorded. */
export function ensureActiveLearner(): Learner {
  const existing = state.learners.find((l) => l.id === state.activeLearnerId);
  if (existing) return existing;
  if (state.learners[0]) {
    setActiveLearner(state.learners[0].id);
    return state.learners[0];
  }
  return addLearner('Learner 1');
}

export function recordAttempt(
  event: Omit<AttemptEvent, 'at'> & { at?: string },
  learnerId?: string,
): void {
  const id = learnerId ?? ensureActiveLearner().id;
  updateLearner(id, (l) => ({
    ...l,
    events: [...l.events, { ...event, at: event.at ?? new Date().toISOString() }].slice(-MAX_EVENTS),
  }));
}

export function saveStoryProgress(storyId: string, progress: StoryProgress, learnerId?: string): void {
  const id = learnerId ?? ensureActiveLearner().id;
  updateLearner(id, (l) => ({ ...l, stories: { ...l.stories, [storyId]: progress } }));
}

export function addAssignment(
  learnerId: string,
  input: { letters: string[]; note?: string; goal?: number },
): void {
  const assignment: Assignment = {
    id: newId('asg'),
    letters: [...new Set(input.letters)],
    note: input.note?.trim() ?? '',
    goal: input.goal ?? 3,
    createdAt: new Date().toISOString(),
  };
  updateLearner(learnerId, (l) => ({ ...l, assignments: [assignment, ...l.assignments] }));
}

export function removeAssignment(learnerId: string, assignmentId: string): void {
  updateLearner(learnerId, (l) => ({
    ...l,
    assignments: l.assignments.filter((a) => a.id !== assignmentId),
  }));
}

/** Test helper. */
export function __resetForTests(next: LearnerState = EMPTY): void {
  state = next;
}
