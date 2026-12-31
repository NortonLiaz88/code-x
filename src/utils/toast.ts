/** A short message over any screen. AppToast draws it. */
export interface ToastMessage {
  type: 'error' | 'success';
  title: string;
  message?: string;
}

type Listener = (toast: ToastMessage) => void;

let listener: Listener | null = null;

/** Shows a message. A new one takes the place of the last. */
export const showToast = (toast: ToastMessage) => listener?.(toast);

/** For AppToast alone. Returns a function that stops listening. */
export const onToast = (next: Listener) => {
  listener = next;
  return () => {
    if (listener === next) {
      listener = null;
    }
  };
};
