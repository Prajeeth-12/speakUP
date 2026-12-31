import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CandidateLayout } from '@/components/CandidateLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Mic, User, ShieldCheck, Save, Loader2, LogOut, FileText } from 'lucide-react';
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

  const handleVoiceChange = (voice: string) => {
    setPrefs((prev) => ({ ...prev, voice }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await saveUserPreferences(prefs, getToken());
      setPrefs(saved);
      setDirty(false);
      toast({ title: 'Settings saved' });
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

  const Field: React.FC<{ label: string; htmlFor?: string; children: React.ReactNode }> = ({
    label,
    htmlFor,
    children,
  }) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 py-3.5 border-b border-[#EBEBEB] last:border-0">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-sm text-[#52525B] font-medium shrink-0">
          {label}
        </label>
      ) : (
        <span className="text-sm text-[#52525B] font-medium shrink-0">{label}</span>
      )}
      {children}
    </div>
  );

  return (
    <CandidateLayout>
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#EBEBEB]">
          <div>
            <h1 className="text-2xl font-bold text-[#0A0A0A] tracking-[-0.4px]">Settings</h1>
            <p className="text-sm text-[#52525B] mt-1">Manage your account details, voice preference, and user data</p>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#6D28D9] hover:bg-black text-white text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{saving ? 'Saving...' : dirty ? 'Save changes' : 'Saved'}</span>
          </button>
        </div>

        <div className="space-y-5">
          {/* Account & User Data */}
          <Section title="Account Details" icon={<User size={16} />}>
            <Field label="Full name">
              <span className="text-sm font-semibold text-[#0A0A0A]">{user?.name || '—'}</span>
            </Field>
            <Field label="Email address">
              <span className="text-sm font-medium text-[#0A0A0A]">{user?.email || '—'}</span>
            </Field>
            <Field label="Account status">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D] w-fit">
                Active
              </span>
            </Field>
            <Field label="Saved resume">
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:underline"
              >
                <FileText size={13} />
                <span>Manage resume &amp; parsed claims</span>
              </Link>
            </Field>
          </Section>

          {/* Audio / Voice */}
          <Section title="Audio &amp; Voice" icon={<Mic size={16} />}>
            <Field label="Preferred AI voice" htmlFor="settings-ai-voice">
              <select
                id="settings-ai-voice"
                value={prefs.voice}
                onChange={(e) => handleVoiceChange(e.target.value)}
                className="text-sm font-medium text-[#0A0A0A] bg-[#FAFAFA] border border-[#EBEBEB] rounded-xl px-3.5 py-2 focus:bg-white focus:border-[#947AFC]"
              >
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </Field>
          </Section>

          {/* Session & Privacy */}
          <Section title="Session &amp; Data" icon={<ShieldCheck size={16} />}>
            <Field label="Interview data">
              <span className="text-xs text-[#52525B] sm:text-right max-w-sm">
                Transcripts, resumes, and scorecards are private to your account.
              </span>
            </Field>
            <Field label="Current session">
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#FEE2E2] bg-[#FEE2E2]/40 hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-semibold transition-colors cursor-pointer w-fit"
              >
                <LogOut size={13} />
                <span>Sign out</span>
              </button>
            </Field>
          </Section>
        </div>
      </div>
    </CandidateLayout>
  );
};

export default SettingsPage;
