import React from 'react';
import {
  Animated,
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
} from 'react-native';

import {useMotion} from '../../../hooks/useMotion';

/**
 * Scrolls the chat list to its end. Animated, it eases in over a message's
 * fade (motion.scrollEasing, duration.long); the scroll view can't take
 * its own curve, so the offset is stepped from here.
 *
 * The end comes from the content size the scroll view reports, not from
 * FlatList: FlatList works it out from the last message's height as last
 * measured, which on Android lags behind a reply that just grew (a code
 * block landing), and the list stopped short of it.
 */
export function useScrollToEnd(list: React.RefObject<FlatList<any> | null>) {
  const {duration, scrollEasing} = useMotion();
  const offset = React.useRef(0);
  const contentHeight = React.useRef(0);
  const listHeight = React.useRef(0);
  const progress = React.useRef(new Animated.Value(0)).current;
  const running = React.useRef<Animated.CompositeAnimation | null>(null);

  // Typed as an element, but it is the list's ScrollView.
  const scroller = () =>
    list.current?.getScrollResponder() as unknown as ScrollView | undefined;

  const stop = () => {
    const animation = running.current;
    running.current = null;
    animation?.stop();
    progress.removeAllListeners();
  };
  React.useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps

  const scrollToEnd = (animated = false) => {
    stop();
    if (!animated || !contentHeight.current) {
      scroller()?.scrollToEnd({animated: false});
      return;
    }
    const from = offset.current;
    const to = Math.max(0, contentHeight.current - listHeight.current);
    if (Math.abs(to - from) < 1) {
      return;
    }
    progress.setValue(0);
    progress.addListener(({value}) => {
      offset.current = from + (to - from) * value;
      scroller()?.scrollTo({y: offset.current, animated: false});
    });
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: duration.long,
      easing: scrollEasing,
      useNativeDriver: false,
    });
    running.current = animation;
    animation.start(() => {
      if (running.current === animation) {
        stop();
      }
    });
  };

  return {
    scrollToEnd,
    /** The student took over: the list goes where they put it. */
    stop,
    onContentSize: (_width: number, height: number) => {
      contentHeight.current = height;
    },
    onLayout: (event: LayoutChangeEvent) => {
      listHeight.current = event.nativeEvent.layout.height;
    },
    // While it runs, the events trail the offset set above.
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!running.current) {
        offset.current = event.nativeEvent.contentOffset.y;
      }
    },
  };
}
