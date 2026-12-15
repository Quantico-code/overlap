import { useEffect, useRef, useState } from "react";

export type CopyIconName = "copy" | "link" | "check" | "chat" | "calendar";
export type IconName = CopyIconName | "search" | "chevron-down" | "sparkle" | "arrow-right" | "x";

export function Icon({ name, size = 14 }: { name: IconName; size?: number }) {
  const sparkle = name === "sparkle";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={sparkle ? "currentColor" : "none"}
      stroke={sparkle ? "none" : "currentColor"}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {name === "copy" && (
        <>
          <rect x="8" y="8" width="12" height="12" rx="2" />
          <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
        </>
      )}
      {name === "link" && (
        <>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </>
      )}
      {name === "check" && <path d="M20 6 9 17l-5-5" />}
      {name === "chat" && (
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      )}
      {name === "calendar" && (
        <>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </>
      )}
      {name === "search" && (
        <>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </>
      )}
      {name === "chevron-down" && <path d="m6 9 6 6 6-6" />}
      {name === "sparkle" && (
        <>
          <path d="M10.5 3.5 12.1 7.9 16.5 9.5 12.1 11.1 10.5 15.5 8.9 11.1 4.5 9.5 8.9 7.9 10.5 3.5Z" />
          <path d="M17.8 14.2 18.5 16.2 20.5 16.9 18.5 17.6 17.8 19.6 17.1 17.6 15.1 16.9 17.1 16.2 17.8 14.2Z" />
        </>
      )}
      {name === "arrow-right" && <path d="M5 12h14M13 6l6 6-6 6" />}
      {name === "x" && <path d="M18 6 6 18M6 6l12 12" />}
    </svg>
  );
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the temporary textarea.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    area.style.left = "-9999px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, area.value.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

type CopyButtonProps = {
  text: string | (() => string);
  label: string;
  icon: CopyIconName;
  onCopied?: () => void;
};

export function CopyButton({ text, label, icon, onCopied }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    const value = typeof text === "function" ? text() : text;
    const ok = await copyTextToClipboard(value);
    if (!ok) return;
    setCopied(true);
    onCopied?.();
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1500);
  };

  return (
    <button
      type="button"
      className={`btn-ghost copy-btn${copied ? " copied" : ""}`}
      onClick={handleClick}
    >
      {copied ? (
        <span key="check" className="copy-icon-in">
          <Icon name="check" size={14} />
        </span>
      ) : (
        <Icon name={icon} size={14} />
      )}
      <span key={copied ? "copied" : label} aria-live="polite" className={copied ? "copy-label-in" : undefined}>
        {copied ? "Copied" : label}
      </span>
    </button>
  );
}
