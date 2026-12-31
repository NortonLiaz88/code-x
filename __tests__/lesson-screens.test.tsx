import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  ScrollView,
  Text,
} from 'react-native';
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
import {AgentExplanation} from '../src/modules/Activity/components/AgentExplanation';
import {fitSideBySide} from '../src/modules/Activity/components/LessonFrame';
import {
  fitTwoColumns,
  ScreenChoices,
} from '../src/modules/Activity/components/ScreenChoices';
import {AgentIcon} from '../src/components/AgentIcon';
import {RestingLogi} from '../src/components/RestingLogi';
import DefaultButton from '../src/components/DefaultButton';
import {AppHeader} from '../src/components/AppHeader';
import {Pulse} from '../src/components/Pulse';
import {HomeStackParamList} from '../src/routes/home.stack.routes';
import {registerFeedbackPlayer} from '../src/hooks/useFeedback';
import theme from '../src/styles/theme';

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
/** The API's answer for a lesson that the team took out of the course. */
const gone: Reply = async () => {
  throw {response: {status: 404}};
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

// The answer needs "hora" twice.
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

const graded = (correct: boolean, more: object = {}) => ({
  ...more,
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
  // POST /user-activities/answer: the right answer, when asked for.
  reveal: ok({activityId: LESSON_ID, correctAnswer: '6', revealed: true}),
};

let get: jest.SpiedFunction<typeof api.get>;
let post: jest.SpiedFunction<typeof api.post>;
let announce: jest.SpiedFunction<
  typeof AccessibilityInfo.announceForAccessibility
>;
// The moments the app answered with a sound or a vibration. Taps that
// choose are counted apart: there is one for every option or word.
const played: string[] = [];
let taps = 0;
const navigation = {
  goBack: jest.fn(),
  replace: jest.fn(),
  navigate: jest.fn(),
};

beforeEach(() => {
  server.course = ok({id: 1, name: 'Python', language: 'Python'});
  server.lesson = ok(multipleChoice);
  server.answer = ok(graded(true));
  server.reveal = ok({
    activityId: LESSON_ID,
    correctAnswer: '6',
    revealed: true,
  });
  get = jest
    .spyOn(api, 'get')
    .mockImplementation(((url: string) =>
      url === '/courses/active' ? server.course() : server.lesson()) as never);
  post = jest
    .spyOn(api, 'post')
    .mockImplementation(((url: string) =>
      url === '/user-activities/answer'
        ? server.reveal()
        : server.answer()) as never);
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {});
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
  navigation.navigate.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

const SCREENS = {
  [ActivityType.multiple_choice]: MultipleChoice,
  [ActivityType.code_completion_exercise]: CodeCompletion,
  // A kind this version of the app doesn't know.
  unknown: LessonUnavailablePage,
};

/** Opens a lesson screen and waits for its first load to settle. */
/**
 * The column that scrolls (the code has a sideways one of its own), with
 * the layout events a phone would send it.
 */
const lessonColumn = (tree: Tree) => {
  const column = tree.root
    .findAllByType(ScrollView)
    .find(node => node.props.onContentSizeChange)!;
  const scrollTo = column.instance.scrollTo as jest.Mock;
  scrollTo.mockClear();
  const layout = (place: {y?: number; height?: number}) => ({
    nativeEvent: {layout: {x: 0, y: 0, width: 360, height: 0, ...place}},
  });
  return {
    scrollTo,
    viewIs: (height: number) =>
      act(() => column.props.onLayout(layout({height}))),
    contentIs: (height: number) =>
      act(() => column.props.onContentSizeChange(360, height)),
    /** Where the newest message starts, from the top of the content. */
    messageStartsAt: (y: number) =>
      act(() =>
        tree.root
          .findAll(
            node =>
              (node.type as unknown) === 'View' &&
              node.props.testID === 'lesson-message',
          )
          .pop()!
          .props.onLayout(layout({y})),
      ),
    dragged: () => act(() => column.props.onScrollBeginDrag()),
  };
};

const open = async (type: keyof typeof SCREENS) => {
  const Screen = SCREENS[type] as React.ComponentType<any>;
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(
      <HomeProvider>
        <Screen
          route={{params: {activity: activity(type as ActivityType)}}}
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
const panels = (tree: Tree) =>
  tree.root.findAllByType(ResultPanel).map(node => node.props.kind);
const explanation = (tree: Tree) =>
  tree.root.findAllByType(AgentExplanation)[0];
const SEE_ANSWER = 'lesson-see-answer';
const seeAnswer = (tree: Tree) =>
  tree.root
    .findAllByType(DefaultButton)
    .find(button => button.props.testID === SEE_ANSWER)?.props;
/** The grades of wrong answers, before and from the third one. */
const wrongOnce = (more: object = {}) =>
  graded(false, {wrongAnswers: 1, canSeeAnswer: false, ...more});
const wrongThrice = (more: object = {}) =>
  graded(false, {wrongAnswers: 3, canSeeAnswer: true, ...more});
/** What `POST /user-activities/answer` sends. */
const revealed = (correctAnswer: string) =>
  ok({activityId: LESSON_ID, correctAnswer, revealed: true});
const window = (width: number, fontScale = 1) =>
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({width, height: 800, scale: 2, fontScale});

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
    wrong: async (tree: Tree) => {
      if (answerWords(tree).length) {
        await press(tree, 'lesson-clear');
      }
      await place(tree, 'hora', '>', '12');
    },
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

  it('says that the lesson left the course, and offers only the way back', async () => {
    const left =
      'Esta lição saiu do curso. O que você já fez continua guardado.';
    server.lesson = gone;
    const opened = await open(type);
    expect(texts(opened)).toContain(left);
    expect(texts(opened)).not.toContain('Tentar de novo');
    act(() => opened.unmount());

    // Taken out while the student was answering it.
    server.lesson = ok(lesson);
    server.answer = gone;
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);

    expect(texts(tree)).toContain(left);
    expect(announce).toHaveBeenLastCalledWith(left);
    expect(mainButton(tree).title).toBe('Voltar para as lições');
    await pressMain(tree);
    expect(navigation.goBack).toHaveBeenCalled();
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

  it('has the topic agent explain a wrong answer, until the answer changes', async () => {
    server.lesson = ok({...lesson, topic: 'Recursion'});
    server.answer = ok(
      wrongOnce({explanation: ' O valor de x não muda aqui. '}),
    );
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);

    expect(panels(tree)).toEqual(['notYet']);
    const bubble = explanation(tree)!;
    expect(bubble.props).toEqual({
      agent: 'recursion_dp',
      agentName: 'Recursão e programação dinâmica',
      text: 'O valor de x não muda aqui.',
    });
    expect(bubble.findByType(AgentIcon).props).toMatchObject({
      subject: 'recursion_dp',
      size: 44,
    });
    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Recursão e programação dinâmica',
        'O valor de x não muda aqui.',
      ]),
    );
    // One item for a screen reader, named after the agent.
    const spoken = bubble.findAll(
      node => node.props.accessible === true && node.props.accessibilityLabel,
    )[0]!;
    expect(spoken.props.accessibilityLabel).toBe(
      'Explicação do agente Recursão e programação dinâmica. O valor de x não muda aqui.',
    );
    // Said once, with the rest of the message, and not a live region.
    expect(announce).toHaveBeenLastCalledWith(
      'Ainda não está certo. Recursão e programação dinâmica explica: O valor de x não muda aqui. Você pode mudar sua resposta e enviar de novo. Tentar de novo não tira pontos.',
    );
    expect(
      bubble.findAll(node => node.props.accessibilityLiveRegion),
    ).toHaveLength(0);

    // Changing the answer takes the message and the explanation away.
    await answer[type].right(tree);
    expect(panels(tree)).toEqual([]);
    expect(explanation(tree)).toBeUndefined();
    act(() => tree.unmount());
  });

  it('shows no agent when the API sends no explanation', async () => {
    server.answer = ok(wrongOnce());
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);

    expect(panels(tree)).toEqual(['notYet']);
    expect(explanation(tree)).toBeUndefined();
    expect(tree.root.findAllByType(AgentIcon)).toHaveLength(0);
    expect(announce).toHaveBeenLastCalledWith(
      'Ainda não está certo. Você pode mudar sua resposta e enviar de novo. Tentar de novo não tira pontos.',
    );
    act(() => tree.unmount());
  });

  it('offers the right answer only when the API says so, and while editing', async () => {
    window(390);
    server.answer = ok(wrongOnce());
    const tree = await open(type);
    expect(seeAnswer(tree)).toBeUndefined();

    await answer[type].wrong(tree);
    await pressMain(tree);
    expect(panels(tree)).toEqual(['notYet']);
    expect(seeAnswer(tree)).toBeUndefined();
    expect(mainButton(tree).title).toBe('Enviar resposta');

    // The third wrong answer: the API allows it.
    server.answer = ok(wrongThrice());
    await press(tree, 'lesson-send');
    expect(seeAnswer(tree)).toMatchObject({
      title: 'Ver a resposta certa',
      type: 'SECONDARY',
      disabled: false,
      loading: false,
    });
    expect(control(tree, 'lesson-send').props.title).toBe('Enviar resposta');
    expect(announce).toHaveBeenLastCalledWith(
      'Ainda não está certo. Você pode mudar sua resposta e enviar de novo. Tentar de novo não tira pontos. Se quiser, toque em Ver a resposta certa.',
    );
    // Never the answer itself, before the student asks.
    expect(post).not.toHaveBeenCalledWith(
      '/user-activities/answer',
      expect.anything(),
    );

    // It stays while the student changes the answer and tries again...
    await answer[type].right(tree);
    expect(panels(tree)).toEqual([]);
    expect(seeAnswer(tree)?.disabled).toBe(false);
    await answer[type].wrong(tree);
    await press(tree, 'lesson-send');
    expect(seeAnswer(tree)).toBeDefined();
    // ...and the button is announced only when it first appears.
    expect(announce).toHaveBeenLastCalledWith(
      'Ainda não está certo. Você pode mudar sua resposta e enviar de novo. Tentar de novo não tira pontos.',
    );
    act(() => tree.unmount());
  });

  it('asks for the right answer once on a double tap, with everything locked', async () => {
    server.answer = ok(wrongThrice());
    let arrive!: (value: {data: unknown}) => void;
    server.reveal = () => new Promise(resolve => (arrive = resolve));
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);
    post.mockClear();

    await act(async () => {
      seeAnswer(tree)!.onPress();
      seeAnswer(tree)!.onPress();
    });
    await press(tree, SEE_ANSWER);
    // Send does nothing either while the answer is on its way.
    await press(tree, 'lesson-send');

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/user-activities/answer', {
      courseName: 'python',
      activityId: LESSON_ID,
    });
    expect(seeAnswer(tree)!.loading).toBe(true);
    expect(control(tree, 'lesson-send').props.disabled).toBe(true);
    const first =
      type === ActivityType.multiple_choice
        ? control(tree, 'lesson-option-a')
        : controls(tree, PLACED)[0]!;
    expect(first.props.accessibilityState.disabled).toBe(true);

    await act(async () =>
      arrive({data: {correctAnswer: answer[type].rightResponse}}),
    );
    expect(panels(tree)).toEqual(['shown']);
    expect(post).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('shows the right answer in the controls, and goes back to the path', async () => {
    server.answer = ok(wrongThrice({explanation: 'Olhe a linha 2.'}));
    server.reveal = revealed(answer[type].rightResponse);
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);
    await press(tree, SEE_ANSWER);

    // The answer is in the controls, which no longer change.
    if (type === ActivityType.multiple_choice) {
      const state = (key: string) =>
        control(tree, `lesson-option-${key}`).props.accessibilityState;
      expect(state('b')).toEqual({checked: true, disabled: true});
      expect(state('a')).toEqual({checked: false, disabled: true});
    } else {
      // Both copies of "hora", each in its own place.
      expect(answerWords(tree)).toEqual([
        'hora',
        '>=',
        '6',
        'and',
        'hora',
        '<',
        '12',
      ]);
      const ids = controls(tree, PLACED).map(node => node.props.testID);
      expect(new Set(ids).size).toBe(7);
      controls(tree, PLACED).forEach(node =>
        expect(node.props.accessibilityState.disabled).toBe(true),
      );
      expect(bankIds(tree, 'hora')).toEqual([]);
      expect(control(tree, 'lesson-clear').props.disabled).toBe(true);
    }
    // In words, calm, in place of the wrong answer's message and agent.
    expect(
      tree.root.findAllByType(ResultPanel).map(node => node.props),
    ).toEqual([
      {
        kind: 'shown',
        title: 'Esta é a resposta certa.',
        body: 'Leia com calma e toque em Continuar.',
        code: undefined,
      },
    ]);
    expect(explanation(tree)).toBeUndefined();
    expect(announce).toHaveBeenLastCalledWith(
      type === ActivityType.multiple_choice
        ? 'Esta é a resposta certa. 6. Leia com calma e toque em Continuar.'
        : 'Esta é a resposta certa. hora maior ou igual 6 and hora menor que 12. Leia com calma e toque em Continuar.',
    );
    // Its own calm note, not the one of success: nothing was earned.
    expect(played).toEqual(['wrong', 'answerShown']);

    // One button, Continue, back to the lesson path and not to the result.
    const buttons = tree.root.findAllByType(DefaultButton);
    expect(buttons.map(button => button.props.title)).toEqual(['Continuar']);
    await pressMain(tree);
    await pressMain(tree);
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(navigation.replace).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('says so when the right answer does not arrive, and keeps the answer', async () => {
    server.answer = ok(wrongThrice({explanation: 'Olhe a linha 2.'}));
    server.reveal = fails;
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);
    const before =
      type === ActivityType.multiple_choice
        ? control(tree, 'lesson-option-a').props.accessibilityState
        : answerWords(tree);
    await press(tree, SEE_ANSWER);

    // Everything as it was, and the failure in words under it.
    expect(panels(tree)).toEqual(['notYet', 'revealFailed']);
    expect(explanation(tree)).toBeDefined();
    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Não foi possível mostrar a resposta certa.',
        'Sua resposta continua aqui. Toque em Ver a resposta certa para tentar de novo.',
      ]),
    );
    expect(announce).toHaveBeenLastCalledWith(
      'Não foi possível mostrar a resposta certa. Sua resposta continua aqui. Toque em Ver a resposta certa para tentar de novo.',
    );
    expect(
      type === ActivityType.multiple_choice
        ? control(tree, 'lesson-option-a').props.accessibilityState
        : answerWords(tree),
    ).toEqual(before);
    expect(before).toEqual(
      type === ActivityType.multiple_choice
        ? {checked: true, disabled: false}
        : ['hora', '>', '12'],
    );
    expect(control(tree, 'lesson-send').props).toMatchObject({
      disabled: false,
      loading: false,
    });
    expect(seeAnswer(tree)).toMatchObject({disabled: false, loading: false});

    // Asking again works.
    server.reveal = revealed(answer[type].rightResponse);
    await press(tree, SEE_ANSWER);
    expect(panels(tree)).toEqual(['shown']);
    act(() => tree.unmount());
  });

  it('writes the right answer in the message when the controls cannot hold it', async () => {
    // Some old lessons have an answer that is none of their alternatives.
    server.answer = ok(wrongThrice());
    server.reveal = revealed('```\nreturn n * fatorial(n - 1)\n```');
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);
    await press(tree, SEE_ANSWER);

    expect(panel(tree)).toEqual({
      kind: 'shown',
      title: 'Esta é a resposta certa.',
      body: 'Leia com calma e toque em Continuar.',
      code: 'return n * fatorial(n - 1)',
    });
    expect(texts(tree)).toContain('return n * fatorial(n - 1)');
    // The student's wrong answer is not left looking like the right one.
    if (type === ActivityType.multiple_choice) {
      ['a', 'b', 'c', 'd'].forEach(key =>
        expect(
          control(tree, `lesson-option-${key}`).props.accessibilityState,
        ).toEqual({checked: false, disabled: true}),
      );
    } else {
      expect(answerWords(tree)).toEqual([]);
    }
    expect(mainButton(tree).title).toBe('Continuar');
    await pressMain(tree);
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(navigation.replace).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it.each([
    ['side by side, each on half of the footer', 390, 1, true],
    ['one under the other on a 320 dp screen', 320, 1, false],
    ['one under the other with the font at 200 %', 390, 2, false],
  ])('puts the two buttons %s', async (_title, width, fontScale, row) => {
    window(width, fontScale);
    server.answer = ok(wrongThrice());
    const tree = await open(type);
    await answer[type].wrong(tree);
    await pressMain(tree);

    const flat = (style: unknown) =>
      Object.assign({}, ...[style].flat(4).filter(Boolean));
    const footer = control(tree, 'lesson-footer');
    expect(flat(footer.props.style).flexDirection).toBe(
      row ? 'row' : undefined,
    );
    const [send, see] = footer
      .findAllByType(DefaultButton)
      .map(button => flat(button.props.style));
    expect(footer.findAllByType(DefaultButton)).toHaveLength(2);
    expect(send!.flex).toBe(row ? 1 : undefined);
    expect(see!.flex).toBe(row ? 1 : undefined);
    act(() => tree.unmount());
  });

  it('draws a resting Logi over the load error, hidden from screen readers', async () => {
    let arrive!: (value: {data: unknown}) => void;
    server.lesson = () => new Promise(resolve => (arrive = resolve));
    const tree = await open(type);
    // The loading message stays as it was: no drawing.
    expect(tree.root.findAllByType(RestingLogi)).toHaveLength(0);

    await act(async () => arrive({data: null}));
    expect(texts(tree)).toContain('Não foi possível carregar a lição.');
    const art = tree.root.findByType(RestingLogi);
    const hidden = art.findAll(
      node =>
        node.props.accessibilityElementsHidden === true &&
        node.props.importantForAccessibility === 'no-hide-descendants',
    );
    expect(hidden).not.toHaveLength(0);
    expect(art.findAll(node => node.props.accessibilityLabel)).toHaveLength(0);
    expect(art.findAll(node => node.props.accessible === true)).toHaveLength(0);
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

  it('opens "Relatar um problema" from the header, with the lesson and its version', async () => {
    server.lesson = ok({...lesson, recordId: 'py-V2-1', recordVersion: 3});
    const tree = await open(type);
    const [flag] = tree.root.findByType(AppHeader).props.actions;

    expect(flag.label).toBe('Relatar um problema');
    act(() => flag.onPress());

    expect(navigation.navigate).toHaveBeenCalledWith('ProblemReport', {
      screen: 'lesson',
      lesson: {
        referenceId: LESSON_ID,
        name: 'Lição',
        recordId: 'py-V2-1',
        version: 3,
      },
    });
    act(() => tree.unmount());
  });

  it('opens it for a lesson without a record, by its id and name', async () => {
    const tree = await open(type);
    const [flag] = tree.root.findByType(AppHeader).props.actions;
    act(() => flag.onPress());

    expect(navigation.navigate).toHaveBeenCalledWith('ProblemReport', {
      screen: 'lesson',
      lesson: {referenceId: LESSON_ID, name: 'Lição'},
    });
    act(() => tree.unmount());
  });

  it('offers it under the message of a lesson that did not load', async () => {
    server.lesson = fails;
    const tree = await open(type);

    expect(texts(tree)).toContain('Relatar um problema');
    await press(tree, 'lesson-notice-report');

    expect(navigation.navigate).toHaveBeenCalledWith('ProblemReport', {
      screen: 'lesson_not_loaded',
      lesson: {referenceId: LESSON_ID, name: 'Lição'},
    });
    // Trying again is still the button.
    expect(mainButton(tree).title).toBe('Tentar de novo');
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
    const column = lessonColumn(tree);
    column.viewIs(600);

    // Choosing an answer changes the content too, and must not scroll.
    await answer[type].right(tree);
    column.contentIs(900);
    expect(column.scrollTo).not.toHaveBeenCalled();

    // Seen on a phone: the first layout after an answer can still be the
    // old message going away. The next one, with the new message, counts.
    await pressMain(tree);
    column.contentIs(880);
    column.contentIs(1000);
    column.messageStartsAt(884);
    expect(column.scrollTo).toHaveBeenLastCalledWith({
      y: 400,
      animated: !reduced,
    });
    act(() => tree.unmount());
  });

  it('leaves the place alone once the student scrolls, until the next message', async () => {
    server.answer = ok(wrongOnce());
    const tree = await open(type);
    const column = lessonColumn(tree);
    column.viewIs(600);

    await answer[type].wrong(tree);
    await pressMain(tree);
    column.contentIs(1000);
    column.messageStartsAt(884);
    expect(column.scrollTo).toHaveBeenCalled();
    column.scrollTo.mockClear();
    column.dragged();
    column.contentIs(1010);
    column.messageStartsAt(894);
    column.viewIs(500);
    expect(column.scrollTo).not.toHaveBeenCalled();

    // The next answer brings its own message into view.
    server.answer = ok(graded(true));
    await answer[type].right(tree);
    await pressMain(tree);
    column.messageStartsAt(884);
    expect(column.scrollTo).toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('answers each choice with a light tap, and nothing else', async () => {
    const tree = await open(type);
    await answer[type].right(tree);
    // One for the option, or one for each word.
    const choices = type === ActivityType.multiple_choice ? 1 : 7;
    expect(taps).toBe(choices);

    if (type === ActivityType.code_completion_exercise) {
      await press(tree, controls(tree, PLACED)[0]!.props.testID);
      await press(tree, 'lesson-clear');
      expect(taps).toBe(choices + 2);
    }
    expect(played).toEqual([]);
    act(() => tree.unmount());
  });

  it('keeps the message in view when the footer grows', async () => {
    server.answer = ok(graded(false, {canSeeAnswer: true}));
    const tree = await open(type);
    const column = lessonColumn(tree);

    // Nothing to keep in view yet.
    await answer[type].right(tree);
    column.viewIs(600);
    expect(column.scrollTo).not.toHaveBeenCalled();

    await pressMain(tree);
    column.contentIs(1000);
    column.messageStartsAt(884);
    column.viewIs(540);
    expect(column.scrollTo).toHaveBeenLastCalledWith({y: 460, animated: true});
    act(() => tree.unmount());
  });

  // Seen on a phone with the font at 200 %: the end of the explanation was
  // in view, and the first line of "Ainda não está certo." was not.
  it('shows where a message starts when it is taller than the space for it', async () => {
    server.answer = ok(wrongOnce());
    const tree = await open(type);
    const column = lessonColumn(tree);
    column.viewIs(500);

    await answer[type].wrong(tree);
    await pressMain(tree);
    // Whichever of the two comes first.
    column.messageStartsAt(900);
    column.contentIs(1500);
    expect(column.scrollTo).toHaveBeenLastCalledWith({
      y: 900 - theme.spacing.m,
      animated: true,
    });
    act(() => tree.unmount());
  });

  it('goes to the newest message when there are two', async () => {
    server.answer = ok(graded(false, {canSeeAnswer: true}));
    server.reveal = fails;
    const tree = await open(type);
    const column = lessonColumn(tree);
    column.viewIs(500);
    await answer[type].wrong(tree);
    await pressMain(tree);
    column.contentIs(1500);
    column.messageStartsAt(900);

    await press(tree, 'lesson-see-answer');
    column.contentIs(1800);
    column.messageStartsAt(1516);
    expect(column.scrollTo).toHaveBeenLastCalledWith({y: 1300, animated: true});
    act(() => tree.unmount());
  });

  it('stays at the top when the whole lesson fits', async () => {
    const tree = await open(type);
    const column = lessonColumn(tree);
    column.viewIs(700);
    await answer[type].right(tree);
    await pressMain(tree);
    column.contentIs(650);
    column.messageStartsAt(560);
    expect(column.scrollTo).toHaveBeenLastCalledWith({y: 0, animated: true});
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

// Multiple choice whose options are what the program could print.
describe('"what does this code show?" lesson', () => {
  const screens = {
    ...multipleChoice,
    options_are_output: true,
    topic: 'Control Structures',
    question: 'O que este programa mostra quando a nota é 7?',
    code: '```python\nnota = 7\nif nota >= 6:\n    print("passou")\nprint("fim")\n```',
    alternatives: {a: 'passou', b: 'passou\nfim', c: 'fim', d: '7\nfim'},
  };
  const type = ActivityType.multiple_choice;
  const option = (tree: Tree, key: string) =>
    control(tree, `lesson-option-${key}`).props;
  /** How many options each row has. */
  const rows = (tree: Tree) => {
    const parents = controls(tree, /^lesson-option-/).map(node => node.parent);
    return Array.from(new Set(parents)).map(
      row => parents.filter(parent => parent === row).length,
    );
  };

  beforeEach(() => {
    server.lesson = ok(screens);
  });

  it('draws each option as a screen, two in a row', async () => {
    window(390);
    const tree = await open(type);

    expect(tree.root.findAllByType(ScreenChoices)).toHaveLength(1);
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Escolha a tela certa.', 'passou\nfim']),
    );
    expect(rows(tree)).toEqual([2, 2]);
    expect(['a', 'b', 'c', 'd'].map(key => option(tree, key))).toMatchObject(
      [
        'Tela com: passou',
        'Tela com: passou, depois fim',
        'Tela com: fim',
        'Tela com: 7, depois fim',
      ].map(accessibilityLabel => ({
        accessibilityRole: 'radio',
        accessibilityLabel,
        accessibilityState: {checked: false, disabled: false},
      })),
    );
    act(() => tree.unmount());
  });

  it('puts one in a row when a line would not fit', async () => {
    window(390, 2.5);
    const tree = await open(type);
    expect(rows(tree)).toEqual([1, 1, 1, 1]);
    act(() => tree.unmount());
  });

  it('sends the screen with its line breaks, and marks it', async () => {
    const tree = await open(type);
    await press(tree, 'lesson-option-b');
    expect(taps).toBe(1);
    expect(option(tree, 'b').accessibilityState.checked).toBe(true);
    expect(option(tree, 'a').accessibilityState.checked).toBe(false);

    await pressMain(tree);
    expect(post).toHaveBeenCalledWith(
      '/user-activities',
      expect.objectContaining({response: 'passou\nfim'}),
    );
    expect(panel(tree).kind).toBe('correct');
    act(() => tree.unmount());
  });

  it('talks about screens after a wrong answer, then shows the right one', async () => {
    server.answer = ok(
      wrongThrice({explanation: 'O último print não está no if.'}),
    );
    server.reveal = revealed('passou\nfim');
    const tree = await open(type);
    await press(tree, 'lesson-option-a');
    await pressMain(tree);

    expect(panel(tree).body).toBe(
      'Você pode escolher outra tela e enviar de novo. Tentar de novo não tira pontos.',
    );
    expect(explanation(tree)?.props.text).toBe(
      'O último print não está no if.',
    );

    await press(tree, SEE_ANSWER);
    expect(panels(tree)).toEqual(['shown']);
    expect(announce).toHaveBeenLastCalledWith(
      'Esta é a resposta certa. passou, depois fim. Leia com calma e toque em Continuar.',
    );
    expect(option(tree, 'b').accessibilityState).toEqual({
      checked: true,
      disabled: true,
    });
    act(() => tree.unmount());
  });

  it('is a plain multiple choice lesson without the mark', async () => {
    server.lesson = ok({...screens, options_are_output: undefined});
    const tree = await open(type);
    expect(tree.root.findAllByType(ScreenChoices)).toHaveLength(0);
    expect(texts(tree)).toContain('Escolha uma opção.');
    act(() => tree.unmount());
  });

  it('knows how many characters fit in half the screen', () => {
    // The API's lessons go up to 13 characters in a line.
    expect(fitTwoColumns(['x'.repeat(13)], 390, 1)).toBe(true);
    expect(fitTwoColumns(['x'.repeat(14), 'a'], 390, 1)).toBe(false);
    expect(fitTwoColumns(['a\n' + 'x'.repeat(12)], 360, 1)).toBe(true);
    expect(fitTwoColumns(['x'.repeat(13)], 390, 1.3)).toBe(false);
    // Ten characters are 90 dp, all the room there is: too close to call.
    expect(fitTwoColumns(['calculando'], 320, 1)).toBe(false);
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
  it('says so for a kind it does not know, with the way back', async () => {
    const tree = await open('unknown');

    expect(texts(tree)).toContain(
      'Este tipo de lição ainda não está disponível no app.',
    );
    expect(get).not.toHaveBeenCalled();
    expect(tree.root.findAllByType(RestingLogi)).toHaveLength(1);
    expect(mainButton(tree).title).toBe('Voltar para as lições');
    await pressMain(tree);
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('shrinks the drawing, then drops it, when the screen is short', async () => {
    const tree = await open('unknown');
    const art = () => tree.root.findAllByType(RestingLogi)[0]?.props.height;
    const layout = (testID: string, height: number) =>
      act(() =>
        control(tree, testID).props.onLayout({nativeEvent: {layout: {height}}}),
      );
    expect(art()).toBe(200);

    // A tall screen: the whole drawing.
    layout('lesson-notice-words', 92);
    layout('lesson-notice', 700);
    expect(art()).toBe(200);
    // Less room than it needs: it shrinks to what is left.
    layout('lesson-notice', 380);
    expect(art()).toBe(176);
    // Too little room, or a large font: no drawing.
    layout('lesson-notice', 290);
    expect(art()).toBeUndefined();
    layout('lesson-notice', 700);
    layout('lesson-notice-words', 520);
    expect(art()).toBeUndefined();

    // The words and the button are never the ones to go.
    expect(texts(tree)).toContain(
      'Este tipo de lição ainda não está disponível no app.',
    );
    expect(mainButton(tree).title).toBe('Voltar para as lições');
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

describe('the agent of a lesson', () => {
  it.each([
    ['Arrays and Lists', 'data_structures'],
    ['Algorithm Complexity and Big O Notation', 'algorithms'],
    ['Memory Management', 'fundamentals'],
    [undefined, 'fundamentals'],
  ])('for the topic %s is %s', async (topic, subject) => {
    server.lesson = ok({...multipleChoice, topic});
    server.answer = ok(graded(false, {explanation: 'Olhe a linha 2.'}));
    const tree = await open(ActivityType.multiple_choice);
    await press(tree, 'lesson-option-a');
    await pressMain(tree);

    expect(tree.root.findByType(AgentIcon).props.subject).toBe(subject);
    act(() => tree.unmount());
  });
});

describe('two buttons in the footer', () => {
  const titles = ['Enviar resposta', 'Ver a resposta certa'];

  it('fit side by side from the width of the design up', () => {
    expect(fitSideBySide(titles, 390, 1)).toBe(true);
    expect(fitSideBySide(titles, 412, 1)).toBe(true);
  });

  it('are stacked on a narrow screen or with a large font', () => {
    expect(fitSideBySide(titles, 320, 1)).toBe(false);
    expect(fitSideBySide(titles, 360, 1)).toBe(false);
    expect(fitSideBySide(titles, 390, 1.3)).toBe(false);
    expect(fitSideBySide(titles, 412, 2)).toBe(false);
  });
});
