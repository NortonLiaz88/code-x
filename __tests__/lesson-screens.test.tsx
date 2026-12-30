import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, Animated, ScrollView, Text} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {ActivityType} from '../src/enums';
import {Activity} from '../src/models/course';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {MultipleChoice} from '../src/modules/Activity/pages/MultipleChoicePage';
import {CodeCompletion} from '../src/modules/Activity/pages/CodeCompletionPage';
import {LessonUnavailablePage} from '../src/modules/Activity/pages/LessonUnavailablePage';
import {LessonCode} from '../src/modules/Activity/components/LessonCode';
import {ResultPanel} from '../src/modules/Activity/components/ResultPanel';
import DefaultButton from '../src/components/DefaultButton';
import {AppHeader} from '../src/components/AppHeader';
import {Pulse} from '../src/components/Pulse';
import {HomeStackParamList} from '../src/routes/home.stack.routes';
import {registerFeedbackPlayer} from '../src/hooks/useFeedback';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));

// The screens run for real, with the course provider around them. Only the
// API is replaced: `server` answers GET and POST like code-x-node-api.
type Tree = renderer.ReactTestRenderer;
type Reply = () => Promise<{data: unknown}>;

const ok =
  (data: unknown): Reply =>
  async () => ({data});
const fails: Reply = async () => {
  throw new Error('Network Error');
};

const LESSON_ID = '67184d967555eb9485db5714';

const activity = (type: ActivityType): Activity =>
  ({
    id: 7,
    name: 'Lição',
    type,
    referenceId: LESSON_ID,
    courseId: 1,
    enabled: true,
    finished: false,
  } as Activity);

const multipleChoice = {
  _id: LESSON_ID,
  template_name: 'multiple_choice',
  topic: 'Variables and Data Types',
  question: 'O que este código mostra na tela?',
  code: '```python\nx = 2\nprint(x * 3)\n```',
  alternatives: {a: '5', b: '6', c: '23', d: 'x * 3'},
};

// From activity.json: the answer needs "hora" twice.
const codeCompletion = {
  _id: LESSON_ID,
  template_name: 'code_completion_exercise',
  topic: 'Control Structures',
  question: 'Complete o código para dizer bom dia de manhã.',
  code: '```\nhora = 9\nif ----:\n  print("Bom dia!")\n```',
  alternatives: {
    a: 'hora >= 6 and hora < 12',
    b: 'hora > 12',
    c: 'hora == 6',
    d: 'hora < 6 or hora > 12',
  },
};

const graded = (correct: boolean) => ({
  id: 31,
  activityId: 7,
  userCourseId: 2,
  correct,
  finished: correct,
  // The API sends the answer even when the student got it wrong.
  correctAnswer: 'SEGREDO',
  progress: {
    accumulatedDiamonds: correct ? 5 : 0,
    accumulatedExpirience: correct ? 10 : 0,
    accumulatedTime: 0,
    consecutiveDays: 1,
  },
});

const server = {
  course: ok({id: 1, name: 'Python', language: 'Python', activities: []}),
  lesson: ok(multipleChoice),
  answer: ok(graded(true)),
};

let get: jest.SpiedFunction<typeof api.get>;
let post: jest.SpiedFunction<typeof api.post>;
let announce: jest.SpiedFunction<
  typeof AccessibilityInfo.announceForAccessibility
>;
const played: string[] = [];
const navigation = {goBack: jest.fn(), replace: jest.fn()};

