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
    <div className="bg-white rounded-2xl border border-gray-200 border-b-[3px] border-b-[#EAB308] p-6">
      <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-gray-100">
        <div className="w-8 h-8 rounded-lg bg-[#DC2626]/10 text-[#DC2626] flex items-center justify-center">
          {icon}
        </div>
        <h2 className="text-sm font-bold text-[#111827]">{title}</h2>
      </div>
      {children}
    </div>
  );

  const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-gray-50 last:border-0">
      <label className="text-sm text-[#6B7280] font-medium shrink-0">{label}</label>
      {children}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Header />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-black text-[#111827]">Settings</h1>
          {dirty && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold transition-all disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{saving ? 'Saving...' : 'Save changes'}</span>
            </button>
          )}
        </div>

        <div className="space-y-4">
          {/* Voice */}
          <Section title="Voice Settings" icon={<Mic size={16} />}>
            <Field label="AI Voice">
              <select
                value={prefs.voice}
                onChange={(e) => updatePref('voice', e.target.value)}
                className="text-sm font-semibold text-[#111827] bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#DC2626]"
              >
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </Field>
          </Section>

          {/* Interview defaults */}
          <Section title="Interview Defaults" icon={<MessageSquare size={16} />}>
            <Field label="Default target role">
              <input
                type="text"
                value={prefs.targetRole}
                onChange={(e) => updatePref('targetRole', e.target.value)}
                placeholder="Software Engineer"
                className="text-sm font-semibold text-[#111827] bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 w-56 text-right focus:outline-none focus:border-[#DC2626]"
              />
            </Field>
            <Field label="Target company (optional)">
              <input
                type="text"
                value={prefs.company}
                onChange={(e) => updatePref('company', e.target.value)}
                placeholder="e.g. Amazon, Google"
                className="text-sm font-semibold text-[#111827] bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 w-56 text-right focus:outline-none focus:border-[#DC2626]"
              />
            </Field>
            <Field label="Default style">
              <div className="flex gap-1.5 flex-wrap justify-end">
                {STYLES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => updatePref('interviewStyle', s.value)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      prefs.interviewStyle === s.value
                        ? 'bg-[#DC2626] text-white'
                        : 'bg-gray-100 text-[#6B7280] hover:bg-gray-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Default difficulty">
              <div className="flex gap-1.5">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => updatePref('difficulty', d.value)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      prefs.difficulty === d.value
                        ? 'bg-[#DC2626] text-white'
                        : 'bg-gray-100 text-[#6B7280] hover:bg-gray-200'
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
                className="w-28 accent-[#DC2626]"
              />
            </Field>
          </Section>

          {/* Account */}
          <Section title="Account" icon={<User size={16} />}>
            <Field label="Name">
              <span className="text-sm font-semibold text-[#111827]">{user?.name || '—'}</span>
            </Field>
            <Field label="Email">
              <span className="text-sm font-semibold text-[#111827]">{user?.email || '—'}</span>
            </Field>
          </Section>

          {!dirty && (
            <p className="text-xs text-center text-[#9CA3AF]">
              Preferences sync to your account and are applied as defaults when starting a new interview.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
