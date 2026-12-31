import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, Dimensions, Text} from 'react-native';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {ActivityType} from '../src/enums';
import {Activity} from '../src/models/course';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {CodeOrdering} from '../src/modules/Activity/pages/CodeOrderingPage';
import {fitBesideButtons} from '../src/modules/Activity/components/LineOrder';
import {AgentExplanation} from '../src/modules/Activity/components/AgentExplanation';
import {ResultPanel} from '../src/modules/Activity/components/ResultPanel';
import {
  buildCodeLines,
  orderForAnswer,
} from '../src/modules/Activity/utils/code-ordering';
import {spokenLine} from '../src/modules/Activity/utils/spoken-code';
import DefaultButton from '../src/components/DefaultButton';
import {registerFeedbackPlayer} from '../src/hooks/useFeedback';
import theme from '../src/styles/theme';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));

// The screen runs for real, with the course provider around it. Only the
// API is replaced: `server` answers like code-x-node-api.
type Tree = renderer.ReactTestRenderer;
type Reply = () => Promise<{data: unknown}>;

const ok =
  (data: unknown): Reply =>
  async () => ({data});
const fails: Reply = async () => {
  throw new Error('Network Error');
};

const LESSON_ID = '67184d967555eb9485db5714';

const activity = {
  id: 7,
  name: 'Lição',
  type: ActivityType.code_organization,
  referenceId: LESSON_ID,
  courseId: 1,
  enabled: true,
  finished: false,
} as Activity;

// The lesson of the design: the loop that shows 1, 2 and 3.
const ANSWER =
  'numero = 1\nwhile numero <= 3:\n    print(numero)\n    numero = numero + 1';
const ordering = {
  _id: LESSON_ID,
  template_name: 'code_organization',
  topic: 'Control Structures',
  question: 'Coloque as linhas em ordem para o programa mostrar 1, 2 e 3.',
  code_lines: [
    '    print(numero)',
    'numero = 1',
    '    numero = numero + 1',
    'while numero <= 3:',
  ],
  expected_output: '1\n2\n3',
};

const graded = (correct: boolean, more: object = {}) => ({
  ...more,
  id: 31,
  activityId: 7,
  userCourseId: 2,
  correct,
  finished: correct,
  progress: {
    accumulatedDiamonds: correct ? 10 : 0,
    accumulatedExpirience: correct ? 20 : 0,
    accumulatedTime: null,
    consecutiveDays: 1,
  },
});
const wrongOnce = (more: object = {}) =>
  graded(false, {wrongAnswers: 1, canSeeAnswer: false, ...more});
const wrongThrice = graded(false, {wrongAnswers: 3, canSeeAnswer: true});

const server = {
  lesson: ok(ordering),
  answer: ok(graded(true)),
  reveal: ok({activityId: LESSON_ID, correctAnswer: ANSWER, revealed: true}),
};

let post: jest.SpiedFunction<typeof api.post>;
let announce: jest.SpiedFunction<
  typeof AccessibilityInfo.announceForAccessibility
>;
let focus: jest.SpiedFunction<typeof AccessibilityInfo.sendAccessibilityEvent>;
const played: string[] = [];
let taps = 0;
const navigation = {goBack: jest.fn(), replace: jest.fn()};

beforeEach(() => {
  server.lesson = ok(ordering);
  server.answer = ok(graded(true));
  server.reveal = ok({
    activityId: LESSON_ID,
    correctAnswer: ANSWER,
    revealed: true,
  });
  jest
    .spyOn(api, 'get')
    .mockImplementation(((url: string) =>
      url === '/courses/active'
        ? ok({id: 1, name: 'Python', language: 'Python'})()
        : server.lesson()) as never);
  post = jest
    .spyOn(api, 'post')
    .mockImplementation(((url: string) =>
      url === '/user-activities/answer'
        ? server.reveal()
        : server.answer()) as never);
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {});
  focus = jest
    .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
    .mockImplementation(() => {});
  // React Native's own mock keeps its calls from one test to the next.
  focus.mockClear();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
  played.length = 0;
  taps = 0;
  registerFeedbackPlayer('haptics', event => {
    if (event === 'selected') {
      taps += 1;
    } else {
      played.push(event);
    }
  });
  navigation.goBack.mockClear();
  navigation.replace.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

const open = async () => {
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(
      <HomeProvider>
        <CodeOrdering
          route={{params: {activity}} as never}
          navigation={navigation as never}
        />
      </HomeProvider>,
    );
  });
  return tree;
};

