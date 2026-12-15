import { useEffect, useState } from "react";

type ToastData = { id: number; text: string };

export function Toast({ toast }: { toast: ToastData | null }) {
  const [shown, setShown] = useState<ToastData | null>(toast);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (toast) {
      setShown(toast);
      setLeaving(false);
      return;
    }
    setLeaving(true);
    const timer = window.setTimeout(() => {
      setShown(null);
      setLeaving(false);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!shown) return null;

  return (
    <div key={shown.id} className={`toast${leaving ? " leaving" : ""}`} role="status">
      {shown.text}
    </div>
  );
}
