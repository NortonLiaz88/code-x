import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Modal, Share, Text} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import {CodeBlock} from '../src/modules/Chat/components/CodeBlock';
import {RichText} from '../src/modules/Chat/components/RichText';
import {codeLanguage} from '../src/modules/Chat/components/CodeBlock/languages';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 24, left: 0, right: 0}),
}));

const CODE = 'x = 5\nprint(x)';

describe('CodeBlock', () => {
  let tree: renderer.ReactTestRenderer;
  const press = (label: string) =>
    act(() =>
      tree.root
        .findAll(
          n =>
            n.props.accessibilityLabel === label &&
            typeof n.props.onPress === 'function',
        )[0]
        .props.onPress(),
    );
  const texts = () =>
    tree.root.findAllByType(Text).map(n => n.props.children);

  beforeEach(() => {
    jest.useFakeTimers();
    (Clipboard.setString as jest.Mock).mockClear();
    act(() => {
      tree = renderer.create(<CodeBlock code={CODE} language="python" />);
    });
  });
  afterEach(() => {
    act(() => tree.unmount());
    jest.useRealTimers();
  });

  it('shows the language and the code', () => {
    expect(texts()).toEqual(expect.arrayContaining(['Python', CODE]));
  });

  it('copies the whole sample and says so for a moment', () => {
    press('Copiar');
    expect(Clipboard.setString).toHaveBeenCalledWith(CODE);
    expect(texts()).toContain('Copiado');
    act(() => jest.advanceTimersByTime(2000));
    expect(texts()).not.toContain('Copiado');
  });

  it('shares the code when the app was built without the clipboard', () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({} as any);
    (Clipboard.setString as jest.Mock).mockImplementationOnce(() => {
      throw new Error("'RNCClipboard' could not be found");
    });
    press('Copiar');
    expect(share).toHaveBeenCalledWith({message: CODE});
    expect(texts()).not.toContain('Copiado');
    share.mockRestore();
  });

  it('opens the sheet from the bottom', () => {
    const modal = () => tree.root.findByType(Modal).props;
    expect(modal().visible).toBe(false);
    press('Abrir');
    expect(modal().visible).toBe(true);
    expect(modal().animationType).toBe('slide');
    act(() => modal().onRequestClose());
    expect(modal().visible).toBe(false);
  });
});

describe('RichText code fences', () => {
  it('renders a fence as a CodeBlock with its language', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RichText text={'Veja:\n\n```python\nprint(1)\n```'} />,
      );
    });
    const block = tree.root.findByType(CodeBlock).props;
    expect(block).toEqual({code: 'print(1)', language: 'python'});
    act(() => tree.unmount());
  });
});

describe('codeLanguage', () => {
  it('names the language and finds its logo from the fence tag', () => {
    expect(codeLanguage('python')).toMatchObject({name: 'Python'});
    expect(codeLanguage('py')?.Icon).toBe(codeLanguage('python')?.Icon);
    expect(codeLanguage('C')).toMatchObject({name: 'C'});
    expect(codeLanguage('c++')).toMatchObject({name: 'C++'});
    expect(codeLanguage('c')?.Icon).toBeDefined();
  });

  it('keeps an unknown tag as the name, without a logo', () => {
    expect(codeLanguage('elixir')).toEqual({name: 'elixir'});
    expect(codeLanguage('')).toBeUndefined();
    expect(codeLanguage(undefined)).toBeUndefined();
  });
});
