import { useCallback, useRef, useState } from "react";

type ToastType = "success" | "error" | "info";

interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
}

export default function useToast(durationMs = 2400) {
  const [toast, setToast] = useState<ToastState>({
    message: "",
    type: "info",
    visible: false
  });
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setToast({ message, type, visible: true });

    timerRef.current = setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
    }, durationMs);
  }, [durationMs]);

  return { toast, showToast };
}
