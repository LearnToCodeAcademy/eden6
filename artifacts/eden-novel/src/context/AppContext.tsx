import React, { createContext, useContext, useReducer, useEffect } from 'react';

interface AppState {
  theme: 'dark' | 'amoled' | 'light';
  bubbleDelay: number;
  autoChapterEvery: number;
  textSize: 'small' | 'medium' | 'large';
  pilotSensitivity: 'sensitive' | 'normal' | 'relaxed';
  novaTtsEnabled: boolean;
}

type AppAction =
  | { type: 'SET_THEME'; theme: AppState['theme'] }
  | { type: 'SET_BUBBLE_DELAY'; delay: number }
  | { type: 'SET_AUTO_CHAPTER'; every: number }
  | { type: 'SET_TEXT_SIZE'; size: AppState['textSize'] }
  | { type: 'SET_PILOT_SENSITIVITY'; s: AppState['pilotSensitivity'] }
  | { type: 'SET_NOVA_TTS'; enabled: boolean };

function applyTheme(theme: AppState['theme']) {
  const el = document.documentElement;
  el.classList.remove('theme-dark', 'theme-amoled', 'theme-light');
  el.classList.add(`theme-${theme}`);
}

const defaultState: AppState = {
  theme: 'dark',
  bubbleDelay: 300,
  autoChapterEvery: 10,
  textSize: 'medium',
  pilotSensitivity: 'normal',
  novaTtsEnabled: false,
};

function loadSettings(): AppState {
  try {
    const raw = localStorage.getItem('eden_settings');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      // Strip old maxTokens/temperature fields
      const { theme, bubbleDelay, autoChapterEvery, textSize, pilotSensitivity, novaTtsEnabled } = parsed as AppState;
      const merged: AppState = {
        ...defaultState,
        ...(theme ? { theme } : {}),
        ...(bubbleDelay !== undefined ? { bubbleDelay } : {}),
        ...(autoChapterEvery !== undefined ? { autoChapterEvery } : {}),
        ...(textSize ? { textSize } : {}),
        ...(pilotSensitivity ? { pilotSensitivity } : {}),
        ...(novaTtsEnabled !== undefined ? { novaTtsEnabled } : {}),
      };
      return merged;
    }
  } catch {}
  return defaultState;
}

function reducer(state: AppState, action: AppAction): AppState {
  let next: AppState;
  switch (action.type) {
    case 'SET_THEME': next = { ...state, theme: action.theme }; break;
    case 'SET_BUBBLE_DELAY': next = { ...state, bubbleDelay: action.delay }; break;
    case 'SET_AUTO_CHAPTER': next = { ...state, autoChapterEvery: action.every }; break;
    case 'SET_TEXT_SIZE': next = { ...state, textSize: action.size }; break;
    case 'SET_PILOT_SENSITIVITY': next = { ...state, pilotSensitivity: action.s }; break;
    case 'SET_NOVA_TTS': next = { ...state, novaTtsEnabled: action.enabled }; break;
    default: return state;
  }
  localStorage.setItem('eden_settings', JSON.stringify(next));
  if (action.type === 'SET_THEME') applyTheme(next.theme);
  return next;
}

interface AppContextValue {
  settings: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, dispatch] = useReducer(reducer, undefined, loadSettings);

  // Apply theme on mount from saved settings
  useEffect(() => {
    applyTheme(settings.theme);
  }, []);

  return <AppContext.Provider value={{ settings, dispatch }}>{children}</AppContext.Provider>;
}

export function useAppSettings() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppSettings must be used within AppProvider');
  return ctx;
}