const texts = (tree: Tree) =>
  tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .filter((child): child is string => typeof child === 'string');

// A Pressable passes its testID down to the views it renders, so only
// the outermost node of each counts.
const control = (tree: Tree, testID: string) =>
  tree.root.findAll(
    node =>
      node.props.testID === testID &&
      node.parent?.props.testID !== node.props.testID,
  )[0]!;
const press = (tree: Tree, testID: string) =>
  act(async () => control(tree, testID).props.onPress());
const up = (tree: Tree, position: number) =>
  press(tree, `lesson-line-${position}-up`);
const down = (tree: Tree, position: number) =>
  press(tree, `lesson-line-${position}-down`);
const arrow = (tree: Tree, position: number, direction: 'up' | 'down') =>
  control(tree, `lesson-line-${position}-${direction}`).props;

/** The code of each row, from the top, as it is written. */
const rows = (tree: Tree) =>
  tree.root
    .findAllByType(Text)
    .filter(node => /^lesson-line-\d+-code$/.test(node.props.testID ?? ''));
const code = (tree: Tree) => rows(tree).map(node => node.props.children);
const spoken = (tree: Tree) =>
  rows(tree).map(node => node.props.accessibilityLabel);
/** The positions of the rows that are marked, by border and ground. */
const marked = (tree: Tree) =>
  [1, 2, 3, 4].filter(position =>
    [control(tree, `lesson-line-${position}`).props.style]
      .flat(3)
      .some(style => style?.borderColor === theme.colors.primary),
  );

const mainButton = (tree: Tree) => {
  const buttons = tree.root.findAllByType(DefaultButton);
  return buttons[buttons.length - 1]!.props;
};
const send = (tree: Tree) => press(tree, 'lesson-send');
const sent = () =>
  post.mock.calls
    .filter(([url]) => url === '/user-activities')
    .map(([, body]) => (body as {response: string}).response);
const panels = (tree: Tree) =>
  tree.root.findAllByType(ResultPanel).map(node => node.props.kind);

/** From the order the lesson comes in to the right one, in three moves. */
const putInOrder = async (tree: Tree) => {
  await up(tree, 2);
  await up(tree, 4);
  await up(tree, 3);
};

