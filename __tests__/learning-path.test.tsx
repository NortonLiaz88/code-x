import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {
  AccessibilityInfo,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {ActivityType, CourseLevel, Language} from '../src/enums';
import {Activity} from '../src/models/course';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {PathPage} from '../src/modules/Home/pages/PathPage';
import {CoursesPage} from '../src/modules/Home/pages/CoursesPage';
import {
  fitsBesideTitle,
  PathHeader,
} from '../src/modules/Home/components/PathHeader';
import {
  buildPath,
  courseProgressText,
  diamondsText,
  lessonCaption,
  lessonSpokenName,
  sectionProgressText,
} from '../src/modules/Home/utils/path';
import {renderLanguageIcon} from '../src/modules/Home/components/LanguageIcons';
import {LANGUAGES} from '../src/modules/SignUp/steps';
import {languageName} from '../src/utils/programming';
import {AppHeader} from '../src/components/AppHeader';
import DefaultButton from '../src/components/DefaultButton';
import {Pulse} from '../src/components/Pulse';
import {RestingLogi} from '../src/components/RestingLogi';
import {HomeStackScreen} from '../src/routes/home.stack.routes';
import {registerFeedbackPlayer} from '../src/hooks/useFeedback';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
// Used by the language icons: Jest can't load it as it is published.
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));

// The path and "Trocar de curso" run for real, inside the app's own Home
// stack under a tab navigator, with the course provider around them. Only
// the API is replaced: `server` answers like code-x-node-api.
type Tree = renderer.ReactTestRenderer;
type Node = renderer.ReactTestInstance;
type Reply = () => Promise<{data: unknown}>;

const ok =
  (data: unknown): Reply =>
  async () => ({data});
const fails: Reply = async () => {
  throw new Error('Network Error');
};
const notFound: Reply = async () => {
  throw Object.assign(new Error('Not Found'), {response: {status: 404}});
};
/** An answer that arrives when the test says so. */
const later = () => {
  let arrive!: (data: unknown) => void;
  const reply: Reply = () =>
    new Promise(resolve => (arrive = data => resolve({data})));
  return {reply, arrive: (data: unknown) => act(async () => arrive(data))};
};

const TOPICS = [
  'Variables and Data Types',
  'Control Structures',
  'Functions and Methods',
];
const KINDS = [
  ActivityType.multiple_choice,
  ActivityType.code_completion_exercise,
  ActivityType.code_organization,
];

/** Lesson `id` of a course where the first `done` lessons are finished. */
const lesson = (id: number, done: number, more: Partial<Activity> = {}) =>
  ({
    id,
    name: `Atividade ${id}`,
    type: KINDS[(id - 1) % 3],
    referenceId: `ref-${id}`,
    courseId: 1,
    position: id,
    topic: TOPICS[Math.floor((id - 1) / 5)] ?? null,
    enabled: id <= done + 1,
    finished: id <= done,
    revealed: false,
    ...more,
  } as Activity);

const lessons = (
  total: number,
  done: number,
  more: Record<number, Partial<Activity>> = {},
) =>
  Array.from({length: total}, (_, index) =>
    lesson(index + 1, done, more[index + 1]),
  );

const python = (
  activities: Activity[] = lessons(15, 7),
  more: object = {},
) => ({
  id: 1,
  name: 'Python',
  language: 'Python',
  level: 'beginner',
  activities,
  ...more,
});

const profile = (diamonds: number) => ({
  id: 1,
  diamonds,
  progress: {accumulatedDiamonds: diamonds},
});

/** GET /courses: the four languages at three levels; Python has lessons. */
const courseList = (
  active: [string, string] | null = ['Python', 'beginner'],
  languages = ['Python', 'JavaScript', 'Java', 'CPlusPlus'],
) =>
  languages.flatMap((language, i) =>
    ['beginner', 'intermediate', 'advanced'].map((level, j) => ({
      id: i * 3 + j + 1,
      name: language,
      language,
      level,
      lessons: language === 'Python' && level !== 'advanced' ? 15 : 0,
      finished: 0,
      active: !!active && active[0] === language && active[1] === level,
    })),
  );

const server = {
  course: ok(python()),
  profile: ok(profile(70)),
  courses: ok(courseList()),
  change: ok(python()) as (body: any) => Promise<{data: unknown}>,
};

let get: jest.SpiedFunction<typeof api.get>;
let put: jest.SpiedFunction<typeof api.put>;
let announce: jest.SpiedFunction<
  typeof AccessibilityInfo.announceForAccessibility
>;
let taps = 0;

const courseRequests = () =>
  get.mock.calls.filter(call => call[0] === '/courses/active').length;

