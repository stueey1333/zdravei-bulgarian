import { CYRILLIC_GROUPS, LESSONS, getAllPhrases } from "../data/curriculum.js";
import {
  loadState,
  saveState,
  addXP,
  markLessonComplete,
  reviewCard,
  getDueCards,
  getMasteredCount
} from "./storage.js";
import {
  initVoices,
  speakBulgarian,
  isSpeechRecognitionSupported,
  listenBulgarian,
  scorePronunciation
} from "./speech.js";

const state = loadState();
const allPhrases = getAllPhrases();

let currentView = "dashboard";
let activeLessonId = null;
let activePhraseIndex = 0;
let studioMode = "speak"; // 'speak' | 'listen'
let studioIndex = 0;
let flashcardFlipped = false;
let quizState = null;
let translateDirection = "en-bg";
let translateRegister = "natural";
let lastTranslation = null;

// DOM refs
const viewContainer = document.getElementById("view-container");
const viewTitle = document.getElementById("view-title");
const viewSubtitle = document.getElementById("view-subtitle");
const statStreak = document.getElementById("stat-streak");
const statXp = document.getElementById("stat-xp");
const statMastered = document.getElementById("stat-mastered");
const navDueBadge = document.getElementById("nav-due-badge");
const voiceStatusEl = document.getElementById("voice-status");
const toastEl = document.getElementById("toast");

const selectVoice = document.getElementById("select-voice");
const toggleTranslit = document.getElementById("toggle-translit");
const toggleSlow = document.getElementById("toggle-slow");
const toggleTheme = document.getElementById("toggle-theme");

// Initialize settings
selectVoice.value = state.settings.voice || "kalina";
toggleTranslit.checked = state.settings.showTranslit;
toggleSlow.checked = state.settings.slowAudio;
toggleTheme.checked = state.settings.darkMode;
document.documentElement.dataset.theme = state.settings.darkMode ? "dark" : "light";

selectVoice.addEventListener("change", () => {
  state.settings.voice = selectVoice.value;
  saveState(state);
  speakBulgarian("Здравей!", { slow: false, voice: state.settings.voice });
});

toggleTranslit.addEventListener("change", () => {
  state.settings.showTranslit = toggleTranslit.checked;
  saveState(state);
  render();
});

toggleSlow.addEventListener("change", () => {
  state.settings.slowAudio = toggleSlow.checked;
  saveState(state);
});

toggleTheme.addEventListener("change", () => {
  state.settings.darkMode = toggleTheme.checked;
  document.documentElement.dataset.theme = state.settings.darkMode ? "dark" : "light";
  saveState(state);
});

// Navigation
document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    navigate(btn.dataset.view);
  });
});

function navigate(view) {
  currentView = view;
  if (view !== "lessons") activeLessonId = null;
  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === view);
  });
  render();
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

function updateStats() {
  statStreak.textContent = state.streak;
  statXp.textContent = state.xp;
  statMastered.textContent = getMasteredCount(state);
  const due = getDueCards(state, allPhrases).length;
  navDueBadge.textContent = due;
  navDueBadge.hidden = due === 0;
}

function say(text, slow = state.settings.slowAudio) {
  speakBulgarian(text, { slow, voice: state.settings.voice || "kalina" });
}

// Voice detection
initVoices(({ supported, hasBulgarian, neural, voiceName }) => {
  if (neural) {
    voiceStatusEl.textContent = `✨ Neural Bulgarian ready (${voiceName})`;
    voiceStatusEl.className = "voice-status ok";
  } else if (!supported) {
    voiceStatusEl.textContent = "Speech synthesis unavailable in this browser.";
    voiceStatusEl.className = "voice-status warn";
  } else if (hasBulgarian) {
    voiceStatusEl.textContent = `Bulgarian voice ready (${voiceName})`;
    voiceStatusEl.className = "voice-status ok";
  } else {
    voiceStatusEl.textContent = "Using default voice. Tip: Run server.py for Neural Bulgarian voices.";
    voiceStatusEl.className = "voice-status warn";
  }
});

