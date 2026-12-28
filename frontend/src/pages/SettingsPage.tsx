import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CandidateLayout } from '@/components/CandidateLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Mic, MessageSquare, User, Save, Loader2, LogOut } from 'lucide-react';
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
  { value: 'formal', label: 'Professional' },
  { value: 'casual', label: 'Conversational' },
  { value: 'technical', label: 'Technical Deep-dive' },
  { value: 'aggressive', label: 'Challenging' },
];

const DIFFICULTIES: { value: InterviewPreferences['difficulty']; label: string }[] = [
  { value: 'easy', label: 'Beginner' },
  { value: 'medium', label: 'Intermediate' },
  { value: 'hard', label: 'Advanced' },
];

const SettingsPage: React.FC = () => {
  const { user, getToken, logout } = useAuth();
  const navigate = useNavigate();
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
    <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6">
      <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-[#EBEBEB]">
        <div className="w-8 h-8 rounded-full bg-[#F3EFFE] text-[#6D28D9] flex items-center justify-center">
          {icon}
        </div>
        <h2 className="text-sm font-semibold text-[#0A0A0A]">{title}</h2>
      </div>
      {children}
    </div>
  );

  const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 py-3.5 border-b border-[#EBEBEB] last:border-0">
      <label className="text-sm text-[#52525B] font-medium shrink-0">{label}</label>
      {children}
    </div>
  );

  return (
    <CandidateLayout>
      <div className="max-w-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#EBEBEB]">
          <div>
            <h1 className="text-2xl font-bold text-[#0A0A0A] tracking-[-0.4px]">Settings</h1>
            <p className="text-sm text-[#52525B] mt-1">Manage your default voice and interview preferences</p>
          </div>
          {dirty && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#6D28D9] hover:bg-black text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer shrink-0"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{saving ? 'Saving...' : 'Save changes'}</span>
            </button>
          )}
        </div>

        <div className="space-y-5">
          <Section title="Voice Settings" icon={<Mic size={16} />}>
            <Field label="AI Voice">
              <select
                value={prefs.voice}
                onChange={(e) => updatePref('voice', e.target.value)}
                className="text-sm font-medium text-[#0A0A0A] bg-[#FAFAFA] border border-[#EBEBEB] rounded-xl px-3.5 py-2 focus:bg-white focus:outline-none focus:border-[#947AFC]"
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
                className="text-sm font-medium text-[#0A0A0A] bg-[#FAFAFA] border border-[#EBEBEB] rounded-xl px-3.5 py-2 w-full sm:w-64 text-left focus:bg-white focus:outline-none focus:border-[#947AFC]"
              />
            </Field>
            <Field label="Target company (optional)">
              <input
                type="text"
                value={prefs.company}
                onChange={(e) => updatePref('company', e.target.value)}
                placeholder="e.g. Stripe, Google"
                className="text-sm font-medium text-[#0A0A0A] bg-[#FAFAFA] border border-[#EBEBEB] rounded-xl px-3.5 py-2 w-full sm:w-64 text-left focus:bg-white focus:outline-none focus:border-[#947AFC]"
              />
            </Field>
            <Field label="Default style">
              <div className="flex gap-1.5 flex-wrap sm:justify-end">
                {STYLES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => updatePref('interviewStyle', s.value)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      prefs.interviewStyle === s.value
                        ? 'bg-[#6D28D9] text-white'
                        : 'bg-[#F4F4F5] text-[#52525B] hover:bg-[#EBEBEB] hover:text-[#0A0A0A]'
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
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      prefs.difficulty === d.value
                        ? 'bg-[#6D28D9] text-white'
                        : 'bg-[#F4F4F5] text-[#52525B] hover:bg-[#EBEBEB] hover:text-[#0A0A0A]'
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
                className="w-40 accent-[#6D28D9] cursor-pointer"
              />
            </Field>
          </Section>

          <Section title="Account" icon={<User size={16} />}>
            <Field label="Name">
              <span className="text-sm font-medium text-[#0A0A0A]">{user?.name || '—'}</span>
            </Field>
            <Field label="Email">
              <span className="text-sm font-medium text-[#0A0A0A]">{user?.email || '—'}</span>
            </Field>
            <Field label="Session">
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#FEE2E2] bg-[#FEE2E2]/40 hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-semibold transition-colors cursor-pointer"
              >
                <LogOut size={13} />
                <span>Sign out</span>
              </button>
            </Field>
          </Section>

          {!dirty && (
            <p className="text-xs text-[#71717A]">
              Preferences sync to your account and apply automatically when configuring a new interview.
            </p>
          )}
        </div>
      </div>
    </CandidateLayout>
  );
};

export default SettingsPage;
