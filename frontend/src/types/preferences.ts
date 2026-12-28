export interface InterviewPreferences {
  voice: string;
  targetRole: string;
  company: string;
  interviewStyle: 'formal' | 'casual' | 'technical' | 'aggressive';
  difficulty: 'easy' | 'medium' | 'hard';
  duration: number;
}

export const DEFAULT_INTERVIEW_PREFERENCES: InterviewPreferences = {
  voice: 'aura-2-asteria-en',
  targetRole: 'Software Engineer',
  company: '',
  interviewStyle: 'formal',
  difficulty: 'medium',
  duration: 15,
};

const PREFS_STORAGE_KEY = 'aia_interview_prefs';
const API_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8000';

export function readLocalPreferences(): InterviewPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_INTERVIEW_PREFERENCES, ...JSON.parse(raw) };
    }
  } catch {
    // ignore malformed local prefs
  }
  return { ...DEFAULT_INTERVIEW_PREFERENCES };
}

export function writeLocalPreferences(prefs: InterviewPreferences): void {
  localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
}

export async function fetchUserPreferences(token: string | null): Promise<InterviewPreferences> {
  const local = readLocalPreferences();
  if (!token) return local;
  try {
    const res = await fetch(`${API_URL}/auth/preferences`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      const merged = { ...DEFAULT_INTERVIEW_PREFERENCES, ...data } as InterviewPreferences;
      writeLocalPreferences(merged);
      return merged;
    }
  } catch {
    // fallback to local defaults
  }
  return local;
}

export async function saveUserPreferences(
  prefs: InterviewPreferences,
  token: string | null
): Promise<InterviewPreferences> {
  writeLocalPreferences(prefs);
  if (!token) return prefs;
  try {
    const res = await fetch(`${API_URL}/auth/preferences`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(prefs),
    });
    if (res.ok) {
      const saved = await res.json();
      const merged = { ...DEFAULT_INTERVIEW_PREFERENCES, ...saved } as InterviewPreferences;
      writeLocalPreferences(merged);
      return merged;
    }
  } catch {
    // keep local copy if offline
  }
  return prefs;
}
