import { useState, FormEvent } from 'react';
import { Check } from 'lucide-react';
import { apiRequest, getAuthUser, saveAuthSession } from '../../lib/api';

export function StatCard({
  label,
  value,
  trend,
  trendTone = 'neutral',
}: {
  label: string;
  value: string | number;
  trend?: string;
  trendTone?: 'positive' | 'warning' | 'danger' | 'neutral';
}) {
  const toneClass =
    trendTone === 'positive'
      ? 'text-emerald-600'
      : trendTone === 'warning'
      ? 'text-amber-600'
      : trendTone === 'danger'
      ? 'text-red-600'
      : 'text-gray-500';

  return (
    <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-1.5">
      <div className="text-xs font-semibold text-gray-500">{label}</div>
      <div className="text-2xl font-extrabold text-[#12151C] tabular-nums">{value}</div>
      {trend ? <div className={`text-[11px] font-bold ${toneClass}`}>{trend}</div> : null}
    </div>
  );
}

export function BarTrendChart({
  title,
  subtitle,
  data = [],
  valuePrefix = '',
  valueSuffix = '',
}: {
  title: string;
  subtitle?: string;
  data: { label: string; value: number; shortValue?: string }[];
  valuePrefix?: string;
  valueSuffix?: string;
}) {
  const max = Math.max(1, ...data.map((d) => Number(d.value) || 0));

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm h-full flex flex-col justify-between">
      <div>
        <h3 className="text-sm font-bold text-[#12151C]">{title}</h3>
        {subtitle ? <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p> : null}
      </div>

      {data.length === 0 ? (
        <div className="py-12 text-center text-xs text-gray-400">
          No chart records available in database yet.
        </div>
      ) : (
        <div className="mt-6 flex items-end justify-between gap-3 h-44 pt-4">
          {data.map((item) => {
            const pct = Math.max(8, Math.round(((Number(item.value) || 0) / max) * 100));
            return (
              <div
                key={item.label}
                className="flex-1 flex flex-col items-center justify-end h-full gap-2"
              >
                <div className="text-[11px] font-mono font-bold text-[#12151C] tabular-nums">
                  {item.shortValue || `${valuePrefix}${item.value}${valueSuffix}`}
                </div>
                <div className="w-full max-w-[44px] bg-gray-100 rounded-xl h-28 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-[#0077F5] rounded-xl transition-all duration-500"
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <div className="text-[11px] font-semibold text-gray-500 truncate max-w-full">
                  {item.label}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DonutBreakdown({
  title,
  subtitle,
  centerValue,
  centerLabel,
  segments = [],
}: {
  title: string;
  subtitle?: string;
  centerValue: string | number;
  centerLabel: string;
  segments: { label: string; value: number; color: string }[];
}) {
  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
  let cumulative = 0;
  const gradientParts =
    total > 0
      ? segments.map((s) => {
          const start = (cumulative / total) * 100;
          cumulative += Number(s.value) || 0;
          const end = (cumulative / total) * 100;
          return `${s.color} ${start}% ${end}%`;
        })
      : ['#e5e7eb 0% 100%'];

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm h-full flex flex-col justify-between">
      <div>
        <h3 className="text-sm font-bold text-[#12151C]">{title}</h3>
        {subtitle ? <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p> : null}
      </div>

      <div className="my-5 flex items-center justify-center">
        <div
          className="w-36 h-36 rounded-full flex items-center justify-center relative"
          style={{ background: `conic-gradient(${gradientParts.join(', ')})` }}
        >
          <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
            <span className="text-lg font-extrabold text-[#12151C] tabular-nums">
              {centerValue}
            </span>
            <span className="text-[11px] text-gray-500 font-semibold">{centerLabel}</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-gray-600 font-medium">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </span>
            <span className="font-mono font-bold text-[#12151C] tabular-nums">
              {s.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivityFeed({
  title = 'Recent Activity',
  activities = [],
}: {
  title?: string;
  activities: { title: string; detail: string; time: string }[];
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 h-full">
      <h3 className="text-sm font-bold text-[#12151C]">{title}</h3>
      <div className="mt-4 space-y-3 text-xs">
        {activities.length === 0 ? (
          <p className="text-gray-500">No recent database activity recorded yet.</p>
        ) : (
          activities.map((a, idx) => (
            <div
              key={idx}
              className="pb-3 border-b border-gray-100 last:border-0 last:pb-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#12151C]">{a.title}</span>
                <span className="text-[11px] text-gray-400 shrink-0">{a.time}</span>
              </div>
              <p className="text-gray-600 mt-0.5">{a.detail}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function ProfileSection({
  initialProfile,
  fields,
}: {
  initialProfile: Record<string, string>;
  fields: {
    key: string;
    label: string;
    type?: string;
    readOnly?: boolean;
    fullWidth?: boolean;
  }[];
}) {
  const [form, setForm] = useState(initialProfile);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrMsg('');
    setSavedMsg('');
    try {
      const res = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          organization: form.organization,
        }),
      });
      const current = getAuthUser();
      if (current && res.user) {
        saveAuthSession({ user: { ...current, ...res.user } });
      }
      setSavedMsg('Profile saved to MongoDB.');
    } catch (err: any) {
      setErrMsg(err.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 max-w-2xl space-y-5"
    >
      <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
        <div className="w-14 h-14 rounded-2xl bg-[#0077F5] text-white flex items-center justify-center text-lg font-extrabold">
          {form.initials || 'U'}
        </div>
        <div>
          <h3 className="text-base font-extrabold text-[#12151C]">{form.name}</h3>
          <p className="text-xs text-gray-500">{form.roleLabel}</p>
        </div>
      </div>

      {savedMsg ? (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{savedMsg}</span>
        </div>
      ) : null}

      {errMsg ? (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errMsg}
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((f) => (
          <div key={f.key} className={f.fullWidth ? 'sm:col-span-2' : ''}>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {f.label}
            </label>
            <input
              type={f.type || 'text'}
              readOnly={f.readOnly}
              value={form[f.key] || ''}
              onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
              className={`w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none ${
                f.readOnly ? 'bg-gray-50 text-gray-500' : 'bg-white focus:border-[#0077F5]'
              }`}
            />
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}