describe('a code ordering lesson', () => {
  it('shows the lines as they came, numbered, with their indentation', async () => {
    const tree = await open();

    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        ordering.question,
        'Toque nas setas para subir ou descer cada linha.',
        'Sua resposta',
        'Voltar à ordem inicial',
      ]),
    );
    expect(code(tree)).toEqual([
      'print(numero)',
      'numero = 1',
      'numero = numero + 1',
      'while numero <= 3:',
    ]);
    // Indentation is room at the left of the line, not spaces that a
    // wrapped line would lose.
    const indents = rows(tree).map(
      node =>
        [node.props.style].flat(3).find(s => s?.paddingLeft >= 0).paddingLeft,
    );
    expect(indents[0]).toBeGreaterThan(0);
    expect(indents).toEqual([indents[0], 0, indents[0], 0]);
    expect(marked(tree)).toEqual([]);
    expect(mainButton(tree)).toMatchObject({
      title: 'Enviar resposta',
      disabled: false,
    });
    act(() => tree.unmount());
  });

  it('names every line and button for a screen reader', async () => {
    const tree = await open();

    expect(spoken(tree)).toEqual([
      'Linha 1 de 4: print numero, com recuo',
      'Linha 2 de 4: numero igual 1',
      'Linha 3 de 4: numero igual numero mais 1, com recuo',
      'Linha 4 de 4: while numero menor ou igual 3, dois pontos',
    ]);
    expect(arrow(tree, 2, 'up')).toMatchObject({
      accessibilityRole: 'button',
      accessibilityLabel: 'Subir a linha 2: numero igual 1',
    });
    expect(arrow(tree, 2, 'down').accessibilityLabel).toBe(
      'Descer a linha 2: numero igual 1',
    );
    // The number is in the line's name: it isn't read a second time.
    const number = tree.root
      .findAllByType(Text)
      .find(node => node.props.children === 1)!;
    expect(number.props.importantForAccessibility).toBe('no');
    act(() => tree.unmount());
  });

  it('keeps the first line from going up and the last from going down', async () => {
    const tree = await open();
    const off = (position: number, direction: 'up' | 'down') => {
      const props = arrow(tree, position, direction);
      expect(props.accessibilityState.disabled).toBe(props.disabled);
      return props.disabled;
    };

    expect([1, 2, 3, 4].map(position => off(position, 'up'))).toEqual([
      true,
      false,
      false,
      false,
    ]);
    expect([1, 2, 3, 4].map(position => off(position, 'down'))).toEqual([
      false,
      false,
      false,
      true,
    ]);
    // Every button is a 48 dp target.
    expect(
      [arrow(tree, 1, 'up').style({pressed: false})].flat(3)[0],
    ).toMatchObject({width: 48, height: 48});
    act(() => tree.unmount());
  });

  it('moves a line up and down, marks it and says where it went', async () => {
    const tree = await open();

    await up(tree, 2);
    expect(code(tree)).toEqual([
      'numero = 1',
      'print(numero)',
      'numero = numero + 1',
      'while numero <= 3:',
    ]);
    expect(marked(tree)).toEqual([1]);
    // Marked with words too, not only by colour.
    expect(texts(tree).filter(text => text === 'Linha movida')).toHaveLength(1);
    expect(announce).toHaveBeenLastCalledWith(
      'Linha movida para a posição 1 de 4.',
    );
    expect(spoken(tree)[0]).toBe('Linha 1 de 4: numero igual 1');

    await down(tree, 2);
    expect(code(tree)).toEqual([
      'numero = 1',
      'numero = numero + 1',
      'print(numero)',
      'while numero <= 3:',
    ]);
    expect(marked(tree)).toEqual([3]);
    expect(announce).toHaveBeenLastCalledWith(
      'Linha movida para a posição 3 de 4.',
    );
    // A light tap for each move, and no sound.
    expect(taps).toBe(2);
    expect(played).toEqual([]);
    act(() => tree.unmount());
  });

  it('keeps the rows in place and sends the focus after the line', async () => {
    const tree = await open();
    const pressed = () =>
      tree.root.findAll(
        node => node.props.testID === 'lesson-line-3-up' && !!node.instance,
      )[0]?.instance;
    const before = pressed();
    expect(before).toBeTruthy();
    // It went to the question when the lesson loaded.
    focus.mockClear();

    await up(tree, 3);

    // A row belongs to its place: the two rows traded their code, so the
    // button under the finger is the one that was there.
    // Compared here: a failure would print the two views whole.
    expect(pressed() === before).toBe(true);
    // The focus goes to the same button of the line, in its new row.
    expect(focus).toHaveBeenCalledTimes(1);
    const [focused, event] = focus.mock.calls[0]!;
    expect(event).toBe('focus');
    expect((focused as {props?: {testID?: string}}).props?.testID).toBe(
      'lesson-line-2-up',
    );
    expect(arrow(tree, 2, 'up').accessibilityLabel).toBe(
      'Subir a linha 2: numero igual numero mais 1, com recuo',
    );
    // Focus first, then the words: the new place isn't cut short.
    expect(focus.mock.invocationCallOrder[0]!).toBeLessThan(
      announce.mock.invocationCallOrder[
        announce.mock.invocationCallOrder.length - 1
      ]!,
    );
    act(() => tree.unmount());
  });

  it('goes back to the first order', async () => {
    const tree = await open();
    const reset = () => control(tree, 'lesson-reset').props;
    // Nothing to undo yet.
    expect(reset().disabled).toBe(true);
    expect(reset().accessibilityState).toEqual({disabled: true});

    await up(tree, 2);
    await up(tree, 4);
    expect(reset().disabled).toBe(false);
    await press(tree, 'lesson-reset');

    expect(code(tree)).toEqual([
      'print(numero)',
      'numero = 1',
      'numero = numero + 1',
      'while numero <= 3:',
    ]);
    expect(marked(tree)).toEqual([]);
    expect(texts(tree)).not.toContain('Linha movida');
    expect(announce).toHaveBeenLastCalledWith(
      'As linhas voltaram para a ordem inicial.',
    );
    expect(reset().disabled).toBe(true);
    act(() => tree.unmount());
  });

  it('sends the lines in the student order, indentation included', async () => {
    const tree = await open();
    await putInOrder(tree);
    await send(tree);

    expect(post).toHaveBeenCalledWith('/user-activities', {
      courseName: 'python',
      activityId: LESSON_ID,
      response: ANSWER,
    });
    expect(panels(tree)).toEqual(['correct']);
    expect(played).toEqual(['correct']);
    // Final: every line is marked and nothing moves any more.
    expect(marked(tree)).toEqual([1, 2, 3, 4]);
    expect(arrow(tree, 2, 'up').disabled).toBe(true);
    expect(arrow(tree, 2, 'down').disabled).toBe(true);
    expect(control(tree, 'lesson-reset').props.disabled).toBe(true);

    expect(mainButton(tree).title).toBe('Continuar');
    await act(async () => mainButton(tree).onPress());
    expect(navigation.replace).toHaveBeenCalledWith('Finish', {
      activity: expect.objectContaining({correct: true}),
    });
    act(() => tree.unmount());
  });

  it('can send the order the lesson came in', async () => {
    server.answer = ok(wrongOnce());
    const tree = await open();
    await send(tree);

    expect(sent()).toEqual([ordering.code_lines.join('\n')]);
    act(() => tree.unmount());
  });

  it('says a wrong order is not right yet, with the agent explanation', async () => {
    server.answer = ok(
      wrongOnce({
        explanation:
          'As linhas com recuo ficam dentro do while. Elas vêm depois dele.',
      }),
    );
    const tree = await open();
    await up(tree, 2);
    await send(tree);

    expect(panels(tree)).toEqual(['notYet']);
    expect(texts(tree)).toContain('Ainda não está certo.');
    expect(tree.root.findByType(AgentExplanation).props).toMatchObject({
      agent: 'fundamentals',
      text: 'As linhas com recuo ficam dentro do while. Elas vêm depois dele.',
    });
    expect(played).toEqual(['wrong']);
    // The order stays to be changed, and the mark of the last move goes.
    expect(code(tree)[0]).toBe('numero = 1');
    expect(marked(tree)).toEqual([]);

    // Moving a line takes the message away.
    await up(tree, 4);
    expect(panels(tree)).toEqual([]);
    expect(marked(tree)).toEqual([3]);
    act(() => tree.unmount());
  });

  it('keeps the order when the answer cannot be sent', async () => {
    server.answer = fails;
    const tree = await open();
    await up(tree, 2);
    await send(tree);

    expect(panels(tree)).toEqual(['sendFailed']);
    expect(code(tree)[0]).toBe('numero = 1');
    server.answer = ok(graded(true));
    await send(tree);
    expect(panels(tree)).toEqual(['correct']);
    act(() => tree.unmount());
  });

  it('puts the lines in the right order when the student asks, and locks them', async () => {
    server.answer = ok(wrongThrice);
    const tree = await open();
    await send(tree);
    await press(tree, 'lesson-see-answer');

    expect(code(tree)).toEqual([
      'numero = 1',
      'while numero <= 3:',
      'print(numero)',
      'numero = numero + 1',
    ]);
    expect(panels(tree)).toEqual(['shown']);
    // In the lines themselves, not written a second time in the message.
    expect(tree.root.findByType(ResultPanel).props.code).toBeUndefined();
    expect(marked(tree)).toEqual([1, 2, 3, 4]);
    for (const position of [1, 2, 3, 4]) {
      expect(arrow(tree, position, 'up').disabled).toBe(true);
      expect(arrow(tree, position, 'down').disabled).toBe(true);
    }
    expect(control(tree, 'lesson-reset').props.disabled).toBe(true);
    expect(announce).toHaveBeenLastCalledWith(
      'Esta é a resposta certa. Linha 1: numero igual 1. ' +
        'Linha 2: while numero menor ou igual 3, dois pontos. ' +
        'Linha 3: print numero, com recuo. ' +
        'Linha 4: numero igual numero mais 1, com recuo. ' +
        'Leia com calma e toque em Continuar.',
    );
    expect(played).toEqual(['wrong', 'answerShown']);

    // Nothing earned: back to the path, not to a result.
    await act(async () => mainButton(tree).onPress());
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(navigation.replace).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('shows an answer with two equal lines', async () => {
    const lines = ['print("oi")', 'for i in range(2):', 'print("oi")'];
    const answer = 'print("oi")\nfor i in range(2):\nprint("oi")';
    server.lesson = ok({...ordering, code_lines: lines});
    server.answer = ok(wrongThrice);
    // The API may end lines with \r or spaces: they don't count.
    server.reveal = ok({
      activityId: LESSON_ID,
      correctAnswer: 'print("oi")  \r\nfor i in range(2):\r\nprint("oi")\n',
      revealed: true,
    });
    const tree = await open();
    await down(tree, 1);
    expect(sent()).toEqual([]);
    await send(tree);
    expect(sent()).toEqual(['for i in range(2):\nprint("oi")\nprint("oi")']);
    await press(tree, 'lesson-see-answer');

    expect(code(tree)).toEqual(answer.split('\n'));
    expect(tree.root.findByType(ResultPanel).props.code).toBeUndefined();
    act(() => tree.unmount());
  });

  it('writes the answer in the message when the lines cannot build it', async () => {
    server.answer = ok(wrongThrice);
    server.reveal = ok({
      activityId: LESSON_ID,
      correctAnswer: 'numero = 1\nprint(numero)\n',
      revealed: true,
    });
    const tree = await open();
    await send(tree);
    await press(tree, 'lesson-see-answer');

    expect(tree.root.findByType(ResultPanel).props.code).toBe(
      'numero = 1\nprint(numero)',
    );
    // The lines stay as they were, locked, and aren't marked as right.
    expect(code(tree)[0]).toBe('print(numero)');
    expect(marked(tree)).toEqual([]);
    expect(arrow(tree, 2, 'up').disabled).toBe(true);
    act(() => tree.unmount());
  });

  it.each([
    ['no lines', {code_lines: undefined}],
    ['one line', {code_lines: ['print(1)']}],
    ['an empty line', {code_lines: ['a = 1', '  ']}],
    ['lines that are not text', {code_lines: [1, 2]}],
    ['another kind', {template_name: 'multiple_choice'}],
  ])('says the lesson is unavailable when it has %s', async (_name, broken) => {
    server.lesson = ok({...ordering, ...broken});
    const tree = await open();

    expect(texts(tree)).toContain(
      'Este tipo de lição ainda não está disponível no app.',
    );
    expect(mainButton(tree).title).toBe('Voltar para as lições');
    await act(async () => mainButton(tree).onPress());
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('puts the buttons under the code when a line does not fit beside them', async () => {
    const lines = buildCodeLines(ordering.code_lines);
    expect(fitBesideButtons(lines, 390, 1)).toBe(true);
    expect(fitBesideButtons(lines, 320, 1)).toBe(false);
    expect(fitBesideButtons(lines, 360, 2)).toBe(false);

    jest
      .spyOn(Dimensions, 'get')
      .mockReturnValue({width: 320, height: 640, scale: 2, fontScale: 1});
    const tree = await open();
    const direction = (position: number) =>
      [control(tree, `lesson-line-${position}`).props.style]
        .flat(3)
        .find(style => style?.flexDirection)?.flexDirection;
    // The row is a column: the code has its whole width and may wrap.
    expect(direction(1)).toBeUndefined();
    expect(rows(tree)[0]!.props.numberOfLines).toBeUndefined();
    // Still marked in words, beside the buttons.
    await up(tree, 2);
    expect(texts(tree)).toContain('Linha movida');
    expect(arrow(tree, 1, 'down').disabled).toBe(false);
    act(() => tree.unmount());
  });
});

describe('code as a screen reader says it', () => {
  it.each([
    ['numero = 1', 'numero igual 1'],
    ['while numero <= 3:', 'while numero menor ou igual 3, dois pontos'],
    ['print(numero)', 'print numero'],
    [
      'if a == b and c != 2:',
      'if a igual igual b and c diferente 2, dois pontos',
    ],
    [
      'lista[0] = x ** 2',
      'lista abre colchete 0 fecha colchete igual x dois asteriscos 2',
    ],
    ['print("a: b", fim)', 'print "a: b" vírgula fim'],
    ['média = total / 2', 'média igual total barra 2'],
  ])('%s', (line, said) => {
    expect(spokenLine(line)).toBe(said);
  });

  it('says how deep a line is', async () => {
    server.lesson = ok({
      ...ordering,
      code_lines: ['        total = 1', 'def f():', '    for i in x:'],
    });
    const tree = await open();
    expect(spoken(tree)).toEqual([
      'Linha 1 de 3: total igual 1, com 2 recuos',
      'Linha 2 de 3: def f, dois pontos',
      'Linha 3 de 3: for i in x, dois pontos, com recuo',
    ]);
    act(() => tree.unmount());
  });

  it('matches a shown answer line by line', () => {
    const lines = buildCodeLines(['b', 'a', 'a']);
    expect(orderForAnswer(lines, 'a\na\nb')).toEqual([1, 2, 0]);
    expect(orderForAnswer(lines, 'a\nb')).toBeNull();
    expect(orderForAnswer(lines, 'a\nb\nc')).toBeNull();
    // Indentation counts.
    expect(orderForAnswer(lines, 'a\n  a\nb')).toBeNull();
  });
});