// Main Render Router
function render() {
  updateStats();
  switch (currentView) {
    case "dashboard":
      renderDashboard();
      break;
    case "cyrillic":
      renderCyrillic();
      break;
    case "lessons":
      activeLessonId ? renderLessonDetail() : renderLessonsList();
      break;
    case "studio":
      renderStudio();
      break;
    case "flashcards":
      renderFlashcards();
      break;
    case "quiz":
      renderQuiz();
      break;
    case "translate":
      renderTranslate();
      break;
  }
}

// 1. DASHBOARD
function renderDashboard() {
  viewTitle.textContent = "Здравей! Welcome back";
  viewSubtitle.textContent = "Start with Cyrillic, then practice speaking everyday Bulgarian.";

  const completedCount = state.completedLessons.length;
  const totalLessons = LESSONS.length;
  const pct = Math.round((completedCount / totalLessons) * 100);
  const dueCount = getDueCards(state, allPhrases).length;
  const nextLesson = LESSONS.find((l) => !state.completedLessons.includes(l.id)) || LESSONS[0];

  viewContainer.innerHTML = `
    <div class="card hero-card">
      <div>
        <h3>${completedCount === 0 ? "Ready for your first Bulgarian word?" : `Continue: ${nextLesson.title}`}</h3>
        <p>${
          completedCount === 0
            ? "Bulgarian uses the Cyrillic alphabet, and it's 100% phonetic — once you learn the 30 letters, you can read anything!"
            : nextLesson.description
        }</p>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        ${
          completedCount === 0
            ? `<button class="btn btn-white" id="dash-cyrillic">Start Cyrillic Alphabet</button>`
            : ""
        }
        <button class="btn btn-white" id="dash-next-lesson">
          ${completedCount === 0 ? "Jump to Lesson 1" : `Open ${nextLesson.level}`} →
        </button>
      </div>
    </div>

    <div class="grid-3">
      <div class="card">
        <h4>📚 Course Progress</h4>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <p style="color:var(--text-muted); font-size:0.9rem;">${completedCount} of ${totalLessons} beginner lessons completed (${pct}%)</p>
      </div>

      <div class="card">
        <h4>🗂️ Spaced Repetition</h4>
        <p style="font-size:1.5rem; font-weight:800; color:var(--primary); margin:6px 0;">${dueCount} due</p>
        <p style="color:var(--text-muted); font-size:0.88rem; margin-bottom:12px;">Review flashcards to lock phrases into long-term memory.</p>
        <button class="btn btn-outline btn-sm" id="dash-cards">Review Cards</button>
      </div>

      <div class="card">
        <h4>🎙️ Speak &amp; Listen</h4>
        <p style="color:var(--text-muted); font-size:0.88rem; margin:8px 0 14px;">Hear Bulgarian at normal or slow speed, then practice speaking aloud with mic feedback.</p>
        <button class="btn btn-outline btn-sm" id="dash-studio">Open Studio</button>
      </div>
    </div>
  `;

  document.getElementById("dash-cyrillic")?.addEventListener("click", () => navigate("cyrillic"));
  document.getElementById("dash-next-lesson")?.addEventListener("click", () => {
    activeLessonId = nextLesson.id;
    activePhraseIndex = 0;
    navigate("lessons");
  });
  document.getElementById("dash-cards")?.addEventListener("click", () => navigate("flashcards"));
  document.getElementById("dash-studio")?.addEventListener("click", () => navigate("studio"));
}