beforeEach(() => {
  server.course = ok({id: 1, name: 'Python', language: 'Python'});
  server.lesson = ok(multipleChoice);
  server.answer = ok(graded(true));
  get = jest
    .spyOn(api, 'get')
    .mockImplementation(((url: string) =>
      url === '/courses/active' ? server.course() : server.lesson()) as never);
  post = jest
    .spyOn(api, 'post')
    .mockImplementation((() => server.answer()) as never);
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {});
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
  played.length = 0;
  registerFeedbackPlayer('sound', event => played.push(event));
  navigation.goBack.mockClear();
  navigation.replace.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

const SCREENS = {
  [ActivityType.multiple_choice]: MultipleChoice,
  [ActivityType.code_completion_exercise]: CodeCompletion,
  [ActivityType.code_organization]: LessonUnavailablePage,
};

/** Opens a lesson screen and waits for its first load to settle. */
const open = async (type: ActivityType) => {
  const Screen = SCREENS[type] as React.ComponentType<any>;
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(
      <HomeProvider>
        <Screen
          route={{params: {activity: activity(type)}}}
          navigation={navigation}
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

/**
 * The controls whose testID matches, in the order they are on screen. A
 * Pressable passes its testID down to the views it renders, so only the
 * outermost node of each counts.
 */
const controls = (tree: Tree, testID: RegExp) =>
  tree.root.findAll(
    node =>
      testID.test(node.props.testID ?? '') &&
      node.parent?.props.testID !== node.props.testID,
  );
const control = (tree: Tree, testID: string) =>
  controls(tree, new RegExp(`^${testID}$`))[0]!;
const press = (tree: Tree, testID: string) =>
  act(async () => control(tree, testID).props.onPress());

const mainButton = (tree: Tree) => {
  const buttons = tree.root.findAllByType(DefaultButton);
  return buttons[buttons.length - 1]!.props;
};
const pressMain = (tree: Tree) => act(async () => mainButton(tree).onPress());

const panel = (tree: Tree) => tree.root.findAllByType(ResultPanel)[0]?.props;

const BANK = /^lesson-word-\d+$/;
const PLACED = /^lesson-placed-\d+$/;

/** The free words of the bank with this text. */
const bankIds = (tree: Tree, word: string) =>
  controls(tree, BANK)
    .filter(
      node =>
        !node.props.disabled && node.findByType(Text).props.children === word,
    )
    .map(node => node.props.testID as string);

const place = async (tree: Tree, ...words: string[]) => {
  for (const word of words) {
    await press(tree, bankIds(tree, word)[0]!);
  }
};
const answerWords = (tree: Tree) =>
  controls(tree, PLACED).map(node => node.findByType(Text).props.children);

/** Builds an answer on either screen: a wrong one, or the right one. */
const answer = {
  [ActivityType.multiple_choice]: {
    right: (tree: Tree) => press(tree, 'lesson-option-b'),
    wrong: (tree: Tree) => press(tree, 'lesson-option-a'),
    rightResponse: '6',
    wrongResponse: '5',
  },
  [ActivityType.code_completion_exercise]: {
    right: async (tree: Tree) => {
      if (answerWords(tree).length) {
        await press(tree, 'lesson-clear');
      }
      await place(tree, 'hora', '>=', '6', 'and', 'hora', '<', '12');
    },
    wrong: (tree: Tree) => place(tree, 'hora', '>', '12'),
    rightResponse: 'hora >= 6 and hora < 12',
    wrongResponse: 'hora > 12',
  },
};

type Kind =
  | ActivityType.multiple_choice
  | ActivityType.code_completion_exercise;
const KINDS: [string, Kind, {question: string}][] = [
  ['multiple choice', ActivityType.multiple_choice, multipleChoice],
  ['code completion', ActivityType.code_completion_exercise, codeCompletion],
];

describe.each(KINDS)('%s lesson', (_name, type, lesson) => {
  beforeEach(() => {
    server.lesson = ok(lesson);
  });

  it('says it is loading, then shows the lesson', async () => {
    let arrive!: (value: {data: unknown}) => void;
    server.lesson = () => new Promise(resolve => (arrive = resolve));
    const tree = await open(type);

    expect(texts(tree)).toContain('Carregando a lição…');
    expect(tree.root.findAllByType(Pulse)).toHaveLength(1);
    expect(tree.root.findAllByType(DefaultButton)).toHaveLength(0);

    await act(async () => arrive({data: lesson}));

    expect(texts(tree)).not.toContain('Carregando a lição…');
    expect(texts(tree)).toContain(lesson.question);
    expect(get).toHaveBeenCalledWith(`/activities/python/${LESSON_ID}`);
    // Once, although the course arrived after the screen opened.
    expect(get).toHaveBeenCalledTimes(2);
    act(() => tree.unmount());
  });

  it('says in words when the lesson fails to load, and loads on retry', async () => {
    server.lesson = fails;
    const tree = await open(type);

    expect(texts(tree)).toContain('Não foi possível carregar a lição.');
    expect(announce).toHaveBeenCalledWith('Não foi possível carregar a lição.');
    expect(mainButton(tree).title).toBe('Tentar de novo');

    server.lesson = ok(lesson);
    await pressMain(tree);

    expect(texts(tree)).not.toContain('Não foi possível carregar a lição.');
    expect(texts(tree)).toContain(lesson.question);
    expect(mainButton(tree).title).toBe('Enviar resposta');
    act(() => tree.unmount());
  });

  it('also offers to try again when the course cannot be loaded', async () => {
    server.course = fails;
    const tree = await open(type);
    expect(texts(tree)).toContain('Não foi possível carregar a lição.');

    server.course = ok({id: 1, language: 'Python'});
    await pressMain(tree);
    expect(texts(tree)).toContain(lesson.question);
    act(() => tree.unmount());
  });

  it('keeps Send off until there is an answer', async () => {
    const tree = await open(type);
    expect(mainButton(tree)).toMatchObject({
      title: 'Enviar resposta',
      disabled: true,
    });

    await answer[type].wrong(tree);
    expect(mainButton(tree).disabled).toBe(false);
    act(() => tree.unmount());
  });

  it('accepts a right answer and goes on to the result', async () => {
    const tree = await open(type);
    await answer[type].right(tree);
    await pressMain(tree);

    expect(post).toHaveBeenCalledWith('/user-activities', {
      courseName: 'python',
      activityId: LESSON_ID,
      response: answer[type].rightResponse,
    });
    expect(panel(tree)).toMatchObject({
      kind: 'correct',
      title: 'Resposta certa.',
    });
    expect(announce).toHaveBeenLastCalledWith(
      'Resposta certa. Toque em Continuar.',
    );
    expect(played).toEqual(['correct']);
    expect(mainButton(tree).title).toBe('Continuar');

    // Twice: the result opens once, in place of the lesson.
    await pressMain(tree);
    await pressMain(tree);
    expect(navigation.replace).toHaveBeenCalledTimes(1);
    const [screen, params] = navigation.replace.mock.calls[0] as [string, any];
    expect(screen).toBe('Finish');
    expect(params.activity.progress.accumulatedDiamonds).toBe(5);
    expect(params.activity).not.toHaveProperty('correctAnswer');
    act(() => tree.unmount());
  });

  it('stays calm after a wrong answer and lets the student try again', async () => {
    server.answer = ok(graded(false));
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);

    expect(post).toHaveBeenLastCalledWith(
      '/user-activities',
      expect.objectContaining({response: answer[type].wrongResponse}),
    );
    expect(panel(tree)).toEqual({
      kind: 'notYet',
      title: 'Ainda não está certo.',
      body: 'Você pode mudar sua resposta e enviar de novo. Tentar de novo não tira pontos.',
      hint: undefined,
    });
    expect(announce).toHaveBeenLastCalledWith(
      expect.stringContaining('Ainda não está certo.'),
    );
    expect(played).toEqual(['wrong']);
    // Never the right answer, and never a word of blame.
    const shown = texts(tree).join(' ');
    expect(shown).not.toContain('SEGREDO');
    expect(shown).not.toMatch(/errad|incorret/i);
    // Still on the lesson, with Send ready.
    expect(navigation.replace).not.toHaveBeenCalled();
    expect(mainButton(tree)).toMatchObject({
      title: 'Enviar resposta',
      disabled: false,
      loading: false,
    });

    // Changing the answer clears the message about the old one.
    server.answer = ok(graded(true));
    await answer[type].right(tree);
    expect(panel(tree)).toBeUndefined();
    await pressMain(tree);

    expect(post).toHaveBeenCalledTimes(2);
    expect(panel(tree)?.kind).toBe('correct');
    act(() => tree.unmount());
  });

  it('shows the hint of the lesson after a wrong answer', async () => {
    server.lesson = ok({...lesson, hint: 'Leia a linha 2 de novo.'});
    server.answer = ok(graded(false));
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);

    expect(panel(tree)?.hint).toBe('Dica: Leia a linha 2 de novo.');
    expect(texts(tree)).toContain('Dica: Leia a linha 2 de novo.');
    expect(announce).toHaveBeenLastCalledWith(
      expect.stringContaining('Dica: Leia a linha 2 de novo.'),
    );
    act(() => tree.unmount());
  });

  it('gives the button back when sending fails, with the answer kept', async () => {
    server.answer = fails;
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);

    expect(panel(tree)).toMatchObject({kind: 'sendFailed'});
    expect(texts(tree).join(' ')).toContain(
      'Não foi possível enviar sua resposta.',
    );
    expect(announce).toHaveBeenLastCalledWith(
      expect.stringContaining('Não foi possível enviar sua resposta.'),
    );
    expect(mainButton(tree)).toMatchObject({
      title: 'Enviar resposta',
      disabled: false,
      loading: false,
    });
    expect(played).toEqual([]);

    // The same answer goes out again without choosing it again.
    server.answer = ok(graded(false));
    await pressMain(tree);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenLastCalledWith(
      '/user-activities',
      expect.objectContaining({response: answer[type].wrongResponse}),
    );
    expect(panel(tree)?.kind).toBe('notYet');
    act(() => tree.unmount());
  });

  it('sends once on a double tap, and locks the answer meanwhile', async () => {
    let grade!: (value: {data: unknown}) => void;
    server.answer = () => new Promise(resolve => (grade = resolve));
    const tree = await open(type);
    await answer[type].right(tree);

    await act(async () => {
      mainButton(tree).onPress();
      mainButton(tree).onPress();
    });
    await pressMain(tree);

    expect(post).toHaveBeenCalledTimes(1);
    expect(mainButton(tree).loading).toBe(true);
    const first =
      type === ActivityType.multiple_choice
        ? control(tree, 'lesson-option-a')
        : controls(tree, PLACED)[0]!;
    expect(first.props.accessibilityState.disabled).toBe(true);

    await act(async () => grade({data: graded(true)}));
    expect(mainButton(tree).title).toBe('Continuar');
    act(() => tree.unmount());
  });

  it('goes back from the header', async () => {
    const tree = await open(type);
    const header = tree.root.findByType(AppHeader).props;
    expect(header.title).toBe('Lição');
    expect(header.subtitle).toBe(
      type === ActivityType.multiple_choice
        ? 'Variáveis e Tipos de Dados'
        : 'Estruturas de Controle',
    );
    act(() => header.onBack());
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it.each([
    ['scrolls down to the result', false],
    ['jumps down to the result with Reduce motion on', true],
  ])('%s', async (_title, reduced) => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(reduced);
    const tree = await open(type);
    // The column that scrolls; the code has a sideways one of its own.
    const column = tree.root
      .findAllByType(ScrollView)
      .find(node => node.props.onContentSizeChange)!;
    const scrollToEnd = column.instance.scrollToEnd as jest.Mock;
    scrollToEnd.mockClear();
    const laidOut = () => act(() => column.props.onContentSizeChange());

    // Choosing an answer changes the content too, and must not scroll.
    await answer[type].right(tree);
    laidOut();
    expect(scrollToEnd).not.toHaveBeenCalled();

    await pressMain(tree);
    laidOut();
    laidOut();
    expect(scrollToEnd).toHaveBeenCalledTimes(1);
    expect(scrollToEnd).toHaveBeenCalledWith({animated: !reduced});
    act(() => tree.unmount());
  });

  it.each([
    ['fades the result in', false, 200],
    ['shows the result at once with Reduce motion on', true, 0],
  ])('%s', async (_title, reduced, duration) => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(reduced);
    const timing = jest.spyOn(Animated, 'timing');
    const tree = await open(type);
    await answer[type].right(tree);
    timing.mockClear();
    await pressMain(tree);

    expect(panel(tree)?.kind).toBe('correct');
    const durations = timing.mock.calls.map(([, config]) => config.duration);
    expect(durations).toContain(duration);
    if (reduced) {
      expect(durations).not.toContain(200);
    }
    act(() => tree.unmount());
  });
});