beforeEach(() => {
  server.course = ok(python());
  server.profile = ok(profile(70));
  server.courses = ok(courseList());
  // Like the API: that course becomes the active one, and is the answer.
  server.change = async body => {
    const data = {
      id: 9,
      name: body.language,
      language: body.language,
      level: body.level,
      activities: [],
    };
    server.course = ok(data);
    return {data};
  };
  get = jest
    .spyOn(api, 'get')
    .mockImplementation(((url: string) =>
      url === '/courses/active'
        ? server.course()
        : url === '/profile/me'
        ? server.profile()
        : url === '/courses'
        ? server.courses()
        : fails()) as never);
  put = jest
    .spyOn(api, 'put')
    .mockImplementation(((_url: string, body: unknown) =>
      server.change(body)) as never);
  jest.spyOn(api, 'post').mockImplementation(fails as never);
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {});
  // React Native's Jest setup already made it a mock, which keeps its
  // calls from one test to the next.
  announce.mockClear();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
  taps = 0;
  registerFeedbackPlayer('haptics', event => {
    taps += event === 'selected' ? 1 : 0;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

const Tab = createBottomTabNavigator();
let ref = createNavigationContainerRef<any>();

/** Opens the app's tabs on the path and waits for its first load. */
const open = async () => {
  ref = createNavigationContainerRef<any>();
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(
      <HomeProvider>
        <NavigationContainer ref={ref}>
          <Tab.Navigator screenOptions={{headerShown: false}}>
            <Tab.Screen name="HomeStack" component={HomeStackScreen} />
            <Tab.Screen name="Chat">{() => null}</Tab.Screen>
          </Tab.Navigator>
        </NavigationContainer>
      </HomeProvider>,
    );
  });
  return tree;
};

/** The names of the screens in the Home stack, and the open tab. */
const stack = () => {
  const tabs = ref.getRootState()!;
  const home = tabs.routes[0]!.state;
  return {
    tab: tabs.routes[tabs.index]!.name,
    screens: (home?.routes ?? [{name: 'Home'}]).map(
      (route: {name: string}) => route.name,
    ),
    top: home?.routes[home.routes.length - 1] as
      | {name: string; params?: {activity?: Activity}}
      | undefined,
  };
};

// A stack keeps the screens under the top one mounted, so each question
// is asked of one screen.
const path = (tree: Tree) => tree.root.findByType(PathPage);
const courses = (tree: Tree) => tree.root.findByType(CoursesPage);

const texts = (node: Node) =>
  node
    .findAllByType(Text)
    .map(text => text.props.children)
    .filter((child): child is string => typeof child === 'string');

/** The outermost node with this testID, or undefined. */
const find = (node: Node, testID: string) =>
  node.findAll(
    each =>
      each.props.testID === testID && each.parent?.props.testID !== testID,
  )[0];
const control = (node: Node, testID: string) => find(node, testID)!;
const press = (node: Node, testID: string) =>
  act(async () => control(node, testID).props.onPress());
const spoken = (node: Node, testID: string) =>
  control(node, testID).props.accessibilityLabel;
const headers = (node: Node) =>
  node
    .findAll(
      each =>
        each.props.accessibilityRole === 'header' &&
        typeof each.props.children === 'string' &&
        each.parent?.props.accessibilityRole !== 'header',
    )
    .map(each => each.props.children);

const openCourses = async (tree: Tree) => {
  await press(path(tree), 'path-change-course');
  return courses(tree);
};
const radio = (node: Node, group: 'language' | 'level', value: string) =>
  control(node, `courses-${group}-${value}`).props;
const checked = (node: Node, group: 'language' | 'level') =>
  node
    .findAll(
      each =>
        each.props.accessibilityRole === 'radio' &&
        each.parent?.props.accessibilityRole !== 'radio' &&
        String(each.props.testID).startsWith(`courses-${group}-`) &&
        each.props.accessibilityState.checked,
    )
    .map(each => each.props.accessibilityLabel);
const useButton = (node: Node) =>
  node
    .findAllByType(DefaultButton)
    .find(button => button.props.testID === 'courses-use')!.props;

describe('the lessons of a course', () => {
  it('numbers them through the whole course, in sections by topic', () => {
    const built = buildPath(lessons(15, 7));

    expect(built.sections.map(section => section.title)).toEqual([
      'Variáveis e Tipos de Dados',
      'Estruturas de Controle',
      'Funções e Métodos',
    ]);
    expect(
      built.sections.map(section => section.lessons.map(each => each.number)),
    ).toEqual([
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9, 10],
      [11, 12, 13, 14, 15],
    ]);
    expect(built.sections.map(section => section.finished)).toEqual([5, 2, 0]);
    expect([built.finished, built.total]).toEqual([7, 15]);
  });

  it('starts a new section when a topic comes back', () => {
    const topics = ['Recursion', 'Recursion', 'Data Structures', 'Recursion'];
    const built = buildPath(
      topics.map((topic, index) => lesson(index + 1, 1, {topic})),
    );

    expect(built.sections.map(section => section.title)).toEqual([
      'Recursão',
      'Estruturas de Dados',
      'Recursão',
    ]);
    expect(
      built.sections.map(section => section.lessons.map(each => each.number)),
    ).toEqual([[1, 2], [3], [4]]);
    // Each section has its own key, also the two with the same topic.
    expect(new Set(built.sections.map(section => section.key)).size).toBe(3);
  });

  it('keeps lessons without a topic together, with no title', () => {
    const built = buildPath([
      lesson(1, 1, {topic: null}),
      lesson(2, 1, {topic: undefined}),
      lesson(3, 1, {topic: '  '}),
      lesson(4, 1, {topic: 'Recursion'}),
      // A topic the app has no translation for is shown as it came.
      lesson(5, 1, {topic: 'Quantum Computing'}),
    ]);

    expect(built.sections.map(section => section.title)).toEqual([
      null,
      'Recursão',
      'Quantum Computing',
    ]);
    expect(built.sections[0]!.lessons).toHaveLength(3);
  });

  it('makes the first open, unfinished lesson the current one', () => {
    // Lesson 3 was reopened by a change of order; 10 opened early.
    const built = buildPath(
      lessons(15, 7, {
        3: {finished: false},
        10: {enabled: true},
        // The answer was shown: finished for the path.
        5: {finished: false, revealed: true},
      }),
    );
    const status = (number: number) =>
      built.sections
        .flatMap(section => section.lessons)
        .find(each => each.number === number)!.status;

    expect(built.current?.number).toBe(3);
    expect(status(3)).toBe('current');
    expect(status(5)).toBe('done');
    expect(status(8)).toBe('open');
    expect(status(9)).toBe('locked');
    expect(status(10)).toBe('open');
    expect(built.finished).toBe(6);
    expect(built.allDone).toBe(false);
  });

  it('has no current lesson once all are finished, or when there are none', () => {
    expect(buildPath(lessons(3, 3))).toMatchObject({
      current: null,
      allDone: true,
    });
    expect(buildPath([])).toMatchObject({
      sections: [],
      current: null,
      allDone: false,
    });
    expect(buildPath(undefined).total).toBe(0);
  });

  it('says each state and kind in words', () => {
    const [done, current, opened, locked] = buildPath([
      lesson(1, 1),
      lesson(2, 1),
      lesson(3, 1, {enabled: true}),
      lesson(4, 1),
    ]).sections[0]!.lessons;

    expect(lessonCaption(done!)).toBe('Concluída · Múltipla escolha');
    expect(lessonCaption(opened!)).toBe('Aberta · Ordenar o código');
    expect(lessonCaption(locked!)).toBe('Bloqueada · abre depois da lição 3');
    expect(lessonSpokenName(done!)).toBe(
      'Lição 1, Concluída, Múltipla escolha',
    );
    expect(lessonSpokenName(current!)).toBe(
      'Lição 2, Lição atual, Completar o código',
    );
    expect(lessonSpokenName(opened!)).toBe('Lição 3, Aberta, Ordenar o código');
    expect(lessonSpokenName(locked!)).toBe(
      'Lição 4, Bloqueada, abre depois da lição 3, Múltipla escolha',
    );
    // A first lesson that is locked has no lesson before it to name.
    const first = buildPath([lesson(1, 0, {enabled: false})]).sections[0]!
      .lessons[0]!;
    expect(lessonCaption(first)).toBe('Bloqueada');
  });

  it('gets its plurals right', () => {
    expect(courseProgressText(7, 15)).toBe('7 de 15 lições concluídas');
    expect(courseProgressText(1, 15)).toBe('1 de 15 lições concluídas');
    expect(courseProgressText(1, 1)).toBe('1 de 1 lição concluída');
    expect(courseProgressText(0, 1)).toBe('0 de 1 lição concluída');
    expect(sectionProgressText(2, 5)).toBe('2 de 5 concluídas');
    expect(sectionProgressText(1, 1)).toBe('1 de 1 concluída');
    expect(diamondsText(1)).toBe('1 diamante');
    expect(diamondsText(0)).toBe('0 diamantes');
    expect(diamondsText(70)).toBe('70 diamantes');
  });
});

