import { useCallback, useState } from 'react';

export interface ToastData {
  id: number;
  message: string;
  undo?: () => void | Promise<void>;
}

export function useToast() {
  const [toast, setToast] = useState<ToastData | null>(null);
  const show = useCallback((message: string, undo?: ToastData['undo']) => setToast({ id: Date.now(), message, undo }), []);
  const hide = useCallback(() => setToast(null), []);
  return { toast, show, hide };
}

