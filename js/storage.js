// Persistent progress & SM-2 Spaced Repetition storage

const STORAGE_KEY = "zdravei_bulgarian_v1";

const DEFAULT_STATE = {
  xp: 0,
  streak: 1,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  completedLessons: [],
  cards: {}, // phraseId -> { interval, ease, reps, dueDate }
  settings: {
    voice: "kalina",
    showTranslit: true,
    slowAudio: false,
    darkMode: false
  }
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    const state = {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) }
    };
    updateStreak(state);
    return state;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function updateStreak(state) {
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastActiveDate === today) return;
  const last = new Date(state.lastActiveDate);
  const now = new Date(today);
  const diffDays = Math.round((now - last) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) {
    state.streak += 1;
  } else if (diffDays > 1) {
    state.streak = 1;
  }
  state.lastActiveDate = today;
  saveState(state);
}

export function addXP(state, amount) {
  state.xp += amount;
  saveState(state);
}

export function markLessonComplete(state, lessonId) {
  if (!state.completedLessons.includes(lessonId)) {
    state.completedLessons.push(lessonId);
    state.xp += 30;
    saveState(state);
    return true;
  }
  return false;
}

// SM-2 inspired spaced repetition review
// quality: 1 = Again, 2 = Hard, 3 = Good, 4 = Easy
export function reviewCard(state, phraseId, quality) {
  const now = Date.now();
  const card = state.cards[phraseId] || {
    interval: 0,
    ease: 2.5,
    reps: 0,
    dueDate: now
  };

  if (quality === 1) {
    card.reps = 0;
    card.interval = 0; // Review again in 1 minute
    card.dueDate = now + 60 * 1000;
  } else {
    card.reps += 1;
    if (card.reps === 1) {
      card.interval = quality === 4 ? 4 : quality === 3 ? 1 : 0.5;
    } else if (card.reps === 2) {
      card.interval = quality === 4 ? 7 : quality === 3 ? 3 : 1;
    } else {
      const mult = quality === 4 ? card.ease * 1.3 : quality === 3 ? card.ease : 1.2;
      card.interval = Math.max(1, Math.round(card.interval * mult));
    }
    card.ease = Math.max(1.3, card.ease + (0.1 - (4 - quality) * (0.08 + (4 - quality) * 0.02)));
    card.dueDate = now + card.interval * 24 * 60 * 60 * 1000;
  }

  state.cards[phraseId] = card;
  state.xp += quality >= 3 ? 5 : 2;
  saveState(state);
  return card;
}

export function getDueCards(state, allPhrases) {
  const now = Date.now();
  return allPhrases.filter((p) => {
    const card = state.cards[p.id];
    if (!card) return true; // New card
    return card.dueDate <= now;
  });
}

export function getMasteredCount(state) {
  return Object.values(state.cards).filter((c) => c.reps >= 2).length;
}
