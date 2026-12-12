import { useEffect, useState } from 'react';

import {
  PROFILE_ILLUSTRATION_DEFAULTS,
  PROFILE_ILLUSTRATION_FIELDS,
  formatIllustrationKnobsForPaste,
  type ProfileIllustrationBreakpoint,
  type ProfileIllustrationKnobsByBreakpoint,
} from './profile-illustration-knobs';

interface ProfileIllustrationTunerProps {
  knobs: ProfileIllustrationKnobsByBreakpoint;
  activeBreakpoint: ProfileIllustrationBreakpoint;
  onChange: (next: ProfileIllustrationKnobsByBreakpoint) => void;
  onReset: () => void;
}

const BREAKPOINT_LABEL: Record<ProfileIllustrationBreakpoint, string> = {
  mobile: 'mobile',
  md: 'md',
  lg: 'lg',
};

/**
 * Dev-only floating panel for scene illustration horizontal placement.
 * Range is intentionally wide for layout experiments past the card edges.
 */
export function ProfileIllustrationTuner({
  knobs,
  activeBreakpoint,
  onChange,
  onReset,
}: ProfileIllustrationTunerProps) {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const active = knobs[activeBreakpoint];

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  const setField = (key: keyof typeof active, value: number) => {
    onChange({
      ...knobs,
      [activeBreakpoint]: { ...active, [key]: value },
    });
  };

  const copy = async () => {
    const text = formatIllustrationKnobsForPaste(knobs);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      window.prompt('复制这些数值：', text);
    }
  };

  return (
    <div
      className="pointer-events-auto fixed bottom-4 left-4 z-[9999] font-sans text-[11px] leading-tight text-zinc-100"
      style={{ maxWidth: 'min(18rem, calc(100vw - 1.5rem))' }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mb-1 rounded-sm bg-zinc-900/90 px-2.5 py-1.5 tracking-wide shadow-lg ring-1 ring-white/10"
      >
        {open ? '收起插画面板' : '打开插画面板'}
      </button>

      {open ? (
        <div className="rounded-sm bg-zinc-950/95 p-3 shadow-2xl ring-1 ring-white/10 backdrop-blur-sm">
          <p className="mb-2 text-[10px] uppercase tracking-wider text-zinc-400">
            插画水平 · {BREAKPOINT_LABEL[activeBreakpoint]} · 仅开发环境
          </p>

          {PROFILE_ILLUSTRATION_FIELDS.map((field) => {
            const value = active[field.key];
            return (
              <label key={field.key} className="block">
                <div className="mb-0.5 flex items-baseline justify-between gap-2">
                  <span className="text-zinc-300">{field.label}</span>
                  <span className="tabular-nums text-zinc-400">
                    {value.toFixed(2)}
                    {field.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={value}
                  onChange={(e) => setField(field.key, Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
                <div className="mt-0.5 flex justify-between text-[9px] tabular-nums text-zinc-500">
                  <span>
                    {field.min}
                    {field.unit}
                  </span>
                  <span>
                    默认 {PROFILE_ILLUSTRATION_DEFAULTS[activeBreakpoint][field.key]}
                    {field.unit}
                  </span>
                  <span>
                    {field.max}
                    {field.unit}
                  </span>
                </div>
              </label>
            );
          })}

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={copy}
              className="flex-1 rounded-sm bg-amber-500/90 px-2 py-1.5 font-medium text-zinc-950"
            >
              {copied ? '已复制' : '复制数值'}
            </button>
            <button
              type="button"
              onClick={onReset}
              className="rounded-sm bg-zinc-800 px-2 py-1.5 text-zinc-200 ring-1 ring-white/10"
            >
              重置
            </button>
          </div>

          <p className="mt-2 text-[10px] leading-snug text-zinc-500">
            范围 −40…80rem。改视口会切到对应断点的值；调完复制发给我。
          </p>
        </div>
      ) : null}
    </div>
  );
}