describe('the learning path', () => {
  it('shows the course, its progress and the diamonds', async () => {
    const tree = await open();
    const screen = path(tree);

    const header = screen.findByType(PathHeader).props;
    expect(header.title).toBe('Python');
    expect(header.subtitle).toBe('Nível iniciante');
    expect(texts(screen)).toContain('Trocar de curso');
    expect(texts(screen)).toContain('7 de 15 lições concluídas');
    expect(texts(screen)).toContain('70 diamantes');
    // Headings a screen reader can jump between.
    expect(headers(screen)).toEqual([
      'Python',
      'Variáveis e Tipos de Dados',
      'Estruturas de Controle',
      'Funções e Métodos',
    ]);
    expect(texts(screen)).toEqual(
      expect.arrayContaining([
        '5 de 5 concluídas',
        '2 de 5 concluídas',
        '0 de 5 concluídas',
      ]),
    );
    act(() => tree.unmount());
  });

  it.each([
    ['intermediate', 'Nível intermediário'],
    ['advanced', 'Nível avançado'],
    ['expert', undefined],
  ])('names the level %s', async (level, name) => {
    server.course = ok(python(lessons(2, 0), {level}));
    const tree = await open();

    expect(path(tree).findByType(PathHeader).props.subtitle).toBe(name);
    act(() => tree.unmount());
  });

  it('tells the states apart in words, for the eye and for a screen reader', async () => {
    server.course = ok(python(lessons(15, 7, {10: {enabled: true}})));
    const tree = await open();
    const screen = path(tree);

    // Finished: a button that opens it again.
    const done = control(screen, 'path-lesson-7').props;
    expect(done.accessibilityRole).toBe('button');
    expect(done.accessibilityLabel).toBe(
      'Lição 7, Concluída, Múltipla escolha',
    );
    expect(done.accessibilityHint).toBe('Abre a lição para fazer de novo.');
    expect(texts(control(screen, 'path-lesson-7'))).toEqual([
      'Lição 7',
      'Concluída · Múltipla escolha',
    ]);

    // Current: its words are one item, and it has the only main button.
    expect(spoken(screen, 'path-lesson-8-words')).toBe(
      'Lição 8, Lição atual, Completar o código',
    );
    expect(control(screen, 'path-lesson-8-words').props.accessible).toBe(true);
    expect(texts(control(screen, 'path-lesson-8'))).toEqual([
      'Lição atual',
      'Lição 8',
      'Completar o código',
      'Começar a lição 8',
    ]);
    expect(
      screen.findAllByType(DefaultButton).map(button => button.props.title),
    ).toEqual(['Começar a lição 8']);

    // Locked: says why, and can't be pressed.
    const locked = control(screen, 'path-lesson-9').props;
    expect(locked.accessible).toBe(true);
    expect(locked.accessibilityLabel).toBe(
      'Lição 9, Bloqueada, abre depois da lição 8, Ordenar o código',
    );
    expect(locked.onPress).toBeUndefined();
    expect(locked.accessibilityRole).toBeUndefined();
    expect(texts(control(screen, 'path-lesson-9'))).toEqual([
      'Lição 9',
      'Bloqueada · abre depois da lição 8',
    ]);

    // Open but not the current one: a button too.
    const opened = control(screen, 'path-lesson-10').props;
    expect(opened.accessibilityRole).toBe('button');
    expect(opened.accessibilityLabel).toBe(
      'Lição 10, Aberta, Múltipla escolha',
    );
    expect(opened.accessibilityHint).toBe('Abre a lição.');
    expect(texts(control(screen, 'path-lesson-10'))).toEqual([
      'Lição 10',
      'Aberta · Múltipla escolha',
    ]);
    act(() => tree.unmount());
  });

  it('leaves the diamonds out while there is no profile', async () => {
    server.profile = fails;
    const tree = await open();

    expect(texts(path(tree))).toContain('7 de 15 lições concluídas');
    expect(find(path(tree), 'path-diamonds')).toBeUndefined();
    act(() => tree.unmount());
  });

  it('shows the diamonds of a profile without progress', async () => {
    server.profile = ok({id: 1, diamonds: 1});
    const tree = await open();

    expect(texts(path(tree))).toContain('1 diamante');
    act(() => tree.unmount());
  });

  it('has no section title for lessons without a topic', async () => {
    server.course = ok(
      python(lessons(4, 1).map(each => ({...each, topic: undefined}))),
    );
    const tree = await open();
    const screen = path(tree);

    expect(headers(screen)).toEqual(['Python']);
    expect(texts(screen)).not.toContain('1 de 4 concluídas');
    expect(texts(screen)).toContain('1 de 4 lições concluídas');
    expect(texts(screen)).toContain('Lição 4');
    act(() => tree.unmount());
  });

  it('says calmly that every lesson is finished, and offers another course', async () => {
    server.course = ok(python(lessons(6, 6)));
    const tree = await open();
    const screen = path(tree);

    expect(texts(screen)).toContain('Você concluiu as lições deste curso.');
    expect(texts(screen)).toContain('6 de 6 lições concluídas');
    expect(find(screen, 'path-start')).toBeUndefined();
    expect(texts(screen)).not.toContain('Lição atual');
    // A finished lesson can still be done again.
    expect(control(screen, 'path-lesson-6').props.onPress).toBeDefined();

    await press(screen, 'path-all-done-change');
    expect(stack().screens).toEqual(['Home', 'Courses']);
    act(() => tree.unmount());
  });

  it.each([
    [1, 'MultipleChoiceExercise'],
    [2, 'CodeCompletionExercise'],
    [3, 'CodeOrderingExercise'],
  ])('takes lesson %i to %s', async (number, screenName) => {
    // Three finished lessons, one of each kind.
    server.course = ok(python(lessons(6, 3)));
    const tree = await open();

    await press(path(tree), `path-lesson-${number}`);

    expect(stack().screens).toEqual(['Home', screenName]);
    expect(stack().top?.params?.activity).toMatchObject({
      id: number,
      referenceId: `ref-${number}`,
    });
    act(() => tree.unmount());
  });

  it('opens a notice for a kind of lesson the app does not know', async () => {
    server.course = ok(
      python(lessons(6, 3, {2: {type: 'trace_the_code' as ActivityType}})),
    );
    const tree = await open();

    await press(path(tree), 'path-lesson-2');

    expect(stack().screens).toEqual(['Home', 'LessonUnavailable']);
    expect(texts(tree.root)).toContain(
      'Este tipo de lição ainda não está disponível no app.',
    );
    act(() => tree.unmount());
  });

  it('starts the current lesson from its button', async () => {
    const tree = await open();

    await press(path(tree), 'path-start');

    expect(stack().screens).toEqual(['Home', 'CodeCompletionExercise']);
    expect(stack().top?.params?.activity?.id).toBe(8);
    act(() => tree.unmount());
  });

  describe('scrolling', () => {
    const scroller = (tree: Tree) =>
      path(tree)
        .findAllByType(ScrollView)
        .find(node => node.props.testID === 'path-list')!;
    const scrollTo = (tree: Tree) =>
      scroller(tree).instance.scrollTo as jest.Mock;
    /** Layout events as the list reports them, then the wait it makes. */
    const layout = async (tree: Tree, places: Record<string, number>) => {
      for (const [testID, y] of Object.entries(places)) {
        act(() =>
          control(path(tree), testID).props.onLayout({
            nativeEvent: {layout: {y}},
          }),
        );
      }
      await act(async () => {
        await new Promise<void>(resolve => setTimeout(resolve, 5));
      });
    };
    const PLACES = {
      'path-section-6': 400,
      'path-card-6': 28,
      'path-current': 122,
    };
    const refocus = async () => {
      await act(async () => ref.navigate('Chat'));
      await act(async () => ref.navigate('HomeStack'));
    };

    it('opens with the current lesson in view, once, without animation', async () => {
      const tree = await open();
      scrollTo(tree).mockClear();

      // Not before every place is known.
      await layout(tree, {'path-section-6': 400});
      expect(scrollTo(tree)).not.toHaveBeenCalled();

      await layout(tree, PLACES);
      expect(scrollTo(tree)).toHaveBeenCalledTimes(1);
      // The lesson before it stays in view above it.
      expect(scrollTo(tree)).toHaveBeenCalledWith({
        y: 400 + 28 + 122 - 76,
        animated: false,
      });

      // The list is laid out again, as when the student scrolls or a
      // font loads: it stays where it is.
      await layout(tree, PLACES);
      expect(scrollTo(tree)).toHaveBeenCalledTimes(1);
      act(() => tree.unmount());
    });

    it('stays put on a refresh that changes nothing', async () => {
      const tree = await open();
      await layout(tree, PLACES);
      scrollTo(tree).mockClear();
      const before = courseRequests();

      await refocus();
      expect(courseRequests()).toBe(before + 1);
      await layout(tree, PLACES);

      expect(scrollTo(tree)).not.toHaveBeenCalled();
      act(() => tree.unmount());
    });

    it('moves to the next lesson when the student comes back having opened it', async () => {
      const tree = await open();
      await layout(tree, PLACES);
      scrollTo(tree).mockClear();

      server.course = ok(python(lessons(15, 8)));
      await refocus();
      expect(texts(path(tree))).toContain('Começar a lição 9');
      await layout(tree, {...PLACES, 'path-current': 182});

      expect(scrollTo(tree)).toHaveBeenCalledTimes(1);
      expect(scrollTo(tree)).toHaveBeenCalledWith({
        y: 400 + 28 + 182 - 76,
        animated: false,
      });
      act(() => tree.unmount());
    });

    it('finds a lesson that becomes current in a section that did not move', async () => {
      server.course = ok(python(lessons(15, 9)));
      const tree = await open();
      // Every section says where it is when the list is first laid out.
      await layout(tree, {
        ...PLACES,
        'path-section-11': 800,
        'path-card-11': 30,
      });
      scrollTo(tree).mockClear();

      server.course = ok(python(lessons(15, 10)));
      await refocus();
      // Only the new current lesson is measured.
      await layout(tree, {'path-current': 0});

      expect(scrollTo(tree)).toHaveBeenCalledTimes(1);
      expect(scrollTo(tree)).toHaveBeenCalledWith({
        y: 800 + 30 + 0 - 76,
        animated: false,
      });
      act(() => tree.unmount());
    });

    it('brings the closing card into view when all is finished', async () => {
      server.course = ok(python(lessons(6, 6)));
      const tree = await open();
      scrollTo(tree).mockClear();

      await layout(tree, {'path-all-done': 900});

      expect(scrollTo(tree)).toHaveBeenCalledTimes(1);
      expect(scrollTo(tree)).toHaveBeenCalledWith({
        y: 900 - 76,
        animated: false,
      });
      act(() => tree.unmount());
    });
  });

  it('says it is loading, in words', async () => {
    const course = later();
    server.course = course.reply;
    const tree = await open();
    const screen = path(tree);

    expect(texts(screen)).toEqual(['Início', 'Carregando a trilha…']);
    expect(screen.findAllByType(Pulse)).toHaveLength(1);
    const words = screen
      .findAllByType(Text)
      .find(text => text.props.children === 'Carregando a trilha…')!;
    expect(words.props.accessibilityLiveRegion).toBe('polite');
    // Nothing to change yet.
    expect(find(screen, 'path-change-course')).toBeUndefined();

    await course.arrive(python());
    expect(texts(screen)).not.toContain('Carregando a trilha…');
    expect(texts(screen)).toContain('Começar a lição 8');
    act(() => tree.unmount());
  });

  it('says so when the course cannot be loaded, once, and loads on retry', async () => {
    server.course = fails;
    const late = later();
    server.profile = late.reply;
    const tree = await open();
    const screen = path(tree);

    expect(texts(screen)).toEqual([
      'Início',
      'Não foi possível carregar a trilha.',
      'Tentar de novo',
      'Relatar um problema',
    ]);
    expect(screen.findAllByType(RestingLogi)).toHaveLength(1);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(
      'Não foi possível carregar a trilha.',
    );

    // The screen drawing again, here for the profile, doesn't repeat it.
    await late.arrive(profile(70));
    expect(announce).toHaveBeenCalledTimes(1);

    server.course = ok(python());
    await press(screen, 'path-notice-action');
    expect(texts(screen)).toContain('Começar a lição 8');
    expect(texts(screen)).not.toContain('Não foi possível carregar a trilha.');
    act(() => tree.unmount());
  });

  it('brings the diamonds back too when trying again after a start with no network', async () => {
    server.course = fails;
    server.profile = fails;
    const tree = await open();
    const screen = path(tree);
    expect(texts(screen)).toContain('Não foi possível carregar a trilha.');

    server.course = ok(python());
    server.profile = ok(profile(70));
    const again = screen
      .findAllByType(DefaultButton)
      .find(button => button.props.title === 'Tentar de novo')!;
    await act(async () => again.props.onPress());

    expect(texts(screen)).toEqual(
      expect.arrayContaining(['7 de 15 lições concluídas', '70 diamantes']),
    );
    act(() => tree.unmount());
  });

  it('keeps the path on screen when a refresh fails, and says so', async () => {
    const tree = await open();
    const screen = path(tree);
    announce.mockClear();

    server.course = fails;
    await act(async () => ref.navigate('Chat'));
    await act(async () => ref.navigate('HomeStack'));

    expect(texts(screen)).toContain('Começar a lição 8');
    expect(texts(screen)).toContain('7 de 15 lições concluídas');
    expect(texts(screen)).toContain(
      'Não foi possível atualizar a trilha. Ela pode estar desatualizada.',
    );
    expect(screen.findAllByType(RestingLogi)).toHaveLength(0);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(
      'Não foi possível atualizar a trilha. Ela pode estar desatualizada.',
    );

    server.course = ok(python(lessons(15, 8)));
    server.profile = ok(profile(80));
    await press(screen, 'path-stale-retry');
    expect(find(screen, 'path-stale')).toBeUndefined();
    expect(texts(screen)).toContain('Começar a lição 9');
    expect(texts(screen)).toContain('80 diamantes');
    act(() => tree.unmount());
  });

  it('keeps the path on screen, with no loading sign, while it refreshes', async () => {
    const tree = await open();
    const screen = path(tree);

    const course = later();
    server.course = course.reply;
    await act(async () => ref.navigate('Chat'));
    await act(async () => ref.navigate('HomeStack'));

    expect(texts(screen)).toContain('Começar a lição 8');
    expect(screen.findAllByType(Pulse)).toHaveLength(0);
    await course.arrive(python(lessons(15, 8)));
    expect(texts(screen)).toContain('Começar a lição 9');
    act(() => tree.unmount());
  });

  it('says when a course has no lessons yet, and goes to the tutor', async () => {
    server.course = ok({
      id: 4,
      name: 'Kotlin',
      language: 'Kotlin',
      level: 'beginner',
      activities: [],
    });
    const tree = await open();
    const screen = path(tree);

    expect(texts(screen)).toEqual([
      'Kotlin',
      'Nível iniciante',
      'Trocar de curso',
      'Este curso ainda não tem lições',
      'Quando houver, elas aparecem aqui. Você pode escolher outro curso.',
      'Enquanto isso, você pode tirar dúvidas de Kotlin com o tutor.',
      'Conversar com o tutor',
    ]);
    expect(headers(screen)).toEqual([
      'Kotlin',
      'Este curso ainda não tem lições',
    ]);

    await press(screen, 'path-talk');
    expect(stack().tab).toBe('Chat');
    act(() => tree.unmount());
  });

  it('treats a course without a list of lessons as one with none', async () => {
    server.course = ok({id: 4, name: 'Java', language: 'Java'});
    const tree = await open();

    expect(texts(path(tree))).toContain('Este curso ainda não tem lições');
    act(() => tree.unmount());
  });

  it('offers to choose a course when the student has none', async () => {
    server.course = notFound;
    server.courses = ok(courseList(null));
    const tree = await open();
    const screen = path(tree);

    expect(texts(screen)).toEqual([
      'Início',
      'Você ainda não tem um curso.',
      'Escolher um curso',
    ]);
    // Not an error: the end of the loading, in the screen's own words.
    expect(announce.mock.calls).toEqual([['Você ainda não tem um curso.']]);

    await press(screen, 'path-notice-action');
    expect(stack().screens).toEqual(['Home', 'Courses']);
    // Nothing is chosen for them.
    expect(checked(courses(tree), 'language')).toEqual([]);
    expect(checked(courses(tree), 'level')).toEqual([]);
    expect(useButton(courses(tree)).disabled).toBe(true);
    act(() => tree.unmount());
  });

  it('drops a course the student no longer has', async () => {
    const tree = await open();
    server.course = notFound;
    await act(async () => ref.navigate('Chat'));
    await act(async () => ref.navigate('HomeStack'));

    expect(texts(path(tree))).toContain('Você ainda não tem um curso.');
    expect(texts(path(tree))).not.toContain('Começar a lição 8');
    act(() => tree.unmount());
  });

  describe('header', () => {
    const window = (width: number, fontScale = 1) =>
      jest
        .spyOn(Dimensions, 'get')
        .mockReturnValue({width, height: 800, scale: 2, fontScale});
    const bar = (tree: Tree) =>
      StyleSheet.flatten(control(path(tree), 'path-header').props.style);

    it('has the button beside the course from 320 dp up', async () => {
      window(320);
      server.course = ok(
        python(lessons(2, 0), {language: 'JavaScript', level: 'intermediate'}),
      );
      const tree = await open();

      expect(bar(tree).flexDirection).toBe('row');
      act(() => tree.unmount());
    });

    it('puts the button under the course with a large font', async () => {
      window(360, 2);
      const tree = await open();

      expect(bar(tree).flexDirection).toBe('column');
      // Nothing is cut: the texts may take more lines.
      path(tree)
        .findByType(PathHeader)
        .findAllByType(Text)
        .forEach(text => expect(text.props.numberOfLines).toBeUndefined());
      act(() => tree.unmount());
    });

    it('knows when the button fits', () => {
      const button = 'Trocar de curso';
      const longest = ['JavaScript', 'Nível intermediário'];
      expect(fitsBesideTitle(longest, button, 320, 1)).toBe(true);
      expect(fitsBesideTitle(longest, button, 390, 1.3)).toBe(true);
      expect(fitsBesideTitle(longest, button, 320, 1.3)).toBe(false);
      expect(
        fitsBesideTitle(['Python', 'Nível iniciante'], button, 360, 2),
      ).toBe(false);
    });
  });
});

