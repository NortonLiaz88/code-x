import React from 'react';
import Svg, {Circle, Ellipse, Path, Rect} from 'react-native-svg';

import theme from '../../styles/theme';

/** The drawing's own size in dp; it keeps this shape when it shrinks. */
export const RESTING_LOGI_WIDTH = 240;
export const RESTING_LOGI_HEIGHT = 200;

// Greys between the theme's line and muted colours, only for this drawing.
const CODE_LINES = '#B4BCCD';
const OUTLINE = '#8A94AD';
const BODY = '#C3CAD9';

interface Props {
  /** Height in dp; the width follows. */
  height?: number;
  testID?: string;
}

/**
 * Logi at rest, eyes closed, in front of a few lines of code, all in soft
 * greys: the art for a screen that has nothing else to show, such as a
 * lesson that didn't load. Nothing moves. It is decoration, so screen
 * readers skip it: the words beside it say what happened.
 */
export const RestingLogi: React.FC<Props> = ({
  height = RESTING_LOGI_HEIGHT,
  testID,
}) => (
  <Svg
    width={(height * RESTING_LOGI_WIDTH) / RESTING_LOGI_HEIGHT}
    height={height}
    viewBox={`0 0 ${RESTING_LOGI_WIDTH} ${RESTING_LOGI_HEIGHT}`}
    fill="none"
    opacity={0.5}
    testID={testID}
    accessible={false}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants">
    {/* A screen with lines of code. */}
    <Rect
      x={18}
      y={24}
      width={204}
      height={136}
      rx={20}
      fill={theme.colors.line}
    />
    <Path
      d="M36 46h26M36 62h42M36 78h18M178 46h26M186 62h18M170 142h34M36 142h28"
      stroke={CODE_LINES}
      strokeWidth={6}
      strokeLinecap="round"
    />
    {/* The ground under Logi. */}
    <Ellipse cx={120} cy={182} rx={62} ry={7} fill={theme.colors.lineStrong} />
    {/* Antenna, body and face. */}
    <Path
      d="M120 48v12"
      stroke={OUTLINE}
      strokeWidth={4}
      strokeLinecap="round"
    />
    <Circle cx={120} cy={45} r={6} fill={OUTLINE} />
    <Path
      d="M120 60c32 0 52 23 52 55v29c0 15-11 26-26 26H94c-15 0-26-11-26-26v-29c0-32 20-55 52-55Z"
      fill={BODY}
      stroke={OUTLINE}
      strokeWidth={2}
    />
    <Rect
      x={83}
      y={94}
      width={74}
      height={54}
      rx={24}
      fill={theme.colors.ground}
    />
    {/* Closed eyes and a straight mouth. */}
    <Path
      d="M100 118h12M128 118h12"
      stroke={theme.colors.muted}
      strokeWidth={4}
      strokeLinecap="round"
    />
    <Path
      d="M114 134h12"
      stroke={theme.colors.muted}
      strokeWidth={3}
      strokeLinecap="round"
    />
  </Svg>
);

export default RestingLogi;
