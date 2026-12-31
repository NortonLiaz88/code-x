import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, Dimensions, ScrollView, Text} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {ActivityType, CourseLevel, Language} from '../src/enums';
import {Activity, Course} from '../src/models/course';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {PathPage} from '../src/modules/Home/pages/PathPage';
import {Explanation} from '../src/modules/Activity/pages/ExplanationPage';
import {fitNameColumn} from '../src/modules/Activity/components/ExplanationStep';
import {LessonCode} from '../src/modules/Activity/components/LessonCode';
import {ResultPanel} from '../src/modules/Activity/components/ResultPanel';
import {
  buildPath,
  lessonAfter,
  lessonCaption,
  lessonRoute,
  lessonSpokenName,
  pathAfter,
} from '../src/modules/Home/utils/path';
import DefaultButton from '../src/components/DefaultButton';
import {HomeStackScreen} from '../src/routes/home.stack.routes';
import {registerFeedbackPlayer} from '../src/hooks/useFeedback';
import theme from '../src/styles/theme';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
// Used by the language icons: Jest can't load it as it is published.
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));

// The explanation runs for real inside the app's own Home stack, with
// the path under it and the course provider around them. Only the API
// is replaced: `server` answers like code-x-node-api.
type Tree = renderer.ReactTestRenderer;
type Node = renderer.ReactTestInstance;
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
/** An answer that arrives when the test says so. */
const later = () => {
  let arrive!: (data: unknown) => void;
  const reply: Reply = () =>
    new Promise(resolve => (arrive = data => resolve({data})));
  return {reply, arrive: (data: unknown) => act(async () => arrive(data))};
};

// The explanation of the design: the for loop and range.
const explanation = {
  _id: 'ref-1',
  template_name: 'explanation',
  topic: 'Control Structures',
  question: 'O for e o range',
  steps: [
    {
      title: 'O for repete linhas',
      text: 'O `for` repete as linhas que estão dentro dele. Cada repetição se chama volta.',
      code: '```python\nfor i in range(3):\n    print("oi")\n```',
      output: 'oi\noi\noi',
    },
    {
      title: 'O range conta a partir do 0',
      text: '`range(3)` entrega os números 0, 1 e 2. A cada volta, a variável i guarda um deles.',
      code: '```python\nfor i in range(3):\n    print(i)\n```',
      output: '0\n1\n2',
      variables: [{name: 'i', value: '2'}],
    },
    {
      title: 'Você escolhe o começo e o fim',
      text: '`range(1, 4)` começa no 1 e para antes do 4. O último número não entra.',
      code: '```python\nfor i in range(1, 4):\n    print(i)\n```',
      output: '1\n2\n3',
    },
  ],
};

// What the screens after the explanation load: enough to open them.
const question = {
  _id: 'ref-2',
  template_name: 'multiple_choice',
  question: 'Quantas vezes este for repete?',
  alternatives: {a: '2', b: '3'},
  code_lines: ['print(i)', 'for i in range(3):'],
};

const lesson = (id: number, type: string, more: Partial<Activity> = {}) =>
  ({
    id,
    name: `Atividade ${id}`,
    type,
    referenceId: `ref-${id}`,
    courseId: 1,
    position: id,
    topic: 'Control Structures',
    enabled: id === 1,
    finished: false,
    revealed: false,
    ...more,
  } as Activity);

/** A course that opens with the explanation; `after` are the next kinds. */
const course = (after: string[] = ['multiple_choice'], done = 0): Course => ({
  id: 1,
  name: 'Python',
  language: Language.Python,
  level: CourseLevel.beginner,
  activities: ['explanation', ...after].map((type, index) =>
    lesson(index + 1, type, {
      finished: index < done,
      enabled: index <= done,
    }),
  ),
});

const READ = '/user-activities/read';
const wasRead = {
  activityId: 'ref-1',
  finished: true,
  progress: {
    accumulatedDiamonds: 0,
    accumulatedExpirience: 0,
    accumulatedTime: null,
    studyDaysThisMonth: 1,
    studyDaysTotal: 1,
    consecutiveDays: 1,
  },
};

const server = {
  course: ok(course()),
  lesson: ok(explanation),
  read: ok(wasRead),
};

