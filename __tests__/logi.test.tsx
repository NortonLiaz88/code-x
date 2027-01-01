import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {describe, expect, it} from '@jest/globals';
import {Circle, Path, RadialGradient, Svg} from 'react-native-svg';

import {
  LOGI_EXPRESSIONS,
  LOGI_SIMPLE_MAX,
  Logi,
  LogiExpression,
} from '../src/components/Logi';
import {AgentIcon} from '../src/components/AgentIcon';
import {initialOf} from '../src/utils/initial';
import {TUTOR_SUBJECTS} from '../src/modules/Chat/models/chat';

const render = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

// The mouth is the last stroke-only path; the body is filled.
const mouthOf = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Path)
    .filter(p => p.props.fill === 'none' && p.props.strokeWidth === 2.5)
    .map(p => p.props.d);

describe('Logi', () => {
  it('draws a different face for every expression', () => {
    const faces = LOGI_EXPRESSIONS.map(expression => {
      const tree = render(<Logi size={96} expression={expression} />);
      const eyes = tree.root
        .findAllByType(Circle)
        .filter(c => c.props.fill === '#081340')
        .map(c => `${c.props.cx},${c.props.cy}`);
      const glad = tree.root
        .findAllByType(Path)
        .some(p => p.props.d === 'M44 65q5-6 10 0M66 65q5-6 10 0');
      return JSON.stringify({eyes, glad, mouth: mouthOf(tree)});
    });
    expect(new Set(faces).size).toBe(LOGI_EXPRESSIONS.length);
  });

  it('drops the antenna, mouth and gradient when small', () => {
    const tree = render(
      <Logi size={LOGI_SIMPLE_MAX} expression={'glad' as LogiExpression} />,
    );
    expect(mouthOf(tree)).toEqual([]);
    expect(tree.root.findAllByType(RadialGradient)).toHaveLength(0);
    // Only the two eyes are circles: no antenna tip.
    expect(tree.root.findAllByType(Circle)).toHaveLength(2);
  });

  it('keeps the full face above the small size', () => {
    const tree = render(<Logi size={LOGI_SIMPLE_MAX + 1} />);
    expect(mouthOf(tree)).toHaveLength(1);
    expect(tree.root.findAllByType(RadialGradient)).toHaveLength(1);
  });

  it('gives each Logi on screen its own gradient', () => {
    const tree = render(
      <>
        <Logi size={96} />
        <Logi size={96} />
      </>,
    );
    const ids = tree.root.findAllByType(RadialGradient).map(g => g.props.id);
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBe(ids[1]);
    expect(ids[0]).toMatch(/^[a-zA-Z0-9]+$/);
  });

  it('is an image with a name only when given a label', () => {
    const named = render(<Logi accessibilityLabel="Logi, o tutor do CodeXLogi" />);
    const svg = named.root.findByType(Svg);
    expect(svg.props.accessibilityRole).toBe('image');
    expect(svg.props.accessibilityLabel).toBe('Logi, o tutor do CodeXLogi');

    const plain = render(<Logi />);
    const hidden = plain.root.findByType(Svg);
    expect(hidden.props.accessibilityLabel).toBeUndefined();
    expect(hidden.props.importantForAccessibility).toBe('no-hide-descendants');
  });
});

describe('AgentIcon', () => {
  it('draws a different shape for every subject', () => {
    const shapes = TUTOR_SUBJECTS.map(subject =>
      JSON.stringify(render(<AgentIcon subject={subject} />).toJSON()),
    );
    expect(new Set(shapes).size).toBe(TUTOR_SUBJECTS.length);
  });

  it('stays hidden from screen readers', () => {
    const svg = render(<AgentIcon subject="algorithms" />).root.findByType(Svg);
    expect(svg.props.importantForAccessibility).toBe('no-hide-descendants');
  });
});

describe('initialOf', () => {
  it('is the first letter of the username, upper case', () => {
    expect(initialOf('student')).toBe('S');
    expect(initialOf('  élida')).toBe('É');
    expect(initialOf('')).toBe('');
    expect(initialOf(undefined)).toBe('');
  });
});
