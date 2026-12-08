import React from 'react';
import Svg, {Circle, Rect} from 'react-native-svg';

import {TutorSubject} from '../../modules/Chat/models/chat';

/**
 * The topic agents' icons (Direction A of the avatar canvas): one flat shape
 * and colour per subject, each with the same small face, so students can
 * tell the agents apart at a glance. Logi stays the tutor's own face.
 */
const INK = '#081340';

export const AGENT_COLORS: Record<TutorSubject, string> = {
  fundamentals: '#7CC489',
  data_structures: '#6E9BEA',
  algorithms: '#EDB65E',
  recursion_dp: '#B39BEA',
};

const Eyes: React.FC<{y: number; r?: number}> = ({y, r = 4}) => (
  <>
    <Circle cx={26} cy={y} r={r} fill={INK} />
    <Circle cx={38} cy={y} r={r} fill={INK} />
  </>
);

const SHAPES: Record<TutorSubject, React.ReactNode> = {
  // A block: the basic building piece.
  fundamentals: (
    <>
      <Rect
        x={8}
        y={8}
        width={48}
        height={48}
        rx={14}
        fill={AGENT_COLORS.fundamentals}
      />
      <Eyes y={30} />
    </>
  ),
  // Two stacked blocks: a stack.
  data_structures: (
    <>
      <Rect
        x={8}
        y={32}
        width={48}
        height={24}
        rx={10}
        fill={AGENT_COLORS.data_structures}
      />
      <Rect x={12} y={8} width={40} height={28} rx={11} fill="#9DBCF2" />
      <Eyes y={21} />
    </>
  ),
  // A diamond: a decision step in a flowchart.
  algorithms: (
    <>
      <Rect
        x={14}
        y={14}
        width={36}
        height={36}
        rx={10}
        transform="rotate(45 32 32)"
        fill={AGENT_COLORS.algorithms}
      />
      <Eyes y={31} />
    </>
  ),
  // A circle inside a circle: a problem inside itself.
  recursion_dp: (
    <>
      <Circle cx={32} cy={32} r={26} fill={AGENT_COLORS.recursion_dp} />
      <Circle cx={32} cy={36} r={15} fill="#D3C4F5" />
      <Eyes y={34} r={3.5} />
    </>
  ),
};

interface Props {
  subject: TutorSubject;
  /** Width and height in dp. */
  size?: number;
  testID?: string;
}

/** Always decoration: the subject's name is written next to it. */
export const AgentIcon: React.FC<Props> = ({subject, size = 40, testID}) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    testID={testID}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants">
    {SHAPES[subject]}
  </Svg>
);

export default AgentIcon;
