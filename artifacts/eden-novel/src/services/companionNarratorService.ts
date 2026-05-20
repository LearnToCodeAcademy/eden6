export interface NarratorVoice {
  id: string;
  label: string;
  description: string;
}

export const NARRATOR_VOICES: NarratorVoice[] = [
  { id: 'en-US-AriaNeural',  label: 'Aria',  description: 'Warm emotional cinematic female narrator' },
  { id: 'en-US-GuyNeural',   label: 'Guy',   description: 'Deep calm male narrator' },
  { id: 'en-US-JennyNeural', label: 'Jenny', description: 'Soft visual novel style female voice' },
  { id: 'en-US-DavisNeural', label: 'Davis', description: 'Relaxed conversational male narrator' },
  { id: 'en-GB-RyanNeural',  label: 'Ryan',  description: 'British dramatic audiobook narrator' },
  { id: 'en-GB-SoniaNeural', label: 'Sonia', description: 'Elegant immersive British female narrator' },
];

const PREVIEW_TEXTS: Record<string, string> = {
  'en-US-AriaNeural':  "Hi, I'll be your companion narrator throughout your story.",
  'en-US-GuyNeural':   "Your journey begins now. I'll guide you through Eden Novel.",
  'en-US-JennyNeural': "Welcome back. Let's continue your adventure together.",
  'en-US-DavisNeural': "I'll stay beside you as the story unfolds.",
  'en-GB-RyanNeural':  "The next chapter of your journey begins now.",
  'en-GB-SoniaNeural': "Welcome back, dreamer. Let us continue the story together.",
};

interface QueueItem {
  bubbleId: string;
  text: string;
  isNarrator: boolean;
}

export interface NarratorSettings {
  enabled: boolean;
  voice: string;
  mode: 'narrator_only' | 'all_dialogue';
  autoplay: boolean;
}

const DEFAULT_SETTINGS: NarratorSettings = {
  enabled: false,
  voice: 'en-US-AriaNeural',
  mode: 'all_dialogue',
  autoplay: true,
};

class CompanionNarratorService {
  private audioQueue: QueueItem[] = [];
  private isPlaying = false;
  private alreadySpoken = new Set<string>();
  private currentAudio: HTMLAudioElement | null = null;
  private previewAudio: HTMLAudioElement | null = null;
  private isPaused = false;

