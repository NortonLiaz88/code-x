import {useCallback, useContext, useEffect, useRef} from 'react';
import {HostInstance} from 'react-native';
import {NavigationRouteContext} from '@react-navigation/native';

import {readFrom} from '../utils/screenReader';

// Android says nothing when a screen opens over another in the same app:
// TalkBack's focus was on a button that is gone, and it waits for the
// student to touch something. So each screen's title is kept here, by the
// screen's key, and the stacks send the focus to it.
const titles = new Map<string, HostInstance>();
// The screens that have been open already.
const opened = new Set<string>();
// The screens that sent the focus further in before their title was read.
const started = new Set<string>();

const useScreenKey = () => useContext(NavigationRouteContext)?.key;

/** A ref for the title of a screen. */
export function useScreenTitle() {
  const key = useScreenKey();
  return useCallback(
    (title: HostInstance | null) => {
      if (!key || !title) {
        return undefined;
      }
      titles.set(key, title);
      return () => {
        if (titles.get(key) === title) {
          titles.delete(key);
        }
      };
    },
    [key],
  );
}

/** Reads the title of this screen again, for a step that takes its place. */
export function useReadTitle() {
  const key = useScreenKey();
  return useCallback(() => {
    readFrom(key ? titles.get(key) : null);
  }, [key]);
}

/**
 * A ref for where a screen's content starts. When what the screen was
 * loading arrives, the focus goes there: the message that said it was
 * loading is gone.
 */
export function useReadWhenReady<View extends HostInstance>(ready: boolean) {
  const key = useScreenKey();
  const start = useRef<View>(null);
  const waited = useRef(!ready);
  useEffect(() => {
    if (!ready) {
      waited.current = true;
    } else if (waited.current) {
      waited.current = false;
      if (key && !opened.has(key)) {
        started.add(key);
      }
      readFrom(start.current);
    }
  }, [ready, key]);
  return start;
}

interface Screen {
  route: {key: string};
  navigation: {
    getState: () => {index: number} | undefined;
    getParent: () => unknown;
  };
}

/**
 * Give this to a stack as `screenListeners`. A screen that opens over
 * another, or comes back when the one over it closes, gets the focus on
 * its title. The first screen of a tab doesn't as it opens: the focus
 * stays on the tab the student pressed.
 */
export const readTitleOnOpen = ({route, navigation}: Screen) => ({
  transitionEnd: ({data}: {data: {closing: boolean}}) => {
    if (data.closing) {
      return;
    }
    const withItsTab =
      !!navigation.getParent() &&
      !opened.has(route.key) &&
      navigation.getState()?.index === 0;
    opened.add(route.key);
    if (!withItsTab && !started.has(route.key)) {
      readFrom(titles.get(route.key));
    }
    started.delete(route.key);
  },
});
