import React from 'react';
import {Text} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import {Fade} from '../src/components/Fade';
import {useArriving} from '../src/modules/Chat/hooks/useArriving';

const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(n => n.props.children);

describe('Fade', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const render = (props: React.ComponentProps<typeof Fade>) => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Fade {...props} />);
    });
    return tree;
  };

  it('shows its children when visible and drops them after the fade out', () => {
    const tree = render({visible: false, children: <Text>Sem conexão</Text>});
    expect(texts(tree)).toEqual([]);

    act(() => tree.update(<Fade visible>{<Text>Sem conexão</Text>}</Fade>));
    expect(texts(tree)).toEqual(['Sem conexão']);

    act(() =>
      tree.update(<Fade visible={false}>{<Text>Sem conexão</Text>}</Fade>),
    );
    expect(texts(tree)).toEqual(['Sem conexão']);
    act(() => jest.runAllTimers());
    expect(texts(tree)).toEqual([]);
  });

  it('keeps showing what it showed last while it fades out', () => {
    const tree = render({
      visible: true,
      children: <Text>Explique de novo</Text>,
    });
    act(() => tree.update(<Fade visible={false}>{null}</Fade>));
    expect(texts(tree)).toEqual(['Explique de novo']);
  });

  it('goes at once without exit', () => {
    const tree = render({visible: true, children: <Text>Respondendo…</Text>});
    act(() =>
      tree.update(
        <Fade visible={false} exit={false}>
          {<Text>Respondendo…</Text>}
        </Fade>,
      ),
    );
    expect(texts(tree)).toEqual([]);
  });
});

describe('useArriving', () => {
  let arriving!: Set<string>;
  const Probe = ({messages}: {messages: {id: string}[]}) => {
    arriving = useArriving(messages);
    return null;
  };
  const ids = (...list: string[]) => list.map(id => ({id}));

  it('fades in only what arrives after the chat opens', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Probe messages={ids('greeting', 'a')} />);
    });
    expect(Array.from(arriving)).toEqual([]);

    act(() => tree.update(<Probe messages={ids('greeting', 'a', 'b')} />));
    expect(Array.from(arriving)).toEqual(['b']);

    // A pick adds the student's choice and the tutor's prompt together.
    act(() =>
      tree.update(<Probe messages={ids('greeting', 'a', 'b', 'c', 'd')} />),
    );
    expect(Array.from(arriving)).toEqual(['c', 'd']);

    // Re-renders without new messages fade nothing.
    act(() =>
      tree.update(<Probe messages={ids('greeting', 'a', 'b', 'c', 'd')} />),
    );
    expect(Array.from(arriving)).toEqual([]);
  });

  it('shows a replaced list at once', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Probe messages={ids('greeting')} />);
    });
    // Starting over, or opening a conversation from the history.
    act(() => tree.update(<Probe messages={ids('new-greeting')} />));
    expect(Array.from(arriving)).toEqual([]);
    act(() => tree.update(<Probe messages={ids('h1', 'h2', 'h3', 'h4')} />));
    expect(Array.from(arriving)).toEqual([]);
  });
});