describe('multiple choice lesson', () => {
  it('shows the code and the options as radio buttons', async () => {
    const tree = await open(ActivityType.multiple_choice);

    const code = tree.root.findByType(LessonCode).props.code;
    expect(code).toBe('x = 2\nprint(x * 3)');
    expect(texts(tree)).toContain('Escolha uma opção.');

    expect(
      tree.root.findAll(node => node.props.accessibilityRole === 'radiogroup'),
    ).not.toHaveLength(0);
    const options = ['a', 'b', 'c', 'd'].map(
      key => control(tree, `lesson-option-${key}`).props,
    );
    expect(options.map(option => option.accessibilityLabel)).toEqual([
      '5',
      '6',
      '23',
      'x * 3',
    ]);
    options.forEach(option => {
      expect(option.accessibilityRole).toBe('radio');
      expect(option.accessibilityState).toEqual({
        checked: false,
        disabled: false,
      });
    });
    act(() => tree.unmount());
  });

  it('marks the chosen option, one at a time', async () => {
    const tree = await open(ActivityType.multiple_choice);
    const checked = () =>
      ['a', 'b', 'c', 'd'].filter(
        key =>
          control(tree, `lesson-option-${key}`).props.accessibilityState
            .checked,
      );

    await press(tree, 'lesson-option-c');
    expect(checked()).toEqual(['c']);
    await press(tree, 'lesson-option-b');
    expect(checked()).toEqual(['b']);
    act(() => tree.unmount());
  });

  it('keeps the choice after a wrong answer and locks it after a right one', async () => {
    server.answer = ok(graded(false));
    const tree = await open(ActivityType.multiple_choice);
    const state = (key: string) =>
      control(tree, `lesson-option-${key}`).props.accessibilityState;

    await press(tree, 'lesson-option-a');
    await pressMain(tree);
    expect(state('a')).toEqual({checked: true, disabled: false});

    server.answer = ok(graded(true));
    await press(tree, 'lesson-option-b');
    await pressMain(tree);
    expect(state('b')).toEqual({checked: true, disabled: true});
    expect(state('a')).toEqual({checked: false, disabled: true});
    act(() => tree.unmount());
  });

  it('sends the whole text of an option that is a piece of code', async () => {
    server.lesson = ok({
      ...multipleChoice,
      alternatives: {a: 'def f():\n    return 1', b: 'def f():\n    return 2'},
    });
    const tree = await open(ActivityType.multiple_choice);
    await press(tree, 'lesson-option-b');
    await pressMain(tree);

    expect(post).toHaveBeenCalledWith(
      '/user-activities',
      expect.objectContaining({response: 'def f():\n    return 2'}),
    );
    act(() => tree.unmount());
  });

  it('opens a lesson that has no code', async () => {
    server.lesson = ok({...multipleChoice, code: undefined});
    const tree = await open(ActivityType.multiple_choice);
    expect(tree.root.findAllByType(LessonCode)).toHaveLength(0);
    expect(texts(tree)).toContain(multipleChoice.question);
    act(() => tree.unmount());
  });
});