// 2. CYRILLIC ALPHABET
function renderCyrillic() {
  viewTitle.textContent = "Cyrillic Alphabet (Азбука)";
  viewSubtitle.textContent = "Tap any letter to hear an example Bulgarian word. Grouped from easiest to newest.";

  viewContainer.innerHTML = CYRILLIC_GROUPS.map(
    (group) => `
    <section class="cyrillic-group">
      <h3>${group.title}</h3>
      <p class="group-desc">${group.description}</p>
      <div class="letter-grid">
        ${group.letters
          .map(
            (l) => `
          <button class="letter-tile" data-word="${l.exampleBg}" title="Click to hear ${l.exampleBg}">
            <div class="letter-char">${l.upper} ${l.lower}</div>
            <div class="letter-sound">${l.sound}</div>
            <div class="letter-example">🔊 ${l.exampleBg} (${l.exampleEn})</div>
          </button>
        `
          )
          .join("")}
      </div>
    </section>
  `
  ).join("");

  viewContainer.querySelectorAll(".letter-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      say(tile.dataset.word);
    });
  });
}

// 3. BEGINNER LESSONS
function renderLessonsList() {
  viewTitle.textContent = "Beginner Lessons";
  viewSubtitle.textContent = "Step-by-step phrases with native pronunciation, syllable stress, and cultural notes.";

  viewContainer.innerHTML = `
    <div class="grid-2">
      ${LESSONS.map((lesson) => {
        const done = state.completedLessons.includes(lesson.id);
        return `
          <div class="card lesson-card-item" data-lesson="${lesson.id}">
            <div class="lesson-meta">
              <span class="tag ${done ? "done" : ""}">${done ? "✓ Completed" : lesson.level}</span>
              <span>${lesson.phrases.length} phrases</span>
            </div>
            <h3>${lesson.title}</h3>
            <p style="color:var(--text-muted); font-size:0.92rem;">${lesson.description}</p>
          </div>
        `;
      }).join("")}
    </div>
  `;

  viewContainer.querySelectorAll(".lesson-card-item").forEach((card) => {
    card.addEventListener("click", () => {
      activeLessonId = card.dataset.lesson;
      activePhraseIndex = 0;
      render();
    });
  });
}

function renderLessonDetail() {
  const lesson = LESSONS.find((l) => l.id === activeLessonId);
  if (!lesson) return renderLessonsList();

  const phrase = lesson.phrases[activePhraseIndex];
  const pct = Math.round(((activePhraseIndex + 1) / lesson.phrases.length) * 100);

  viewTitle.textContent = `${lesson.level}: ${lesson.title}`;
  viewSubtitle.textContent = `Phrase ${activePhraseIndex + 1} of ${lesson.phrases.length}`;

  viewContainer.innerHTML = `
    <div style="margin-bottom:14px;">
      <button class="btn btn-outline btn-sm" id="back-lessons">← All Lessons</button>
    </div>

    <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>

    <div class="card phrase-stage">
      <div class="phrase-bg">${phrase.bg}</div>
      ${state.settings.showTranslit ? `<div class="phrase-translit">${phrase.tr}</div>` : ""}
      ${state.settings.showTranslit ? `<div class="phrase-syllables">Say: ${phrase.syllables}</div>` : ""}
      <div class="phrase-en">${phrase.en}</div>

      <div class="audio-controls">
        <button class="btn btn-primary" id="btn-speak-normal">🔊 Listen</button>
        <button class="btn btn-outline" id="btn-speak-slow">🐢 Slow</button>
        <button class="btn btn-outline mic-btn" id="btn-mic-check">🎙️ Say it aloud</button>
      </div>

      <div id="lesson-speech-feedback"></div>

      <div class="phrase-note">
        <strong>💡 Tip:</strong> ${phrase.note}
      </div>

      <div style="display:flex; justify-content:space-between; margin-top:20px;">
        <button class="btn btn-outline" id="btn-prev" ${activePhraseIndex === 0 ? "disabled" : ""}>← Previous</button>
        ${
          activePhraseIndex < lesson.phrases.length - 1
            ? `<button class="btn btn-primary" id="btn-next">Next Phrase →</button>`
            : `<button class="btn btn-primary" id="btn-finish">Complete Lesson ✓</button>`
        }
      </div>
    </div>
  `;

  document.getElementById("back-lessons").addEventListener("click", () => {
    activeLessonId = null;
    render();
  });
  document.getElementById("btn-speak-normal").addEventListener("click", () => {
    say(phrase.bg, false);
  });
  document.getElementById("btn-speak-slow").addEventListener("click", () => {
    say(phrase.bg, true);
  });

  attachMicButton(
    document.getElementById("btn-mic-check"),
    document.getElementById("lesson-speech-feedback"),
    phrase.bg
  );

  document.getElementById("btn-prev")?.addEventListener("click", () => {
    if (activePhraseIndex > 0) {
      activePhraseIndex -= 1;
      render();
    }
  });
  document.getElementById("btn-next")?.addEventListener("click", () => {
    activePhraseIndex += 1;
    render();
  });
  document.getElementById("btn-finish")?.addEventListener("click", () => {
    const newlyCompleted = markLessonComplete(state, lesson.id);
    showToast(newlyCompleted ? `Lesson complete! +30 XP 🎉` : `Lesson reviewed! Great job!`);
    activeLessonId = null;
    render();
  });
}

