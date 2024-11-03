import type {ViewStyle} from 'react-native';
import type Animated from 'react-native-reanimated';

export type OctoWordAnimatedStyle = {
  position: string;
  top: number;
  left: number;
  zIndex: number;
  width: number;
  height: number;
  transform: [{translateX: number}, {translateY: number}] &
    ViewStyle['transform'];
};

export type OctoAnimatedStyleWorklet = (
  style: OctoWordAnimatedStyle & ViewStyle,
  isGestureActive: boolean,
) => Animated.AnimateStyle<ViewStyle | OctoWordAnimatedStyle>;

export type DropEvent = {
  index: number;
  destination: 'answered' | 'bank';
  position: number;
};

export type OnDropFunction = (event: DropEvent) => void;
