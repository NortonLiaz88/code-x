import React, {useId} from 'react';
import Svg, {
  Circle,
  Defs,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

/**
 * Logi, the CodeX tutor (Direction B of the avatar canvas). Only the eyes
 * and the mouth change between expressions, and nothing moves, so the face
 * stays calm and predictable.
 */
export type LogiExpression = 'calm' | 'thinking' | 'glad' | 'sorry';

export const LOGI_EXPRESSIONS: LogiExpression[] = [
  'calm',
  'thinking',
  'glad',
  'sorry',
];

/** At this size and below the antenna and mouth drop out and the eyes grow. */
export const LOGI_SIMPLE_MAX = 36;

const INK = '#081340';
const BODY_LIGHT = '#EAF6EC';
const BODY_DARK = '#A8D7B1';
const BODY_FLAT = '#8CCB98';
const ANTENNA = '#5FA86B';
const FACE = '#F8FCF8';

const BODY =
  'M60 16c26 0 42 19 42 45v24c0 12-9 21-21 21H39c-12 0-21-9-21-21V61c0-26 16-45 42-45Z';

interface Props {
  /** Width and height in dp. */
  size?: number;
  expression?: LogiExpression;
  /**
   * What a screen reader says. Leave it out where Logi is decoration next
   * to text that already says who is talking.
   */
  accessibilityLabel?: string;
  testID?: string;
}

const Eyes: React.FC<{expression: LogiExpression; simple: boolean}> = ({
  expression,
  simple,
}) => {
  if (simple) {
    // Big dots read at 24 to 36 dp, where an arc or a shifted gaze does not.
    const r = 6.5;
    return (
      <>
        <Circle cx={49} cy={64} r={r} fill={INK} />
        <Circle cx={71} cy={64} r={r} fill={INK} />
      </>
    );
  }
  switch (expression) {
    case 'glad':
      return (
        <Path
          d="M44 65q5-6 10 0M66 65q5-6 10 0"
          stroke={INK}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      );
    case 'thinking':
      return (
        <>
          <Circle cx={52} cy={60} r={4.5} fill={INK} />
          <Circle cx={74} cy={60} r={4.5} fill={INK} />
        </>
      );
    case 'sorry':
      return (
        <>
          <Circle cx={49} cy={66} r={4.5} fill={INK} />
          <Circle cx={71} cy={66} r={4.5} fill={INK} />
        </>
      );
    default:
      return (
        <>
          <Circle cx={49} cy={64} r={4.5} fill={INK} />
          <Circle cx={71} cy={64} r={4.5} fill={INK} />
        </>
      );
  }
};

const MOUTHS: Record<LogiExpression, string> = {
  calm: 'M55 75q5 4 10 0',
  thinking: 'M56 76h9',
  glad: 'M53 74q7 6 14 0',
  sorry: 'M55 77q5-3 10 0',
};

export const Logi: React.FC<Props> = ({
  size = 48,
  expression = 'calm',
  accessibilityLabel,
  testID,
}) => {
  // Each Logi on screen needs its own gradient id.
  const gradient = `logi${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const simple = size <= LOGI_SIMPLE_MAX;
  const label = accessibilityLabel
    ? {
        accessible: true,
        accessibilityRole: 'image' as const,
        accessibilityLabel,
      }
    : {
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants' as const,
      };

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      testID={testID}
      {...label}>
      {!simple && (
        <Defs>
          <RadialGradient id={gradient} cx="38%" cy="30%" r="75%">
            <Stop offset="0" stopColor={BODY_LIGHT} />
            <Stop offset="1" stopColor={BODY_DARK} />
          </RadialGradient>
        </Defs>
      )}
      {!simple && (
        <>
          <Path
            d="M60 8v8"
            stroke={ANTENNA}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Circle cx={60} cy={7} r={5} fill={ANTENNA} />
        </>
      )}
      <Path
        d={BODY}
        fill={simple ? BODY_FLAT : `url(#${gradient})`}
        // A soft edge, the same as the app icon's, so Logi stays clear on
        // white.
        stroke={simple ? undefined : BODY_FLAT}
        strokeWidth={simple ? undefined : 1.5}
      />
      <Rect x={30} y={44} width={60} height={44} rx={20} fill={FACE} />
      <Eyes expression={expression} simple={simple} />
      {!simple && (
        <Path
          d={MOUTHS[expression]}
          stroke={INK}
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="none"
        />
      )}
    </Svg>
  );
};

export default Logi;