function attachMicButton(btn, feedbackEl, expectedBg) {
  btn.addEventListener("click", () => {
    if (!isSpeechRecognitionSupported()) {
      feedbackEl.innerHTML = `<div class="speech-result retry">Speech recognition requires Chrome or Edge. You can still listen &amp; repeat aloud!</div>`;
      return;
    }
    btn.classList.add("listening");
    btn.textContent = "🎙️ Listening…";
    feedbackEl.innerHTML = "";

    listenBulgarian({
      onResult: (alts) => {
        const { score, heard } = scorePronunciation(expectedBg, alts);
        if (score >= 65) {
          addXP(state, 5);
          updateStats();
          feedbackEl.innerHTML = `<div class="speech-result good"><strong>Great pronunciation! (${score}% match)</strong><br/>Heard: "${heard}" (+5 XP)</div>`;
        } else {
          feedbackEl.innerHTML = `<div class="speech-result retry"><strong>Close! (${score}% match)</strong><br/>Heard: "${heard}" — try listening slowly and repeating!</div>`;
        }
      },
      onError: (msg) => {
        feedbackEl.innerHTML = `<div class="speech-result retry">${msg}</div>`;
      },
      onEnd: () => {
        btn.classList.remove("listening");
        btn.textContent = "🎙️ Say it aloud";
      }
    });
  });
}