describe('code completion lesson', () => {
  const type = ActivityType.code_completion_exercise;
  beforeEach(() => {
    server.lesson = ok(codeCompletion);
  });

  it('reads the gap in the code as words', async () => {
    const tree = await open(type);
    const code = tree.root.findAll(
      node => node.props.testID === 'lesson-code',
    )[0]!;
    expect(code.props.accessibilityLabel).toBe(
      'Código da lição. hora = 9\nif  espaço para completar :\n  print("Bom dia!")',
    );
    expect(texts(tree)).toContain(
      'Toque nas palavras, em ordem, para completar o código.',
    );
    act(() => tree.unmount());
  });

  it('has a word for each copy an alternative needs', async () => {
    const tree = await open(type);
    expect(bankIds(tree, 'hora')).toHaveLength(2);
    expect(bankIds(tree, '6')).toHaveLength(1);
    expect(bankIds(tree, 'and')).toHaveLength(1);
    act(() => tree.unmount());
  });

  it('puts a tapped word at the end of the answer and takes it back on a tap', async () => {
    const tree = await open(type);
    expect(answerWords(tree)).toEqual([]);
    expect(texts(tree)).toContain('Nenhuma palavra ainda.');

    await place(tree, 'hora', '<', '12');
    expect(answerWords(tree)).toEqual(['hora', '<', '12']);
    expect(announce).toHaveBeenLastCalledWith(
      '12 entrou na resposta. Resposta: hora menor que 12',
    );

    // The middle word goes back; the others keep their order.
    const middle = controls(tree, PLACED)[1]!;
    await act(async () => middle.props.onPress());
    expect(answerWords(tree)).toEqual(['hora', '12']);
    expect(announce).toHaveBeenLastCalledWith(
      'menor que saiu da resposta. Resposta: hora 12',
    );
    expect(bankIds(tree, '<')).toHaveLength(1);

    await press(tree, 'lesson-clear');
    expect(answerWords(tree)).toEqual([]);
    expect(announce).toHaveBeenLastCalledWith('A resposta está vazia.');
    expect(mainButton(tree).disabled).toBe(true);
    act(() => tree.unmount());
  });

  it('names every word, its place and its state for a screen reader', async () => {
    const tree = await open(type);
    const [first] = bankIds(tree, 'hora');
    expect(control(tree, first!).props).toMatchObject({
      accessibilityRole: 'button',
      accessibilityLabel: 'hora',
      accessibilityHint: 'Coloca esta palavra na resposta.',
      accessibilityState: {disabled: false},
    });
    expect(
      control(tree, bankIds(tree, '>=')[0]!).props.accessibilityLabel,
    ).toBe('maior ou igual');
    expect(control(tree, 'lesson-clear').props.accessibilityState).toEqual({
      disabled: true,
    });

    await place(tree, 'hora', '>=');

    // The used word stays where it was, switched off and saying why.
    expect(control(tree, first!).props).toMatchObject({
      accessibilityLabel: 'hora, já está na resposta',
      accessibilityState: {disabled: true},
      disabled: true,
    });
    const placed = controls(tree, PLACED).map(node => node.props);
    expect(placed.map(word => word.accessibilityLabel)).toEqual([
      'hora, palavra 1 de 2 da resposta',
      'maior ou igual, palavra 2 de 2 da resposta',
    ]);
    expect(placed[0]).toMatchObject({
      accessibilityRole: 'button',
      accessibilityHint: 'Tira esta palavra da resposta.',
    });
    expect(control(tree, 'lesson-clear').props.accessibilityState).toEqual({
      disabled: false,
    });
    act(() => tree.unmount());
  });

  it('keeps the words in place after a wrong answer', async () => {
    server.answer = ok(graded(false));
    const tree = await open(type);
    await place(tree, 'hora', '>', '12');
    await pressMain(tree);

    expect(answerWords(tree)).toEqual(['hora', '>', '12']);
    expect(panel(tree)?.kind).toBe('notYet');

    // One word swapped, then sent again.
    const last = controls(tree, PLACED)[2]!;
    await act(async () => last.props.onPress());
    expect(panel(tree)).toBeUndefined();
    await place(tree, '6');
    await pressMain(tree);
    expect(post).toHaveBeenLastCalledWith(
      '/user-activities',
      expect.objectContaining({response: 'hora > 6'}),
    );
    act(() => tree.unmount());
  });

  it('shows the same word order every time the lesson opens', async () => {
    const order = (tree: Tree) =>
      controls(tree, BANK).map(node => node.props.accessibilityLabel);
    const first = await open(type);
    const second = await open(type);
    expect(order(second)).toEqual(order(first));
    expect(order(first)).toHaveLength(10);
    act(() => first.unmount());
    act(() => second.unmount());
  });
});