let post: jest.SpiedFunction<typeof api.post>;
let announce: jest.SpiedFunction<
  typeof AccessibilityInfo.announceForAccessibility
>;
const played: string[] = [];

beforeEach(() => {
  server.course = ok(course());
  server.lesson = ok(explanation);
  server.read = ok(wasRead);
  jest
    .spyOn(api, 'get')
    .mockImplementation(((url: string) =>
      url === '/courses/active'
        ? server.course()
        : url === '/profile/me'
        ? ok({id: 1, diamonds: 0, progress: {accumulatedDiamonds: 0}})()
        : url === '/activities/python/ref-1'
        ? server.lesson()
        : ok(question)()) as never);
  post = jest
    .spyOn(api, 'post')
    .mockImplementation(((url: string) =>
      url === READ ? server.read() : fails()) as never);
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {});
  // React Native's own mock keeps its calls from one test to the next.
  announce.mockClear();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
  played.length = 0;
  registerFeedbackPlayer('haptics', event => {
    played.push(event);
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

const Tab = createBottomTabNavigator();
let ref = createNavigationContainerRef<any>();

const texts = (node: Node) =>
  node
    .findAllByType(Text)
    .map(text => text.props.children)
    .filter((child): child is string => typeof child === 'string');
const control = (node: Node, testID: string) =>
  node.findAll(
    each =>
      each.props.testID === testID && each.parent?.props.testID !== testID,
  )[0]!;
const press = (node: Node, testID: string) =>
  act(async () => control(node, testID).props.onPress());

const path = (tree: Tree) => tree.root.findByType(PathPage);
const screen = (tree: Tree) => tree.root.findByType(Explanation);
const stack = () =>
  (ref.getRootState()!.routes[0]!.state?.routes ?? [{name: 'Home'}]).map(
    (route: {name: string}) => route.name,
  );
const top = () => {
  const routes = ref.getRootState()!.routes[0]!.state!.routes;
  return routes[routes.length - 1] as {params?: {activity?: Activity}};
};

/** Opens the app on the path, then the explanation, its first lesson. */
const open = async () => {
  ref = createNavigationContainerRef<any>();
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(
      <HomeProvider>
        <NavigationContainer ref={ref}>
          <Tab.Navigator screenOptions={{headerShown: false}}>
            <Tab.Screen name="HomeStack" component={HomeStackScreen} />
          </Tab.Navigator>
        </NavigationContainer>
      </HomeProvider>,
    );
  });
  // The current lesson opens from its button; a finished one from its row.
  const row = control(path(tree), 'path-lesson-1').props.onPress;
  await press(path(tree), row ? 'path-lesson-1' : 'path-start');
  return tree;
};

const button = (tree: Tree, testID: string) =>
  screen(tree)
    .findAllByType(DefaultButton)
    .find(each => each.props.testID === testID)!.props;
const forward = (tree: Tree) => button(tree, 'explanation-forward');
const back = (tree: Tree) => button(tree, 'explanation-back');
// Not waited for: the request may still be on its way when this returns.
const goForward = (tree: Tree) =>
  act(async () => {
    forward(tree).onPress();
  });
const goBack = (tree: Tree) => act(async () => back(tree).onPress());
const toLastStep = async (tree: Tree) => {
  await goForward(tree);
  await goForward(tree);
};
const reads = () => post.mock.calls.filter(([url]) => url === READ);
/** How many segments of the thin bar are filled, and how many there are. */
const bar = (tree: Tree) => {
  const segments = control(screen(tree), 'explanation-bar').props.children;
  return [
    segments.filter((segment: React.ReactElement<any>) =>
      [segment.props.style]
        .flat(3)
        .some(style => style?.backgroundColor === theme.colors.primary),
    ).length,
    segments.length,
  ];
};
const column = (tree: Tree) =>
  screen(tree).findAllByType(ScrollView)[0]!.instance.scrollTo as jest.Mock;

describe('an explanation on the path', () => {
  it('is a lesson like the others, with its kind in words', async () => {
    const lessons = buildPath(course(['multiple_choice'], 1).activities);
    const [done] = lessons.sections[0]!.lessons;
    expect(lessonCaption(done!)).toBe('Concluída · Explicação');
    expect(lessonSpokenName(done!)).toBe('Lição 1, Concluída, Explicação');
    expect(lessonRoute(ActivityType.explanation)).toBe('Explanation');

    const tree = await open();
    expect(texts(path(tree))).toEqual(
      expect.arrayContaining([
        '0 de 2 lições concluídas',
        'Lição atual',
        'Explicação',
        'Começar a lição 1',
      ]),
    );
    expect(stack()).toEqual(['Home', 'Explanation']);
    act(() => tree.unmount());
  });
});

describe('reading an explanation', () => {
  it('shows the first step: where it is, title, text, code and screen', async () => {
    const tree = await open();
    const page = screen(tree);

    expect(texts(page)).toEqual(
      expect.arrayContaining([
        'Lição',
        'Estruturas de Controle',
        'Passo 1 de 3',
        'O for repete linhas',
        'O programa mostra',
        'oi\noi\noi',
      ]),
    );
    expect(bar(tree)).toEqual([1, 3]);
    // The bar is decoration: the words beside it say the same.
    expect(
      control(page, 'explanation-bar').props.importantForAccessibility,
    ).toBe('no-hide-descendants');
    expect(control(page, 'explanation-title').props.accessibilityRole).toBe(
      'header',
    );
    expect(page.findByType(LessonCode).props).toEqual({
      code: 'for i in range(3):\n    print("oi")',
      label: 'Exemplo de código',
    });
    expect(control(page, 'explanation-output').props.accessibilityLabel).toBe(
      'oi, depois oi, depois oi',
    );
    // No values in this step: no table.
    expect(texts(page)).not.toContain('Valores depois deste código');

    expect(back(tree)).toMatchObject({
      title: 'Voltar um passo',
      disabled: true,
    });
    expect(forward(tree)).toMatchObject({title: 'Continuar', type: 'PRIMARY'});
    // Opening a step is not an answer: nothing sounds or vibrates.
    expect(played).toEqual([]);
    // Only the path under it, as it loaded.
    expect(announce.mock.calls).toEqual([['0 de 2 lições concluídas']]);
    act(() => tree.unmount());
  });

  it('writes the code in the text in bold, in the code font', async () => {
    const tree = await open();
    const text = control(screen(tree), 'explanation-text');
    const pieces = React.Children.toArray(text.props.children) as (
      | string
      | React.ReactElement<any>
    )[];

    expect(pieces[0]).toBe('O ');
    const code = pieces[1] as React.ReactElement<any>;
    expect(code.props.children).toBe('for');
    expect(code.props.style).toMatchObject({
      fontFamily: 'monospace',
      fontWeight: 'bold',
      color: theme.colors.ink,
    });
    expect(pieces[2]).toBe(
      ' repete as linhas que estão dentro dele. Cada repetição se chama volta.',
    );
    // The backticks themselves are never on screen.
    expect(texts(screen(tree)).join('')).not.toContain('`');
    expect(pieces).toHaveLength(3);
    act(() => tree.unmount());
  });

  it('goes forward and back one step, from the top, and says which', async () => {
    const tree = await open();
    const scrollTo = column(tree);
    scrollTo.mockClear();
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
    focus.mockClear();

    await goForward(tree);
    expect(texts(screen(tree))).toEqual(
      expect.arrayContaining([
        'Passo 2 de 3',
        'O range conta a partir do 0',
        '0\n1\n2',
      ]),
    );
    expect(texts(screen(tree))).not.toContain('O for repete linhas');
    expect(bar(tree)).toEqual([2, 3]);
    expect(scrollTo).toHaveBeenLastCalledWith({y: 0, animated: false});
    // A screen reader goes to the new title, off the button that opened it,
    // reads it there and hears which step it is.
    expect(announce).toHaveBeenLastCalledWith('Passo 2 de 3');
    const [focused, event] = focus.mock.calls[0]! as [
      {props?: {testID?: string}},
      string,
    ];
    expect([focused.props?.testID, event]).toEqual([
      'explanation-title',
      'focus',
    ]);
    expect(back(tree).disabled).toBe(false);
    expect(forward(tree).title).toBe('Continuar');

    await goBack(tree);
    expect(texts(screen(tree))).toContain('Passo 1 de 3');
    expect(bar(tree)).toEqual([1, 3]);
    expect(announce).toHaveBeenLastCalledWith('Passo 1 de 3');
    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(back(tree).disabled).toBe(true);
    // Nothing was sent, and nothing sounded.
    expect(post).not.toHaveBeenCalled();
    expect(played).toEqual([]);
    act(() => tree.unmount());
  });

  it('shows the values a step leaves, each with its name', async () => {
    const tree = await open();
    await goForward(tree);
    const page = screen(tree);

    expect(texts(page)).toContain('Valores depois deste código');
    const row = control(page, 'explanation-variable-1');
    expect(row.props.accessibilityLabel).toBe('i vale 2');
    expect(texts(row)).toEqual(['i', '2']);
    act(() => tree.unmount());
  });

  it('puts a value under a name too long for a column', () => {
    const short = [{name: 'i', value: '2'}];
    const long = [{name: 'notas_do_semestre', value: '[7, 8]'}];
    expect(fitNameColumn(short, 320, 1)).toBe(true);
    expect(fitNameColumn(short, 360, 2)).toBe(true);
    expect(fitNameColumn(long, 320, 1)).toBe(false);
    expect(fitNameColumn(long, 360, 2)).toBe(false);
  });

  it('shows a step with words only, and drops what belongs to missing code', async () => {
    server.lesson = ok({
      ...explanation,
      steps: [
        {title: 'Só palavras', text: 'Este passo não tem código.'},
        {
          title: 'Sem código',
          text: 'A tela e os valores são do código.',
          output: 'oi',
          variables: [{name: 'i', value: 1}],
        },
        {
          title: 'Com valores',
          text: 'Um número vira texto.',
          code: 'i = 1',
          variables: [{name: 'i', value: 1}, {value: '2'}, null],
        },
      ],
    });
    const tree = await open();
    const boxes = () =>
      texts(screen(tree)).filter(text =>
        ['O programa mostra', 'Valores depois deste código'].includes(text),
      );

    expect(screen(tree).findAllByType(LessonCode)).toHaveLength(0);
    expect(boxes()).toEqual([]);
    await goForward(tree);
    expect(boxes()).toEqual([]);
    await goForward(tree);
    expect(boxes()).toEqual(['Valores depois deste código']);
    expect(
      control(screen(tree), 'explanation-variable-1').props.accessibilityLabel,
    ).toBe('i vale 1');
    expect(
      screen(tree).findAll(node =>
        /^explanation-variable-/.test(node.props.testID ?? ''),
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen(tree).findAllByProps({testID: 'explanation-variable-2'}),
    ).toHaveLength(0);
    act(() => tree.unmount());
  });

  it('stacks the two buttons when they do not fit side by side', async () => {
    jest
      .spyOn(Dimensions, 'get')
      .mockReturnValue({width: 360, height: 730, scale: 2, fontScale: 2});
    const tree = await open();
    const order = () =>
      screen(tree)
        .findAllByType(DefaultButton)
        .map(each => each.props.title);
    const direction = () =>
      [control(screen(tree), 'explanation-footer').props.style]
        .flat(3)
        .find(style => style?.flexDirection)?.flexDirection;

    // The main button on top, as in the other lessons.
    expect(order()).toEqual(['Continuar', 'Voltar um passo']);
    expect(direction()).toBeUndefined();
    act(() => tree.unmount());

    jest
      .spyOn(Dimensions, 'get')
      .mockReturnValue({width: 390, height: 844, scale: 2, fontScale: 1});
    const wide = await open();
    expect(
      screen(wide)
        .findAllByType(DefaultButton)
        .map(each => each.props.title),
    ).toEqual(['Voltar um passo', 'Continuar']);
    act(() => wide.unmount());
  });
});

describe('the end of an explanation', () => {
  it('offers the questions on the last step only', async () => {
    const tree = await open();
    await goForward(tree);
    expect(forward(tree).title).toBe('Continuar');
    await goForward(tree);

    expect(texts(screen(tree))).toContain('Passo 3 de 3');
    expect(bar(tree)).toEqual([3, 3]);
    expect(forward(tree)).toMatchObject({
      title: 'Ir às perguntas',
      type: 'PRIMARY',
    });
    expect(back(tree).disabled).toBe(false);
    // Reading is told to the API only when the student asks to go on.
    expect(post).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it.each([
    ['multiple_choice', 'MultipleChoiceExercise'],
    ['code_completion_exercise', 'CodeCompletionExercise'],
    ['code_organization', 'CodeOrderingExercise'],
    ['explanation', 'Explanation'],
    ['a_kind_from_the_future', 'LessonUnavailable'],
  ])(
    'tells the API it was read and opens the next lesson, a %s',
    async (kind, route) => {
      server.course = ok(course([kind, 'multiple_choice']));
      const tree = await open();
      await toLastStep(tree);
      // The API then says the explanation is finished and lesson 2 open.
      server.course = ok(course([kind, 'multiple_choice'], 1));
      await goForward(tree);

      expect(reads()).toEqual([
        [READ, {courseName: 'python', activityId: 'ref-1'}],
      ]);
      // In the explanation's place: Back from the lesson is the path.
      expect(stack()).toEqual(['Home', route]);
      expect(top().params?.activity).toMatchObject({
        id: 2,
        referenceId: 'ref-2',
        enabled: true,
      });
      // The path under it has the explanation as done.
      expect(texts(path(tree))).toEqual(
        expect.arrayContaining([
          '1 de 3 lições concluídas',
          'Concluída · Explicação',
          'Começar a lição 2',
        ]),
      );
      // Reading earns nothing: no sound, no result screen.
      expect(played).toEqual([]);
      act(() => tree.unmount());
    },
  );

  it('marks the explanation as done before the course loads again', async () => {
    const tree = await open();
    await toLastStep(tree);
    const slow = later();
    server.course = slow.reply;
    await goForward(tree);

    expect(stack()).toEqual(['Home', 'MultipleChoiceExercise']);
    expect(texts(path(tree))).toContain('1 de 2 lições concluídas');
    await slow.arrive(course(['multiple_choice'], 1));
    expect(texts(path(tree))).toContain('1 de 2 lições concluídas');
    act(() => tree.unmount());
  });

  it('sends one request for two quick taps', async () => {
    const slow = later();
    server.read = slow.reply;
    const tree = await open();
    await toLastStep(tree);

    await goForward(tree);
    expect(forward(tree).loading).toBe(true);
    // Nothing else can be pressed while it is on its way.
    expect(back(tree).disabled).toBe(true);
    await goForward(tree);
    expect(reads()).toHaveLength(1);
    expect(stack()).toEqual(['Home', 'Explanation']);

    await slow.arrive(wasRead);
    expect(reads()).toHaveLength(1);
    expect(stack()).toEqual(['Home', 'MultipleChoiceExercise']);
    act(() => tree.unmount());
  });

  it('says that the explanation left the course', async () => {
    server.read = gone;
    const tree = await open();
    await toLastStep(tree);
    await goForward(tree);

    expect(texts(screen(tree))).toContain(
      'Esta lição saiu do curso. O que você já fez continua guardado.',
    );
    expect(texts(screen(tree))).not.toContain('Passo 3 de 3');
    act(() => tree.unmount());
  });

  it('stays, says so in words and tries again when the request fails', async () => {
    server.read = fails;
    const tree = await open();
    await toLastStep(tree);
    await goForward(tree);

    expect(stack()).toEqual(['Home', 'Explanation']);
    const panel = screen(tree).findByType(ResultPanel).props;
    expect(panel).toMatchObject({
      kind: 'sendFailed',
      title: 'Não foi possível continuar.',
      body: 'Toque em Ir às perguntas para tentar de novo.',
    });
    expect(announce).toHaveBeenLastCalledWith(
      'Não foi possível continuar. Toque em Ir às perguntas para tentar de novo.',
    );
    // The message is under the step: it is brought into view.
    const scrolled = screen(tree).findAllByType(ScrollView)[0]!;
    await act(async () => scrolled.props.onContentSizeChange(360, 900));
    expect(scrolled.instance.scrollToEnd).toHaveBeenCalledWith({
      animated: false,
    });
    // Still on the last step, with both buttons to use.
    expect(texts(screen(tree))).toContain('Passo 3 de 3');
    expect(forward(tree)).toMatchObject({
      title: 'Ir às perguntas',
      loading: false,
    });
    expect(back(tree).disabled).toBe(false);
    // The path doesn't count it as read.
    expect(texts(path(tree))).toContain('0 de 2 lições concluídas');

    server.read = ok(wasRead);
    await goForward(tree);
    expect(reads()).toHaveLength(2);
    expect(stack()).toEqual(['Home', 'MultipleChoiceExercise']);
    act(() => tree.unmount());
  });

  it('refuses an answer that does not say the explanation is finished', async () => {
    server.read = ok({activityId: 'ref-1'});
    const tree = await open();
    await toLastStep(tree);
    await goForward(tree);

    expect(stack()).toEqual(['Home', 'Explanation']);
    expect(screen(tree).findAllByType(ResultPanel)).toHaveLength(1);
    act(() => tree.unmount());
  });

  it('takes the message away when the student goes back a step', async () => {
    server.read = fails;
    const tree = await open();
    await toLastStep(tree);
    await goForward(tree);
    await goBack(tree);

    expect(screen(tree).findAllByType(ResultPanel)).toHaveLength(0);
    expect(texts(screen(tree))).toContain('Passo 2 de 3');
    act(() => tree.unmount());
  });

  it('goes back to the path after the last lesson of the course', async () => {
    server.course = ok(course([]));
    const tree = await open();
    await toLastStep(tree);

    // The button says where it goes: there are no questions after it.
    expect(forward(tree).title).toBe('Voltar para as lições');
    server.course = ok(course([], 1));
    await goForward(tree);

    expect(reads()).toHaveLength(1);
    expect(stack()).toEqual(['Home']);
    expect(texts(path(tree))).toEqual(
      expect.arrayContaining([
        '1 de 1 lição concluída',
        'Você concluiu as lições deste curso.',
      ]),
    );
    act(() => tree.unmount());
  });

  it('opens the lesson after it, not the current one, when read again', async () => {
    // Four lessons, three finished: the current one is lesson 4.
    const kinds = [
      'code_completion_exercise',
      'multiple_choice',
      'multiple_choice',
    ];
    server.course = ok(course(kinds, 3));
    const tree = await open();
    await toLastStep(tree);
    await goForward(tree);

    expect(stack()).toEqual(['Home', 'CodeCompletionExercise']);
    expect(top().params?.activity?.id).toBe(2);
    act(() => tree.unmount());
  });

  it('works out the lesson after a lesson from the course in memory', () => {
    const lessons = course(['multiple_choice', 'code_organization']);
    const after = (id: number) =>
      lessonAfter(pathAfter(lessons, id), id)?.activity.id ?? null;
    expect(after(1)).toBe(2);
    expect(after(3)).toBeNull();
    // A lesson that isn't in the course, or no course: nowhere to go.
    expect(after(9)).toBeNull();
    expect(lessonAfter(pathAfter(null, 1), 1)).toBeNull();
  });
});

describe('an explanation the app cannot show', () => {
  it.each([
    ['no steps', {steps: undefined}],
    ['an empty list of steps', {steps: []}],
    ['a step without a title', {steps: [{text: 'Só o texto.'}]}],
    ['a step without text', {steps: [{title: 'Só o título', text: ' '}]}],
    ['steps that are not objects', {steps: ['um', null]}],
    ['another kind', {template_name: 'multiple_choice'}],
  ])('says so when it has %s', async (_name, broken) => {
    server.lesson = ok({...explanation, ...broken});
    const tree = await open();
    const page = screen(tree);

    expect(texts(page)).toContain(
      'Este tipo de lição ainda não está disponível no app.',
    );
    expect(page.findAllByProps({testID: 'explanation-footer'})).toHaveLength(0);
    await act(async () => page.findByType(DefaultButton).props.onPress());
    expect(stack()).toEqual(['Home']);
    expect(post).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('says it did not load, and loads it again', async () => {
    server.lesson = fails;
    const tree = await open();

    expect(texts(screen(tree))).toContain('Não foi possível carregar a lição.');
    server.lesson = ok(explanation);
    await act(async () =>
      screen(tree).findByType(DefaultButton).props.onPress(),
    );
    expect(texts(screen(tree))).toContain('Passo 1 de 3');
    act(() => tree.unmount());
  });
});