describe('changing course', () => {
  it('says it is loading, then opens with the student’s course chosen', async () => {
    const list = later();
    server.courses = list.reply;
    const tree = await open();
    const screen = await openCourses(tree);

    expect(stack().screens).toEqual(['Home', 'Courses']);
    expect(screen.findByType(AppHeader).props.title).toBe('Trocar de curso');
    expect(texts(screen)).toContain('Carregando os cursos…');
    expect(screen.findAllByType(Pulse)).toHaveLength(1);

    await list.arrive(courseList(['Python', 'intermediate']));

    expect(checked(screen, 'language')).toEqual(['Python']);
    expect(checked(screen, 'level')).toEqual(['Intermediário']);
    expect(headers(screen)).toEqual(['Trocar de curso', 'Linguagem', 'Nível']);
    expect(texts(screen)).toContain(
      'Seu progresso em cada curso fica guardado. Você pode voltar quando quiser.',
    );
    act(() => tree.unmount());
  });

  it('offers the languages of sign-up and three levels, as radio buttons', async () => {
    const tree = await open();
    const screen = await openCourses(tree);

    const groups = screen.findAll(
      node =>
        node.props.accessibilityRole === 'radiogroup' &&
        node.parent?.props.accessibilityRole !== 'radiogroup',
    );
    // Named by the heading above each. A name on the group as well would
    // make TalkBack stop there and say it twice.
    expect(groups.map(group => group.props.accessibilityLabel)).toEqual([
      undefined,
      undefined,
    ]);
    expect(texts(screen)).toEqual(
      expect.arrayContaining(['Linguagem', 'Nível']),
    );
    const radios = (group: Node) =>
      group
        .findAll(
          node =>
            node.props.accessibilityRole === 'radio' &&
            node.parent?.props.accessibilityRole !== 'radio',
        )
        .map(node => node.props.accessibilityLabel);
    expect(radios(groups[0]!)).toEqual(LANGUAGES.map(option => option.label));
    expect(radios(groups[0]!)).toEqual(['Python', 'JavaScript', 'Java', 'C++']);
    expect(radios(groups[1]!)).toEqual([
      'Iniciante',
      'Intermediário',
      'Avançado',
    ]);
    act(() => tree.unmount());
  });

  it('says which languages and levels have lessons', async () => {
    const tree = await open();
    const screen = await openCourses(tree);
    const hint = (group: 'language' | 'level', value: string) =>
      radio(screen, group, value).accessibilityHint;

    expect(hint('language', 'Python')).toBe('Lições prontas');
    expect(hint('language', 'Java')).toBe(
      'Ainda sem lições. O tutor já ajuda.',
    );
    expect(texts(screen)).toContain('Ainda sem lições. O tutor já ajuda.');
    // Python has lessons, but not at the advanced level.
    expect(hint('level', 'beginner')).toBe(
      'Os primeiros passos: mostrar na tela, valores e variáveis',
    );
    expect(hint('level', 'intermediate')).toBe(
      'Objetos, recursão e estruturas de dados',
    );
    expect(hint('level', 'advanced')).toBe('Ainda sem lições');

    // A language without lessons already says so: the levels say what
    // they will teach.
    await press(screen, 'courses-language-Java');
    expect(checked(screen, 'language')).toEqual(['Java']);
    expect(hint('level', 'beginner')).toBe(
      'Os primeiros passos: mostrar na tela, valores e variáveis',
    );
    expect(hint('level', 'advanced')).toBe(
      'Complexidade, padrões e código funcional',
    );
    act(() => tree.unmount());
  });

  it('also shows the student’s language when it is another one', async () => {
    server.course = ok({
      id: 4,
      name: 'Kotlin',
      language: 'Kotlin',
      level: 'advanced',
      activities: [],
    });
    server.courses = ok(
      courseList(
        ['Kotlin', 'advanced'],
        ['Python', 'JavaScript', 'Java', 'CPlusPlus', 'Kotlin', 'Ruby'],
      ),
    );
    const tree = await open();
    const screen = await openCourses(tree);

    expect(checked(screen, 'language')).toEqual(['Kotlin']);
    expect(checked(screen, 'level')).toEqual(['Avançado']);
    expect(radio(screen, 'language', 'Kotlin').accessibilityHint).toBe(
      'Ainda sem lições. O tutor já ajuda.',
    );
    // Only theirs is added, not every language the API knows.
    expect(find(screen, 'courses-language-Ruby')).toBeUndefined();
    act(() => tree.unmount());
  });

  it('answers each choice with a light tap', async () => {
    const tree = await open();
    const screen = await openCourses(tree);

    await press(screen, 'courses-language-Java');
    await press(screen, 'courses-level-advanced');

    expect(taps).toBe(2);
    expect(checked(screen, 'language')).toEqual(['Java']);
    expect(checked(screen, 'level')).toEqual(['Avançado']);
    act(() => tree.unmount());
  });

  it('changes course and shows the new one at once', async () => {
    const tree = await open();
    const screen = await openCourses(tree);
    await press(screen, 'courses-language-JavaScript');
    await press(screen, 'courses-level-intermediate');
    // The answer to the change is all the app has: the refresh the path
    // makes when it shows again doesn't answer.
    server.change = ok({
      id: 9,
      name: 'JavaScript',
      language: 'JavaScript',
      level: 'intermediate',
      activities: [],
    });
    server.course = later().reply;

    await act(async () => useButton(screen).onPress());

    expect(put).toHaveBeenCalledTimes(1);
    expect(put).toHaveBeenCalledWith('/courses/active', {
      language: 'JavaScript',
      level: 'intermediate',
    });
    expect(stack().screens).toEqual(['Home']);
    expect(texts(path(tree))).toEqual([
      'JavaScript',
      'Nível intermediário',
      'Trocar de curso',
      'Este curso ainda não tem lições',
      'Quando houver, elas aparecem aqui. Você pode escolher outro curso.',
      'Enquanto isso, você pode tirar dúvidas de JavaScript com o tutor.',
      'Conversar com o tutor',
    ]);
    act(() => tree.unmount());
  });

  it('is not undone by a refresh that began before the change', async () => {
    const tree = await open();
    // A refresh of the old course is still on its way.
    const slow = later();
    server.course = slow.reply;
    await act(async () => ref.navigate('Chat'));
    await act(async () => ref.navigate('HomeStack'));
    const screen = await openCourses(tree);
    await press(screen, 'courses-language-Java');
    // The refresh the path makes when it shows again doesn't answer.
    server.change = ok({
      id: 9,
      name: 'Java',
      language: 'Java',
      level: 'beginner',
      activities: [],
    });
    server.course = later().reply;
    await act(async () => useButton(screen).onPress());

    await slow.arrive(python());

    expect(path(tree).findByType(PathHeader).props.title).toBe('Java');
    act(() => tree.unmount());
  });

  it('changes once on a double tap, and locks the choice meanwhile', async () => {
    const change = later();
    server.change = change.reply;
    const tree = await open();
    const screen = await openCourses(tree);
    await press(screen, 'courses-language-Java');

    await act(async () => {
      useButton(screen).onPress();
      useButton(screen).onPress();
    });

    expect(put).toHaveBeenCalledTimes(1);
    expect(useButton(screen).loading).toBe(true);
    expect(radio(screen, 'language', 'Python').disabled).toBe(true);
    expect(radio(screen, 'level', 'advanced').accessibilityState).toMatchObject(
      {disabled: true},
    );
    expect(stack().screens).toEqual(['Home', 'Courses']);

    await change.arrive({
      id: 7,
      name: 'Java',
      language: 'Java',
      level: 'beginner',
      activities: [],
    });
    expect(stack().screens).toEqual(['Home']);
    act(() => tree.unmount());
  });

  it('says in words when the change fails, and keeps the choice', async () => {
    server.change = fails;
    const tree = await open();
    const screen = await openCourses(tree);
    await press(screen, 'courses-language-Java');
    await press(screen, 'courses-level-advanced');
    announce.mockClear();

    await act(async () => useButton(screen).onPress());

    expect(stack().screens).toEqual(['Home', 'Courses']);
    expect(texts(screen)).toContain('Não foi possível trocar de curso.');
    expect(texts(screen)).toContain(
      'Sua escolha continua aqui. Toque em Usar este curso para tentar de novo.',
    );
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(
      'Não foi possível trocar de curso. Sua escolha continua aqui. Toque em Usar este curso para tentar de novo.',
    );
    expect(checked(screen, 'language')).toEqual(['Java']);
    expect(checked(screen, 'level')).toEqual(['Avançado']);
    expect(useButton(screen)).toMatchObject({loading: false, disabled: false});
    expect(radio(screen, 'language', 'Python').disabled).toBe(false);
    // The path under it still has the course it had.
    expect(path(tree).findByType(PathHeader).props.title).toBe('Python');

    // The button works again.
    const java = {
      id: 7,
      name: 'Java',
      language: 'Java',
      level: 'advanced',
      activities: [],
    };
    server.change = ok(java);
    server.course = ok(java);
    await act(async () => useButton(screen).onPress());
    expect(put).toHaveBeenCalledTimes(2);
    expect(stack().screens).toEqual(['Home']);
    expect(path(tree).findByType(PathHeader).props.title).toBe('Java');
    act(() => tree.unmount());
  });

  it('takes the message away when the choice changes', async () => {
    server.change = fails;
    const tree = await open();
    const screen = await openCourses(tree);
    await press(screen, 'courses-language-Java');
    await act(async () => useButton(screen).onPress());
    expect(find(screen, 'courses-failed')).toBeDefined();

    await press(screen, 'courses-language-JavaScript');

    expect(find(screen, 'courses-failed')).toBeUndefined();
    act(() => tree.unmount());
  });

  it('just goes back when the course is the one the student has', async () => {
    const tree = await open();
    const screen = await openCourses(tree);
    // Away and back to the same choice.
    await press(screen, 'courses-language-Java');
    await press(screen, 'courses-language-Python');

    await act(async () => useButton(screen).onPress());

    expect(put).not.toHaveBeenCalled();
    expect(stack().screens).toEqual(['Home']);
    expect(texts(path(tree))).toContain('Começar a lição 8');
    act(() => tree.unmount());
  });

  it('says so when the courses cannot be loaded, and loads on retry', async () => {
    server.courses = fails;
    const tree = await open();
    announce.mockClear();
    const screen = await openCourses(tree);

    expect(texts(screen)).toEqual([
      'Trocar de curso',
      'Não foi possível carregar os cursos.',
      'Tentar de novo',
      'Relatar um problema',
    ]);
    expect(screen.findAllByType(RestingLogi)).toHaveLength(1);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(
      'Não foi possível carregar os cursos.',
    );

    server.courses = ok(courseList());
    await press(screen, 'courses-notice-action');
    expect(checked(screen, 'language')).toEqual(['Python']);
    act(() => tree.unmount());
  });

  it('goes back from the header without changing anything', async () => {
    const tree = await open();
    const screen = await openCourses(tree);
    await press(screen, 'courses-language-Java');

    await act(async () => screen.findByType(AppHeader).props.onBack());

    expect(put).not.toHaveBeenCalled();
    expect(stack().screens).toEqual(['Home']);
    act(() => tree.unmount());
  });
});