// 4. SPEAK & LISTEN STUDIO
function renderStudio() {
  viewTitle.textContent = "Speak & Listen Studio";
  viewSubtitle.textContent = "Train your ear to understand spoken Bulgarian and practice speaking aloud.";

  const phrase = allPhrases[studioIndex % allPhrases.length];

  if (studioMode === "speak") {
    viewContainer.innerHTML = `
      <div class="tabs">
        <button class="tab-btn active" id="tab-speak">🎙️ Listen &amp; Repeat</button>
        <button class="tab-btn" id="tab-listen">🎧 Listening Comprehension</button>
      </div>

      <div class="card phrase-stage">
        <span class="tag" style="margin-bottom:12px;">${phrase.lessonTitle}</span>
        <div class="phrase-bg">${phrase.bg}</div>
        ${state.settings.showTranslit ? `<div class="phrase-translit">${phrase.tr} · <em>${phrase.syllables}</em></div>` : ""}
        <div class="phrase-en">${phrase.en}</div>

        <div class="audio-controls">
          <button class="btn btn-primary" id="st-play">🔊 Hear Native</button>
          <button class="btn btn-outline" id="st-slow">🐢 Slow</button>
          <button class="btn btn-outline mic-btn" id="st-mic">🎙️ Say it aloud</button>
        </div>

        <div id="st-feedback"></div>

        <div style="margin-top:22px;">
          <button class="btn btn-outline" id="st-next">Next Phrase →</button>
        </div>
      </div>
    `;

    document.getElementById("st-play").addEventListener("click", () => say(phrase.bg, false));
    document.getElementById("st-slow").addEventListener("click", () => say(phrase.bg, true));
    attachMicButton(document.getElementById("st-mic"), document.getElementById("st-feedback"), phrase.bg);
    document.getElementById("st-next").addEventListener("click", () => {
      studioIndex = (studioIndex + 1) % allPhrases.length;
      render();
    });
  } else {
    // Listening comprehension (audio first, pick meaning)
    const options = buildOptions(phrase, 4);
    viewContainer.innerHTML = `
      <div class="tabs">
        <button class="tab-btn" id="tab-speak">🎙️ Listen &amp; Repeat</button>
        <button class="tab-btn active" id="tab-listen">🎧 Listening Comprehension</button>
      </div>

      <div class="card phrase-stage">
        <p style="color:var(--text-muted); margin-bottom:14px;">Listen to the Bulgarian phrase and choose its English meaning:</p>
        <div class="audio-controls">
          <button class="btn btn-primary" id="ls-play">🔊 Play Audio</button>
          <button class="btn btn-outline" id="ls-slow">🐢 Play Slowly</button>
        </div>

        <div class="quiz-options">
          ${options
            .map(
              (opt) => `
            <button class="quiz-opt" data-id="${opt.id}">${opt.en}</button>
          `
            )
            .join("")}
        </div>
        <div id="ls-feedback" style="margin-top:16px;"></div>
      </div>
    `;

    document.getElementById("ls-play").addEventListener("click", () => say(phrase.bg, false));
    document.getElementById("ls-slow").addEventListener("click", () => say(phrase.bg, true));
    say(phrase.bg);

    viewContainer.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const correct = btn.dataset.id === phrase.id;
        viewContainer.querySelectorAll(".quiz-opt").forEach((b) => {
          b.disabled = true;
          if (b.dataset.id === phrase.id) b.classList.add("correct");
          else if (b === btn && !correct) b.classList.add("wrong");
        });
        if (correct) {
          addXP(state, 10);
          updateStats();
        }
        document.getElementById("ls-feedback").innerHTML = `
          <div class="speech-result ${correct ? "good" : "retry"}">
            <strong>${correct ? "Correct! +10 XP" : "Not quite!"}</strong> — ${phrase.bg} (${phrase.tr}) = "${phrase.en}"
          </div>
          <button class="btn btn-primary" id="ls-next" style="margin-top:12px;">Next Audio →</button>
        `;
        document.getElementById("ls-next").addEventListener("click", () => {
          studioIndex = (studioIndex + 1) % allPhrases.length;
          render();
        });
      });
    });
  }

  document.getElementById("tab-speak").addEventListener("click", () => {
    studioMode = "speak";
    render();
  });
  document.getElementById("tab-listen").addEventListener("click", () => {
    studioMode = "listen";
    render();
  });
}

// 5. FLASHCARDS (SRS)
function renderFlashcards() {
  viewTitle.textContent = "Spaced-Repetition Flashcards";
  viewSubtitle.textContent = "Tap the card to reveal the answer, then rate how well you remembered it.";

  const due = getDueCards(state, allPhrases);
  if (!due.length) {
    viewContainer.innerHTML = `
      <div class="card phrase-stage">
        <div style="font-size:3rem; margin-bottom:10px;">🎉</div>
        <h3>All caught up!</h3>
        <p style="color:var(--text-muted); margin:10px 0 20px;">You have reviewed every due Bulgarian flashcard. Come back later or take a quick quiz!</p>
        <button class="btn btn-primary" id="fc-quiz">Take a Quiz →</button>
      </div>
    `;
    document.getElementById("fc-quiz").addEventListener("click", () => navigate("quiz"));
    return;
  }

  const card = due[0];
  viewContainer.innerHTML = `
    <div class="flashcard-wrap">
      <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:10px; text-align:center;">
        ${due.length} card${due.length === 1 ? "" : "s"} due for review · ${card.lessonTitle}
      </p>

      <div class="card flashcard" id="fc-card">
        <div class="phrase-bg">${card.bg}</div>
        ${
          flashcardFlipped
            ? `
          <div class="phrase-translit">${card.tr} (${card.syllables})</div>
          <div class="phrase-en" style="margin-top:8px;">${card.en}</div>
        `
            : `<div class="flashcard-hint">Tap card to reveal translation</div>`
        }
        <button class="btn btn-outline btn-sm" id="fc-audio" style="margin-top:14px;">🔊 Listen</button>
      </div>

      ${
        flashcardFlipped
          ? `
        <div class="srs-actions">
          <button class="srs-btn" data-q="1">Again<small>1 min</small></button>
          <button class="srs-btn" data-q="2">Hard<small>12 hrs</small></button>
          <button class="srs-btn" data-q="3">Good<small>1–3 days</small></button>
          <button class="srs-btn" data-q="4">Easy<small>4+ days</small></button>
        </div>
      `
          : `
        <div style="text-align:center; margin-top:16px;">
          <button class="btn btn-primary" id="fc-reveal">Show Answer</button>
        </div>
      `
      }
    </div>
  `;

  document.getElementById("fc-audio").addEventListener("click", (e) => {
    e.stopPropagation();
    say(card.bg);
  });

  const flip = () => {
    if (!flashcardFlipped) {
      flashcardFlipped = true;
      render();
    }
  };
  document.getElementById("fc-card").addEventListener("click", flip);
  document.getElementById("fc-reveal")?.addEventListener("click", flip);

  viewContainer.querySelectorAll(".srs-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      reviewCard(state, card.id, Number(btn.dataset.q));
      flashcardFlipped = false;
      render();
    });
  });
}

