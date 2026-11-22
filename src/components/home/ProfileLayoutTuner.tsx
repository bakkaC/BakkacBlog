import { useEffect, useState } from 'react';

import {
  PROFILE_LAYOUT_DEFAULTS,
  PROFILE_LAYOUT_FIELDS,
  formatKnobsForPaste,
  type ProfileLayoutKnobs,
} from './profile-layout-knobs';

interface ProfileLayoutTunerProps {
  knobs: ProfileLayoutKnobs;
  onChange: (next: ProfileLayoutKnobs) => void;
  onReset: () => void;
}

/**
 * Dev-only floating panel for mobile ProfileCard typography / position tuning.
 */
export function ProfileLayoutTuner({ knobs, onChange, onReset }: ProfileLayoutTunerProps) {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  const setField = (key: keyof ProfileLayoutKnobs, value: number) => {
    onChange({ ...knobs, [key]: value });
  };

  const copy = async () => {
    const text = formatKnobsForPaste(knobs);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      window.prompt('复制这些数值：', text);
    }
  };

  const positionFields = PROFILE_LAYOUT_FIELDS.filter((f) => f.group !== 'type');
  const typeFields = PROFILE_LAYOUT_FIELDS.filter((f) => f.group === 'type');

  const renderField = (field: (typeof PROFILE_LAYOUT_FIELDS)[number]) => {
    const value = knobs[field.key];
    return (
      <label key={field.key} className="block">
        <div className="mb-0.5 flex items-baseline justify-between gap-2">
          <span className="text-zinc-300">{field.label}</span>
          <span className="tabular-nums text-zinc-400">
            {Number.isInteger(field.step) ? value : value.toFixed(2)}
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
          className="w-full accent-sky-400"
        />
      </label>
    );
  };

  return (
    <div
      className="pointer-events-auto fixed bottom-4 right-4 z-[9999] font-sans text-[11px] leading-tight text-zinc-100"
      style={{ maxWidth: 'min(20rem, calc(100vw - 1.5rem))' }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mb-1 rounded-sm bg-zinc-900/90 px-2.5 py-1.5 tracking-wide shadow-lg ring-1 ring-white/10"
      >
        {open ? '收起移动端面板' : '打开移动端面板'}
      </button>

      {open ? (
        <div className="max-h-[min(70vh,36rem)] overflow-y-auto rounded-sm bg-zinc-950/95 p-3 shadow-2xl ring-1 ring-white/10 backdrop-blur-sm">
          <p className="mb-2 text-[10px] uppercase tracking-wider text-zinc-400">
            Profile 排版 · 移动端 · 仅开发环境
          </p>

          <p className="mb-1.5 text-[10px] font-medium tracking-wide text-sky-300/90">位置 / 尺寸</p>
          <div className="flex flex-col gap-2.5">{positionFields.map(renderField)}</div>

          <p className="mb-1.5 mt-3 text-[10px] font-medium tracking-wide text-sky-300/90">字号</p>
          <div className="flex flex-col gap-2.5">{typeFields.map(renderField)}</div>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={copy}
              className="flex-1 rounded-sm bg-sky-500/90 px-2 py-1.5 font-medium text-zinc-950"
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
            请把视口缩到 &lt;768px。md / lg 已定稿不受影响。调完复制发给我。
          </p>
        </div>
      ) : null}
    </div>
  );
}
