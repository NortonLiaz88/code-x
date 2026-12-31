import {useCallback, useEffect, useRef, useState} from 'react';
import {HostInstance, ScrollView} from 'react-native';
import {Control, useWatch} from 'react-hook-form';

import {announce} from '../utils/screenReader';
import {useMotion} from './useMotion';

interface Field {
  name: string;
  /** Said before the error. Left out when the error needs no name. */
  label?: string;
}

// What stays in view above the field.
const MARGIN = 12;

/**
 * For a form with something to fix: brings the first such field into view
 * and says its error once, with the field's name. The cursor stays where
 * it was, so the keyboard never opens by itself.
 *
 * `fields` are in the order they have on the screen. Give `scrollProps` to
 * the form's ScrollView and `place(name)` to what holds each field.
 */
export function useFirstError(
  control: Control<any>,
  errors: Record<string, {message?: unknown} | undefined>,
  fields: Field[],
) {
  const {reduced} = useMotion();
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const places = useRef(new Map<string, HostInstance>());
  // The field to keep in view until its error is drawn under it.
  const pending = useRef<string | null>(null);
  const [asked, setAsked] = useState<{aloud: boolean} | null>(null);

  const bring = () => {
    const view = pending.current && places.current.get(pending.current);
    const content = ref.current?.getInnerViewRef?.();
    if (view && content) {
      view.measureLayout(content, (_x, y) =>
        ref.current?.scrollTo({y: Math.max(0, y - MARGIN), animated: !reduced}),
      );
    }
  };

  useEffect(() => {
    if (!asked) {
      return;
    }
    const first = fields.find(({name}) => errors[name]?.message);
    pending.current = first?.name ?? null;
    if (first && asked.aloud) {
      const words = [first.label, errors[first.name]!.message];
      announce(words.filter(Boolean).join(': '));
    }
    bring();
    // Once each time it is asked, with the errors there are by then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);

  // From the moment the student types, chooses or scrolls, the place is
  // theirs.
  const values = useWatch({control});
  useEffect(() => {
    pending.current = null;
  }, [values]);

  /** Call it when the form can't go on. `aloud` is false when a toast says why. */
  const showFirstError = useCallback((aloud = true) => setAsked({aloud}), []);

  const place = (name: string) => (view: HostInstance | null) => {
    if (!view) {
      return undefined;
    }
    places.current.set(name, view);
    return () => {
      if (places.current.get(name) === view) {
        places.current.delete(name);
      }
    };
  };

  const scrollProps = {
    ref,
    // The error is a line more, which can be the last of the form.
    onContentSizeChange: () => {
      bring();
      pending.current = null;
    },
    onScrollBeginDrag: () => {
      pending.current = null;
    },
  };

  return {showFirstError, place, scrollProps};
}