// 6. QUIZ MODE
function startNewQuiz() {
  const pool = shuffle([...allPhrases]).slice(0, 6);
  quizState = {
    questions: pool,
    index: 0,
    score: 0
  };
}

function renderQuiz() {
  viewTitle.textContent = "Bulgarian Quiz";
  viewSubtitle.textContent = "Test your reading and recall across 6 quick questions.";

  if (!quizState) startNewQuiz();

  if (quizState.index >= quizState.questions.length) {
    const { score, questions } = quizState;
    viewContainer.innerHTML = `
      <div class="card phrase-stage">
        <div style="font-size:3rem; margin-bottom:8px;">${score >= 5 ? "🏆" : "👏"}</div>
        <h3>Quiz Complete!</h3>
        <p style="font-size:1.3rem; font-weight:800; color:var(--primary); margin:10px 0;">
          ${score} / ${questions.length} correct
        </p>
        <p style="color:var(--text-muted); margin-bottom:20px;">You earned +${score * 10} XP!</p>
        <button class="btn btn-primary" id="qz-restart">Play Another Quiz</button>
      </div>
    `;
    document.getElementById("qz-restart").addEventListener("click", () => {
      startNewQuiz();
      render();
    });
    return;
  }

  const q = quizState.questions[quizState.index];
  const options = buildOptions(q, 4);
  const pct = Math.round(((quizState.index + 1) / quizState.questions.length) * 100);

  viewContainer.innerHTML = `
    <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    <div class="card phrase-stage">
      <p style="color:var(--text-muted); font-size:0.88rem; margin-bottom:8px;">
        Question ${quizState.index + 1} of ${quizState.questions.length}
      </p>
      <div class="phrase-bg">${q.bg}</div>
      ${state.settings.showTranslit ? `<div class="phrase-translit">${q.tr}</div>` : ""}
      <button class="btn btn-outline btn-sm" id="qz-audio" style="margin-top:8px;">🔊 Listen</button>

      <div class="quiz-options">
        ${options.map((o) => `<button class="quiz-opt" data-id="${o.id}">${o.en}</button>`).join("")}
      </div>
      <div id="qz-next-wrap" style="margin-top:18px;"></div>
    </div>
  `;

  document.getElementById("qz-audio").addEventListener("click", () => {
    say(q.bg);
  });

  viewContainer.querySelectorAll(".quiz-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      const correct = btn.dataset.id === q.id;
      if (correct) {
        quizState.score += 1;
        addXP(state, 10);
        updateStats();
      }
      viewContainer.querySelectorAll(".quiz-opt").forEach((b) => {
        b.disabled = true;
        if (b.dataset.id === q.id) b.classList.add("correct");
        else if (b === btn && !correct) b.classList.add("wrong");
      });
      document.getElementById("qz-next-wrap").innerHTML = `
        <button class="btn btn-primary" id="qz-next">
          ${quizState.index + 1 < quizState.questions.length ? "Next Question →" : "See Results"}
        </button>
      `;
      document.getElementById("qz-next").addEventListener("click", () => {
        quizState.index += 1;
        render();
      });
    });
  });
}