  get settings(): NarratorSettings {
    try {
      const raw = localStorage.getItem('narrator_settings');
      if (!raw) return DEFAULT_SETTINGS;
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  saveSettings(s: NarratorSettings) {
    localStorage.setItem('narrator_settings', JSON.stringify(s));
    if (!s.enabled) this.stopAll();
  }

  // Speak an entire scene as ONE TTS call — eliminates inter-bubble pauses.
  // Call this once per processParsedOutput with all scene text concatenated.
  speakScene(text: string) {
    const { enabled, autoplay } = this.settings;
    if (!enabled || !autoplay) return;

    const cleanText = this.stripTags(text);
    if (!cleanText || cleanText.trim().length < 10) return;

    const sceneId = `scene_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.alreadySpoken.add(sceneId);
    this.audioQueue.push({ bubbleId: sceneId, text: cleanText.slice(0, 5000), isNarrator: true });
    if (!this.isPlaying && !this.isPaused) {
      void this.processQueue();
    }
  }

  // Enqueue a single bubble — used for MC speech and environment announcements
  // that arrive outside of the main scene loop.
  enqueueBubble(bubbleId: string, text: string, isNarrator: boolean, isUserBubble: boolean) {
    const { enabled, mode, autoplay } = this.settings;
    if (!enabled || !autoplay) return;
    if (this.alreadySpoken.has(bubbleId)) return;
    // In narrator_only mode skip NPC and MC speech; in all_dialogue mode read everything
    if (mode === 'narrator_only' && !isNarrator) return;
    // Skip MC/user speech in narrator_only; allow in all_dialogue
    if (isUserBubble && mode === 'narrator_only') return;

    const cleanText = this.stripTags(text);
    if (!cleanText || cleanText.trim().length < 10) return;

    this.alreadySpoken.add(bubbleId);
    this.audioQueue.push({ bubbleId, text: cleanText, isNarrator });
    if (!this.isPlaying && !this.isPaused) {
      void this.processQueue();
    }
  }

  private stripTags(text: string): string {
    return text
      .replace(/\/\*\*[^*]+\*\*\//g, '')
      .replace(/\/[a-z_]+:[^/]*/g, '')
      .replace(/[/\\]{2,}/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/[*_`#]/g, '')
      .trim();
  }

  private async processQueue() {
    if (this.isPlaying || this.isPaused || this.audioQueue.length === 0) return;
    const item = this.audioQueue.shift();
    if (!item) return;

    this.isPlaying = true;
    try {
      const { voice } = this.settings;
      const base = import.meta.env.BASE_URL?.replace(/\/$/, '') ?? '';

      const res = await fetch(`${base}/api/tts/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: item.text.slice(0, 5000), voice }),
      });

      if (res.ok) {
        const data = await res.json() as { audioBase64?: string };
        if (data.audioBase64) {
          await this.playBase64Audio(data.audioBase64);
        }
      }
    } catch {
      // Network error — skip item silently
    } finally {
      this.isPlaying = false;
      if (this.audioQueue.length > 0 && !this.isPaused) {
        void this.processQueue();
      }
    }
  }

  private playBase64Audio(base64: string): Promise<void> {
    return new Promise((resolve) => {
      if (this.isPaused) { resolve(); return; }

      const audio = new Audio(`data:audio/mp3;base64,${base64}`);
      this.currentAudio = audio;

      const onVisibility = () => {
        if (document.hidden) audio.pause();
        else if (!this.isPaused) audio.play().catch(() => {});
      };
      document.addEventListener('visibilitychange', onVisibility);

      const cleanup = () => {
        document.removeEventListener('visibilitychange', onVisibility);
        this.currentAudio = null;
        resolve();
      };

      audio.onended = cleanup;
      audio.onerror = cleanup;
      audio.play().catch(() => resolve());
    });
  }

  async previewVoice(voice: string): Promise<void> {
    if (this.previewAudio) {
      this.previewAudio.pause();
      this.previewAudio = null;
    }

    const fallbackText = PREVIEW_TEXTS[voice] ?? 'Welcome to Eden Novel.';
    const base = import.meta.env.BASE_URL?.replace(/\/$/, '') ?? '';

    try {
      const res = await fetch(`${base}/api/tts/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voice }),
      });

      if (!res.ok) return;

      const data = await res.json() as { audioBase64?: string };
      if (data.audioBase64) {
        const audio = new Audio(`data:audio/mp3;base64,${data.audioBase64}`);
        this.previewAudio = audio;
        audio.onended = () => { this.previewAudio = null; };
        audio.onerror = () => { this.previewAudio = null; };
        audio.play().catch(() => {});
      }
    } catch {
      void fallbackText;
    }
  }

  stopAll() {
    this.isPaused = true;
    if (this.currentAudio) { this.currentAudio.pause(); this.currentAudio = null; }
    if (this.previewAudio) { this.previewAudio.pause(); this.previewAudio = null; }
    this.audioQueue = [];
    this.isPlaying = false;
    setTimeout(() => { this.isPaused = false; }, 100);
  }

  pause() {
    this.isPaused = true;
    if (this.currentAudio) this.currentAudio.pause();
  }

  resume() {
    this.isPaused = false;
    if (this.currentAudio) this.currentAudio.play().catch(() => {});
    if (!this.isPlaying && this.audioQueue.length > 0) {
      void this.processQueue();
    }
  }

  clearDedupe() {
    this.alreadySpoken.clear();
  }

  isSpeechAvailable(): boolean {
    return true;
  }
}

export const companionNarratorService = new CompanionNarratorService();
