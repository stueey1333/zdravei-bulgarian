// Neural Bulgarian TTS (/api/tts via edge-tts) with Web Speech API fallback + Pronunciation Recognition

let neuralAvailable = false;
let currentAudio = null;
let cachedBgVoice = null;

export async function initVoices(onReady) {
  // 1. Check if local Neural TTS server is running
  try {
    const res = await fetch("/api/health");
    if (res.ok) {
      const data = await res.json();
      if (data.ok) {
        neuralAvailable = true;
        onReady?.({
          supported: true,
          hasBulgarian: true,
          neural: true,
          voiceName: "Kalina & Borislav Neural"
        });
        return;
      }
    }
  } catch {
    // Fallback to browser voices below
  }

  if (!("speechSynthesis" in window)) {
    onReady?.({ supported: false, hasBulgarian: false, neural: false });
    return;
  }

  const pickVoice = () => {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;
    cachedBgVoice =
      voices.find((v) => v.lang.toLowerCase() === "bg-bg") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("bg")) ||
      null;
    onReady?.({
      supported: true,
      hasBulgarian: Boolean(cachedBgVoice),
      neural: false,
      voiceName: cachedBgVoice?.name || null
    });
  };

  pickVoice();
  window.speechSynthesis.onvoiceschanged = pickVoice;
}

let playRequestId = 0;

export function speakBulgarian(text, { slow = false, voice = "kalina" } = {}) {
  const clean = text.replace(/\.\.\./g, "").trim();
  if (!clean) return false;

  const reqId = ++playRequestId;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }

  if (neuralAvailable) {
    const params = new URLSearchParams({
      text: clean,
      voice,
      slow: slow ? "1" : "0"
    });
    const audio = new Audio(`/api/tts?${params.toString()}`);
    currentAudio = audio;
    audio.play().catch((err) => {
      // Ignore AbortError when user clicks another phrase quickly
      if (reqId !== playRequestId || err?.name === "AbortError") return;
      // Only fall back if the server actually failed
      if (err?.name !== "NotAllowedError") {
        speakBrowserFallback(clean, slow);
      }
    });
    return true;
  }

  return speakBrowserFallback(clean, slow);
}

function speakBrowserFallback(clean, slow) {
  if (!("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = "bg-BG";
  utter.rate = slow ? 0.65 : 0.92;
  if (cachedBgVoice) {
    utter.voice = cachedBgVoice;
  }
  window.speechSynthesis.speak(utter);
  return true;
}

export function isSpeechRecognitionSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function listenBulgarian({ onResult, onError, onEnd }) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    onError?.("Speech recognition is not supported in this browser. Try Chrome or Edge.");
    return null;
  }

  const rec = new SpeechRec();
  rec.lang = "bg-BG";
  rec.interimResults = false;
  rec.maxAlternatives = 3;

  rec.onresult = (event) => {
    const alternatives = Array.from(event.results[0]).map((r) => r.transcript);
    onResult?.(alternatives);
  };

  rec.onerror = (event) => {
    const msg =
      event.error === "not-allowed"
        ? "Microphone access was blocked. Please allow microphone permission."
        : event.error === "no-speech"
          ? "No speech detected. Try speaking a bit louder or closer to the mic."
          : `Speech error: ${event.error}`;
    onError?.(msg);
  };

  rec.onend = () => onEnd?.();
  rec.start();
  return rec;
}

function normalizeBg(str) {
  return str
    .toLowerCase()
    .replace(/[.,!?…\-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function scorePronunciation(expectedBg, heardAlternatives) {
  const target = normalizeBg(expectedBg);
  let bestScore = 0;
  let bestHeard = heardAlternatives[0] || "";

  for (const alt of heardAlternatives) {
    const norm = normalizeBg(alt);
    const maxLen = Math.max(target.length, norm.length, 1);
    const dist = levenshtein(target, norm);
    const score = Math.round(((maxLen - dist) / maxLen) * 100);
    if (score > bestScore) {
      bestScore = score;
      bestHeard = alt;
    }
  }
  return { score: bestScore, heard: bestHeard };
}