// 7. TRANSLATE & GRAMMAR EXPLAINER
function renderTranslate() {
  viewTitle.textContent = "Translate & Grammar";
  viewSubtitle.textContent = "Type any sentence to translate it and see how Bulgarian grammar differs from English.";

  const isEnBg = translateDirection === "en-bg";
  const examples = isEnBg
    ? [
        "I want to drink the coffee",
        "I don't understand the question",
        "Do you speak Bulgarian?",
        "Where is the train station?",
        "I will go to Sofia tomorrow"
      ]
    : ["Искам да пия кафе", "Не разбирам въпроса", "Говорите ли български?"];

  viewContainer.innerHTML = `
    <div class="tabs">
      <button class="tab-btn ${isEnBg ? "active" : ""}" id="tr-en-bg">English → Bulgarian</button>
      <button class="tab-btn ${!isEnBg ? "active" : ""}" id="tr-bg-en">Bulgarian → English</button>
    </div>

    <div class="card" style="margin-bottom:20px;">
      <textarea
        id="tr-input"
        class="translate-box"
        placeholder="${isEnBg ? "Type an English sentence or phrase… (e.g. I want to drink the coffee)" : "Напишете изречение на български…"}"
      >${lastTranslation?.source || ""}</textarea>

      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-primary" id="tr-submit">Translate &amp; Explain</button>
          <button class="btn btn-outline mic-btn" id="tr-listen-bg" title="Listen to someone speaking Bulgarian and translate it">🎙️ Listen to Bulgarian</button>
        </div>
        ${
          isEnBg
            ? `
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span style="font-size:0.82rem; color:var(--text-muted); font-weight:600;">Tone:</span>
            ${[
              ["natural", "💬 Natural"],
              ["playful", "😄 Playful"],
              ["polite", "🤝 Polite"],
              ["serious", "⚡ Serious"]
            ]
              .map(
                ([val, label]) => `
              <button class="chip ${translateRegister === val ? "active" : ""}" data-reg="${val}" style="${
                translateRegister === val
                  ? "background:var(--primary); color:#fff; border-color:var(--primary);"
                  : ""
              }">${label}</button>
            `
              )
              .join("")}
          </div>
        `
            : `<span style="font-size:0.82rem; color:var(--text-muted);">Press Cmd/Ctrl + Enter to translate</span>`
        }
      </div>

      <div class="example-chips">
        ${examples.map((ex) => `<button class="chip" data-ex="${ex}">${ex}</button>`).join("")}
      </div>
    </div>

    <div id="tr-output">
      ${lastTranslation ? renderTranslationResult(lastTranslation) : ""}
    </div>
  `;

  document.getElementById("tr-en-bg").addEventListener("click", () => {
    translateDirection = "en-bg";
    lastTranslation = null;
    render();
  });
  document.getElementById("tr-bg-en").addEventListener("click", () => {
    translateDirection = "bg-en";
    lastTranslation = null;
    render();
  });

  const inputEl = document.getElementById("tr-input");
  const submitBtn = document.getElementById("tr-submit");

  const runTranslate = async () => {
    const text = inputEl.value.trim();
    if (!text) return;
    submitBtn.disabled = true;
    submitBtn.textContent = "Translating…";
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, direction: translateDirection, register: translateRegister })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Translation failed");
      lastTranslation = data;
      document.getElementById("tr-output").innerHTML = renderTranslationResult(data);
      wireTranslationResultButtons(data);
      say(data.bg);
    } catch (err) {
      document.getElementById("tr-output").innerHTML = `
        <div class="card"><div class="speech-result retry">${err.message}</div></div>
      `;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Translate & Explain";
    }
  };

  submitBtn.addEventListener("click", runTranslate);

  const listenBgBtn = document.getElementById("tr-listen-bg");
  listenBgBtn?.addEventListener("click", () => {
    if (!isSpeechRecognitionSupported()) {
      showToast("Live speech recognition requires Safari/Chrome over HTTPS.");
      return;
    }
    listenBgBtn.classList.add("listening");
    listenBgBtn.textContent = "🎙️ Listening (Bulgarian)…";
    listenBulgarian({
      onResult: (alts) => {
        const heard = alts[0] || "";
        if (!heard) return;
        translateDirection = "bg-en";
        inputEl.value = heard;
        runTranslate();
      },
      onError: (msg) => showToast(msg),
      onEnd: () => {
        listenBgBtn.classList.remove("listening");
        listenBgBtn.textContent = "🎙️ Listen to Bulgarian";
      }
    });
  });

  inputEl.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") runTranslate();
  });

  viewContainer.querySelectorAll("[data-reg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      translateRegister = btn.dataset.reg;
      const hasText = inputEl.value.trim().length > 0;
      render();
      if (hasText) {
        document.getElementById("tr-input").value = inputEl.value;
        document.getElementById("tr-submit").click();
      }
    });
  });

  viewContainer.querySelectorAll(".chip[data-ex]").forEach((chip) => {
    chip.addEventListener("click", () => {
      inputEl.value = chip.dataset.ex;
      runTranslate();
    });
  });

  if (lastTranslation) {
    wireTranslationResultButtons(lastTranslation);
  }
}