describe('lessons the app cannot show yet', () => {
  it('says so for code ordering, with the way back', async () => {
    const tree = await open(ActivityType.code_organization);

    expect(texts(tree)).toContain(
      'Este tipo de lição ainda não está disponível no app.',
    );
    expect(get).not.toHaveBeenCalled();
    expect(mainButton(tree).title).toBe('Voltar para as lições');
    await pressMain(tree);
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it.each(KINDS)(
    'says so when a %s screen gets a lesson of another kind',
    async (_name, type) => {
      server.lesson = ok({
        _id: LESSON_ID,
        template_name: 'code_organization',
        question: 'Ordene as linhas.',
        code_lines: ['a = 1', 'print(a)'],
      });
      const tree = await open(type);

      expect(texts(tree)).toContain(
        'Este tipo de lição ainda não está disponível no app.',
      );
      expect(mainButton(tree).title).toBe('Voltar para as lições');
      act(() => tree.unmount());
    },
  );
});

// React Navigation 7's navigate() never goes back: the result must take
// the lesson's place, so Back from it lands on the path.
it('replaces the lesson with the result in the stack', async () => {
  const Stack = createNativeStackNavigator<HomeStackParamList>();
  const ref = createNavigationContainerRef<HomeStackParamList>();
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(
      <HomeProvider>
        <NavigationContainer ref={ref}>
          <Stack.Navigator screenOptions={{headerShown: false}}>
            <Stack.Screen name="Home">{() => null}</Stack.Screen>
            <Stack.Screen
              name="MultipleChoiceExercise"
              component={MultipleChoice}
            />
            <Stack.Screen name="Finish">{() => null}</Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      </HomeProvider>,
    );
  });
  await act(async () =>
    ref.navigate('MultipleChoiceExercise', {
      activity: activity(ActivityType.multiple_choice),
    }),
  );

  await press(tree, 'lesson-option-b');
  await pressMain(tree);
  await pressMain(tree);

  const routes = ref.getRootState()!.routes;
  expect(routes.map(route => route.name)).toEqual(['Home', 'Finish']);
  expect(routes[1]!.params).toMatchObject({activity: {correct: true}});
  act(() => tree.unmount());
});