describe('C++ and C#', () => {
  it('have the names the API sends', () => {
    expect(Language.CPlusPlus).toBe('CPlusPlus');
    expect(Language.CSharp).toBe('CSharp');
    // Every language of sign-up is one the API knows.
    const known = Object.values(Language) as string[];
    LANGUAGES.forEach(option => expect(known).toContain(option.value));
  });

  it('are written the way people write them', () => {
    expect(languageName('CPlusPlus')).toBe('C++');
    expect(languageName('CSharp')).toBe('C#');
    expect(languageName('Python')).toBe('Python');
    // A language the app doesn't know yet is shown as it came.
    expect(languageName('Go')).toBe('Go');
    expect(languageName(undefined)).toBe('');
    expect(LANGUAGES.find(option => option.value === 'CPlusPlus')?.label).toBe(
      'C++',
    );
  });

  it('have their icons, by the name the API sends', () => {
    expect(renderLanguageIcon('CPlusPlus' as Language)).not.toBeNull();
    expect(renderLanguageIcon('CSharp' as Language)).not.toBeNull();
    expect(renderLanguageIcon('C++' as Language)).toBeNull();
  });

  it('shows a C++ course by its name', async () => {
    server.course = ok(
      python(lessons(3, 1), {language: 'CPlusPlus', level: 'advanced'}),
    );
    server.courses = ok(courseList(['CPlusPlus', 'advanced']));
    const tree = await open();

    expect(path(tree).findByType(PathHeader).props.title).toBe('C++');
    expect(texts(path(tree))).not.toContain('CPlusPlus');
    const screen = await openCourses(tree);
    expect(checked(screen, 'language')).toEqual(['C++']);
    act(() => tree.unmount());
  });

  it('asks the API for C++ by the name it expects', async () => {
    const tree = await open();
    const screen = await openCourses(tree);
    await press(screen, 'courses-language-CPlusPlus');

    await act(async () => useButton(screen).onPress());

    expect(put).toHaveBeenCalledWith('/courses/active', {
      language: 'CPlusPlus',
      level: CourseLevel.beginner,
    });
    expect(path(tree).findByType(PathHeader).props.title).toBe('C++');
    expect(texts(path(tree))).toContain('Este curso ainda não tem lições');
    act(() => tree.unmount());
  });
});