function renderTranslationResult(data) {
  const tone = data.tone;
  return `
    <div class="card" style="margin-bottom:18px;">
      <div style="font-size:0.82rem; color:var(--text-muted); margin-bottom:6px;">
        ${data.direction === "en-bg" ? "Bulgarian Translation" : "English Translation"}
      </div>
      <div class="phrase-bg" style="font-size:1.9rem;">${data.bg}</div>
      ${data.translit ? `<div class="phrase-translit">${data.translit}</div>` : ""}
      <div class="phrase-en" style="margin-top:6px;">${data.en}</div>

      ${
        tone
          ? `
        <div class="tone-banner tone-${tone.level}">
          <span class="tone-pill">${tone.emoji} How it lands: ${tone.tag}</span>
          <span class="tone-tip">${tone.tip}</span>
        </div>
      `
          : ""
      }

      <div class="audio-controls" style="justify-content:flex-start;">
        <button class="btn btn-primary btn-sm" id="tr-play">🔊 Listen</button>
        <button class="btn btn-outline btn-sm" id="tr-slow">🐢 Slow</button>
        <button class="btn btn-outline btn-sm mic-btn" id="tr-mic">🎙️ Say it aloud</button>
      </div>
      <div id="tr-speech-feedback"></div>
    </div>

    <div class="card">
      <h3>📖 How Grammar Changes (English → Bulgarian)</h3>
      <div class="grammar-list">
        ${data.grammar
          .map(
            (g) => `
          <div class="grammar-item">
            <h4>${g.title}</h4>
            <p>${g.detail}</p>
          </div>
        `
          )
          .join("")}
      </div>
    </div>
  `;
}

function wireTranslationResultButtons(data) {
  document.getElementById("tr-play")?.addEventListener("click", () => say(data.bg, false));
  document.getElementById("tr-slow")?.addEventListener("click", () => say(data.bg, true));
  const micBtn = document.getElementById("tr-mic");
  const feedbackEl = document.getElementById("tr-speech-feedback");
  if (micBtn && feedbackEl) {
    attachMicButton(micBtn, feedbackEl, data.bg);
  }
}

function buildOptions(correctPhrase, count) {
  const others = shuffle(allPhrases.filter((p) => p.id !== correctPhrase.id)).slice(0, count - 1);
  return shuffle([correctPhrase, ...others]);
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Initial render
render();
