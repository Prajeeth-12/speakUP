import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { useAuth } from '@/contexts/AuthContext';
import { Mic, MessageSquare, User, Save, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  DEFAULT_INTERVIEW_PREFERENCES,
  InterviewPreferences,
  fetchUserPreferences,
  readLocalPreferences,
  saveUserPreferences,
} from '@/types/preferences';

const VOICES = [
  { id: 'aura-2-asteria-en', label: 'Asteria (Female, Clear)' },
  { id: 'aura-2-orion-en', label: 'Orion (Male, Professional)' },
  { id: 'aura-2-thalia-en', label: 'Thalia (Female, Conversational)' },
  { id: 'aura-2-arcas-en', label: 'Arcas (Male, Calm)' },
  { id: 'aura-2-luna-en', label: 'Luna (Female, Warm)' },
  { id: 'aura-2-zeus-en', label: 'Zeus (Male, Confident)' },
];

const STYLES: { value: InterviewPreferences['interviewStyle']; label: string }[] = [
  { value: 'formal', label: 'Formal' },
  { value: 'casual', label: 'Conversational' },
  { value: 'technical', label: 'Technical' },
  { value: 'aggressive', label: 'Challenging' },
];

const DIFFICULTIES: { value: InterviewPreferences['difficulty']; label: string }[] = [
  { value: 'easy', label: 'Beginner' },
  { value: 'medium', label: 'Intermediate' },
  { value: 'hard', label: 'Advanced' },
];

const SettingsPage: React.FC = () => {
  const { user, getToken } = useAuth();
  const { toast } = useToast();

  const [prefs, setPrefs] = useState<InterviewPreferences>(() => readLocalPreferences());
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetchUserPreferences(getToken()).then((loaded) => {
      if (active) {
        setPrefs({ ...DEFAULT_INTERVIEW_PREFERENCES, ...loaded });
        setDirty(false);
      }
    });
    return () => {
      active = false;
    };
  }, [getToken]);

  const updatePref = <K extends keyof InterviewPreferences>(key: K, value: InterviewPreferences[K]) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await saveUserPreferences(prefs, getToken());
      setPrefs(saved);
      setDirty(false);
      toast({ title: 'Preferences saved' });
    } finally {
      setSaving(false);
    }
  };

  const Section: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({
    title,
    icon,
    children,
  }) => (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6">
      <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-slate-100">
        <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
          {icon}
        </div>
        <h2 className="text-sm font-bold text-slate-900 font-display">{title}</h2>
      </div>
      {children}
    </div>
  );

  const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 py-3.5 border-b border-slate-100 last:border-0">
      <label className="text-sm text-slate-600 font-medium shrink-0">{label}</label>
      {children}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Header />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Settings</h1>
            <p className="text-xs text-slate-500 mt-0.5">Manage your default voice and interview preferences</p>
          </div>
          {dirty && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-all disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{saving ? 'Saving...' : 'Save changes'}</span>
            </button>
          )}
        </div>

        <div className="space-y-4">
          <Section title="Voice Settings" icon={<Mic size={16} />}>
            <Field label="AI Voice">
              <select
                value={prefs.voice}
                onChange={(e) => updatePref('voice', e.target.value)}
                className="text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-600"
              >
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </Field>
          </Section>

          <Section title="Interview Defaults" icon={<MessageSquare size={16} />}>
            <Field label="Default target role">
              <input
                type="text"
                value={prefs.targetRole}
                onChange={(e) => updatePref('targetRole', e.target.value)}
                placeholder="Software Engineer"
                className="text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full sm:w-56 sm:text-right focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </Field>
            <Field label="Target company (optional)">
              <input
                type="text"
                value={prefs.company}
                onChange={(e) => updatePref('company', e.target.value)}
                placeholder="e.g. Stripe, Google"
                className="text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full sm:w-56 sm:text-right focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </Field>
            <Field label="Default style">
              <div className="flex gap-1.5 flex-wrap sm:justify-end">
                {STYLES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => updatePref('interviewStyle', s.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      prefs.interviewStyle === s.value
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Default difficulty">
              <div className="flex gap-1.5 flex-wrap">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => updatePref('difficulty', d.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      prefs.difficulty === d.value
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label={`Default duration: ${prefs.duration} min`}>
              <input
                type="range"
                min={5}
                max={30}
                value={prefs.duration}
                onChange={(e) => updatePref('duration', Number(e.target.value))}
                className="w-36 accent-indigo-600 cursor-pointer"
              />
            </Field>
          </Section>

          <Section title="Account" icon={<User size={16} />}>
            <Field label="Name">
              <span className="text-sm font-semibold text-slate-900">{user?.name || '—'}</span>
            </Field>
            <Field label="Email">
              <span className="text-sm font-semibold text-slate-900">{user?.email || '—'}</span>
            </Field>
          </Section>

          {!dirty && (
            <p className="text-xs text-center text-slate-500">
              Preferences sync to your account and apply automatically when configuring a new interview.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
