import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, Dimensions, StyleSheet, Text} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
// Used by the language icons: Jest can't load it as it is published.
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({logout: jest.fn()}),
}));
// The build's MVP: the progress in Conta ships in MVP 2.
let mockMvp = 2;
jest.mock('../src/config/sections', () => ({
  isSectionEnabled: (section: string) =>
    section !== 'courseProgress' || mockMvp >= 2,
}));

import api from '../src/services/api';
import {ActivityType} from '../src/enums';
import {Activity, Course} from '../src/models/course';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {PathPage} from '../src/modules/Home/pages/PathPage';
import {buildPath, withLessonFinished} from '../src/modules/Home/utils/path';
import {ResultPage} from '../src/modules/Result/pages/ResultPage';
import {AccountHomePage} from '../src/modules/Account/pages/AccountHome';
import {statsInTwoColumns} from '../src/modules/Account/components/ProgressStats';
import {Account} from '../src/screens/Account';
import {HomeStackScreen} from '../src/routes/home.stack.routes';
import DefaultButton from '../src/components/DefaultButton';
import {ListRow} from '../src/components/List';
import {registerFeedbackPlayer} from '../src/hooks/useFeedback';
import {daysText, monthName} from '../src/utils/amounts';

// The result and Conta run for real, in the app's own Home stack and
// Account screen under a tab navigator, with the course provider around
// them. Only the API is replaced: `server` answers like code-x-node-api.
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
    topic: null,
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

const python = (activities: Activity[] = lessons(15, 7)) =>
  ({
    id: 1,
    name: 'Python',
    language: 'Python',
    level: 'beginner',
    activities,
  } as Course);

/** GET /profile/me: the student's totals. */
const profile = (progress: object | null = {}) => ({
  id: 1,
  username: 'student',
  email: 'student@codex.local',
  createdAt: '2026-10-11T12:00:00.000Z',
  diamonds: 70,
  experience: 140,
  profile: {createdAt: '2026-10-11T12:00:00.000Z'},
  progress: progress && {
    accumulatedDiamonds: 70,
    accumulatedExpirience: 140,
    exercises: 9,
    done: 7,
    chat: 3,
    studyDaysThisMonth: 6,
    studyDaysTotal: 9,
    consecutiveDays: 2,
    accumulatedTime: null,
    ...progress,
  },
});

/** POST /user-activities: a right answer, and what that answer earned. */
const graded = (activityId: number, progress: object = {}) => ({
  id: 31,
  activityId,
  userCourseId: 2,
  correct: true,
  finished: true,
  progress: {
    accumulatedDiamonds: 10,
    accumulatedExpirience: 20,
    accumulatedTime: null,
    studyDaysThisMonth: 6,
    studyDaysTotal: 9,
    consecutiveDays: 2,
    ...progress,
  },
});
const NOTHING = {accumulatedDiamonds: 0, accumulatedExpirience: 0};

const server = {course: ok(python()), profile: ok(profile())};

let get: jest.SpiedFunction<typeof api.get>;
let announce: jest.SpiedFunction<
  typeof AccessibilityInfo.announceForAccessibility
>;
let played: string[] = [];

const requests = (url: string) =>
  get.mock.calls.filter(call => call[0] === url).length;

beforeEach(() => {
  mockMvp = 2;
  server.course = ok(python());
  server.profile = ok(profile());
  get = jest
    .spyOn(api, 'get')
    .mockImplementation(((url: string) =>
      url === '/courses/active'
        ? server.course()
        : url === '/profile/me'
        ? server.profile()
        : fails()) as never);
  jest.spyOn(api, 'post').mockImplementation(fails as never);
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {});
  announce.mockClear();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
  jest.spyOn(console, 'log').mockImplementation(() => {});
  played = [];
  registerFeedbackPlayer('sound', event => played.push(event));
});

afterEach(() => {
  jest.restoreAllMocks();
});

const Tab = createBottomTabNavigator();
let ref = createNavigationContainerRef<any>();

/** Opens the app's tabs on the path, or on Conta, and waits for the load. */
const open = async (tab: 'HomeStack' | 'Account' = 'HomeStack') => {
  ref = createNavigationContainerRef<any>();
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(
      <HomeProvider>
        <NavigationContainer ref={ref}>
          <Tab.Navigator
            initialRouteName={tab}
            screenOptions={{headerShown: false}}>
            <Tab.Screen name="HomeStack" component={HomeStackScreen} />
            <Tab.Screen name="Account" component={Account} />
          </Tab.Navigator>
        </NavigationContainer>
      </HomeProvider>,
    );
  });
  return tree;
};

/** The open tab and the screens of the Home stack. */
const where = () => {
  const tabs = ref.getRootState()!;
  const home = tabs.routes[0]!.state;
  const screens = (home?.routes ?? [{name: 'Home'}]) as {
    name: string;
    params?: {activity?: {id: number}};
  }[];
  return {
    tab: tabs.routes[tabs.index]!.name,
    screens: screens.map(route => route.name),
    top: screens[screens.length - 1]!,
  };
};

/** The lesson's result opens as the lesson pages open it. */
const finish = async (tree: Tree, result: object) => {
  await act(async () => ref.navigate('Finish', {activity: result}));
  return tree.root.findByType(ResultPage);
};
const openResult = async (result: object) => finish(await open(), result);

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
/** What a screen reader says for the one item with this testID. */
const item = (node: Node, testID: string) =>
  node.findAll(
    each => each.props.testID === testID && each.props.accessible === true,
  )[0]?.props.accessibilityLabel;
const headers = (node: Node) =>
  node
    .findAll(
      each =>
        each.props.accessibilityRole === 'header' &&
        typeof each.props.children === 'string' &&
        each.parent?.props.accessibilityRole !== 'header',
    )
    .map(each => each.props.children);
const buttons = (node: Node) =>
  node
    .findAllByType(DefaultButton)
    .map(button => [button.props.type, button.props.title]);

const MONTH = monthName();

describe('the course with a lesson finished', () => {
  it('finishes the lesson and opens the one after it', () => {
    const after = withLessonFinished(python(), 8);
    const path = buildPath(after.activities);
    expect(path.finished).toBe(8);
    expect(path.current!.number).toBe(9);
    expect(after.activities![9]!.enabled).toBe(false);
  });

  it('keeps the current lesson when a finished one is done again', () => {
    const course = python();
    expect(withLessonFinished(course, 3)).toBe(course);
    expect(withLessonFinished(course, 99)).toBe(course);
  });

  it('has no current lesson after the last one', () => {
    const path = buildPath(
      withLessonFinished(python(lessons(15, 14)), 15).activities,
    );
    expect(path.current).toBeNull();
    expect(path.allDone).toBe(true);
  });
});

describe('lesson result', () => {
  it('says the lesson is finished, what it earned and the study days', async () => {
    const result = await openResult(graded(8));

    expect(texts(result)).toEqual([
      'Lição 8 concluída',
      'Sua resposta está certa.',
      'Você ganhou',
      '10 diamantes',
      '20 XP',
      'Pontos de experiência',
      'Dias de estudo',
      'Hoje conta como dia de estudo',
      `6 dias em ${MONTH} · 9 dias no total`,
      'Seu progresso está salvo. Você pode parar por aqui.',
      'Ir para a lição 9',
      'Voltar para as lições',
    ]);
    expect(buttons(result)).toEqual([
      ['PRIMARY', 'Ir para a lição 9'],
      ['SECONDARY', 'Voltar para as lições'],
    ]);
  });

  it('reads each amount as one item, under headings', async () => {
    const result = await openResult(graded(8));

    expect(headers(result)).toEqual([
      'Lição 8 concluída',
      'Você ganhou',
      'Dias de estudo',
    ]);
    expect(item(result, 'result-diamonds')).toBe('10 diamantes');
    expect(item(result, 'result-xp')).toBe('20 XP. Pontos de experiência');
    expect(item(result, 'result-study-days')).toBe(
      `Hoje conta como dia de estudo. 6 dias em ${MONTH} · 9 dias no total`,
    );
  });

  it('announces the result and plays the finished sound, once', async () => {
    const tree = await open();
    announce.mockClear();
    const result = await finish(tree, graded(8));
    // The course refreshes and the screen draws again.
    await act(async () => {});
    expect(texts(result)).toContain('Ir para a lição 9');

    expect(announce.mock.calls).toEqual([
      ['Sua resposta está certa. Você ganhou 10 diamantes e 20 XP.'],
    ]);
    expect(played).toEqual(['activityDone']);
  });

  it('knows the next lesson before the course is loaded again', async () => {
    const tree = await open();
    const refresh = later();
    server.course = refresh.reply;
    const before = requests('/courses/active');
    const result = await finish(tree, graded(8));

    // The refresh is on its way and has not answered.
    expect(requests('/courses/active')).toBe(before + 1);
    expect(texts(result)).toContain('Ir para a lição 9');
    // The path under the result already counts the lesson.
    expect(texts(tree.root.findByType(PathPage))).toContain(
      '8 de 15 lições concluídas',
    );

    await refresh.arrive(python(lessons(15, 8)));
    expect(texts(result)).toContain('Ir para a lição 9');
  });

  it('follows the course when the refresh says something else', async () => {
    const tree = await open();
    server.course = ok(python(lessons(15, 11)));
    const result = await finish(tree, graded(8));

    expect(texts(result)).toContain('Ir para a lição 12');
    // The lesson's own number stays.
    expect(texts(result)).toContain('Lição 8 concluída');
  });

  it('keeps the next lesson when the refresh fails', async () => {
    const tree = await open();
    server.course = fails;
    const result = await finish(tree, graded(8));

    expect(texts(result)).toContain('Ir para a lição 9');
  });

  it('opens the next lesson in its place, once on a double tap', async () => {
    const result = await openResult(graded(8));

    await act(async () => {
      control(result, 'result-next').props.onPress();
      control(result, 'result-next').props.onPress();
    });
    expect(where().screens).toEqual(['Home', 'CodeOrderingExercise']);
    expect(where().top.params!.activity!.id).toBe(9);

    // Back goes to the path, not to the result.
    await act(async () => ref.goBack());
    expect(where().screens).toEqual(['Home']);
  });

  it('goes back to the lessons, once on a double tap', async () => {
    const result = await openResult(graded(8));

    await act(async () => {
      control(result, 'result-back').props.onPress();
      control(result, 'result-next').props.onPress();
    });
    expect(where().screens).toEqual(['Home']);
  });

  it('names another next lesson for a lesson done again, and says why it earned nothing', async () => {
    const tree = await open();
    announce.mockClear();
    const result = await finish(tree, graded(3, NOTHING));

    expect(texts(result)).toEqual([
      'Lição 3 concluída',
      'Sua resposta está certa.',
      'Você já tinha concluído esta lição. Diamantes e XP são ganhos uma vez por lição.',
      'Dias de estudo',
      'Hoje conta como dia de estudo',
      `6 dias em ${MONTH} · 9 dias no total`,
      'Seu progresso está salvo. Você pode parar por aqui.',
      'Ir para a lição 8',
      'Voltar para as lições',
    ]);
    expect(find(result, 'result-earned')).toBeUndefined();
    expect(announce).toHaveBeenCalledWith(
      'Sua resposta está certa. Você já tinha concluído esta lição. Diamantes e XP são ganhos uma vez por lição.',
    );
  });

  it('says so when the answer of the lesson had been shown', async () => {
    // The API counts a lesson whose answer was shown as finished too.
    server.course = ok(python(lessons(15, 8, {8: {revealed: true}})));
    const result = await openResult(graded(8, NOTHING));

    expect(texts(result)).toContain(
      'A resposta desta lição já tinha sido mostrada. Por isso ela não dá diamantes nem XP.',
    );
    expect(texts(result)).not.toContain('Você ganhou');
    expect(texts(result)).toContain('Ir para a lição 9');
  });

  it('says the course is finished after its last lesson', async () => {
    server.course = ok(python(lessons(15, 14)));
    const result = await openResult(graded(15));

    expect(texts(result)).toContain('Lição 15 concluída');
    expect(texts(result)).toContain(
      'Seu progresso está salvo. Você concluiu as lições deste curso.',
    );
    expect(buttons(result)).toEqual([['PRIMARY', 'Voltar para as lições']]);
  });

  it('writes one diamond and one day in the singular', async () => {
    const result = await openResult(
      graded(8, {
        accumulatedDiamonds: 1,
        accumulatedExpirience: 2,
        studyDaysThisMonth: 1,
        studyDaysTotal: 1,
      }),
    );

    expect(texts(result)).toContain('1 diamante');
    expect(texts(result)).toContain('2 XP');
    expect(texts(result)).toContain(`1 dia em ${MONTH} · 1 dia no total`);
  });

  it('leaves the study days out when an older API sends none', async () => {
    const result = await openResult({
      ...graded(8),
      progress: {
        accumulatedDiamonds: 10,
        accumulatedExpirience: 20,
        accumulatedTime: 0,
        consecutiveDays: 1,
      },
    });

    expect(find(result, 'result-days')).toBeUndefined();
    expect(texts(result)).not.toContain('Dias de estudo');
    expect(texts(result)).toContain('10 diamantes');
  });

  it('has no number and no next lesson when the course is not in memory', async () => {
    // The result alone on a stack: nothing has loaded the course.
    const Stack = createNativeStackNavigator<any>();
    const course = later();
    server.course = course.reply;
    let tree!: Tree;
    await act(async () => {
      tree = renderer.create(
        <HomeProvider>
          <NavigationContainer>
            <Stack.Navigator
              initialRouteName="Finish"
              screenOptions={{headerShown: false}}>
              <Stack.Screen name="Home">{() => null}</Stack.Screen>
              <Stack.Screen
                name="Finish"
                component={ResultPage as never}
                initialParams={{activity: graded(8, NOTHING)}}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </HomeProvider>,
      );
    });
    const result = tree.root.findByType(ResultPage);
    const shown = [
      'Lição concluída',
      'Sua resposta está certa.',
      'Esta lição não dá diamantes nem XP desta vez.',
      'Dias de estudo',
      'Hoje conta como dia de estudo',
      `6 dias em ${MONTH} · 9 dias no total`,
      'Seu progresso está salvo. Você pode parar por aqui.',
      'Voltar para as lições',
    ];
    expect(texts(result)).toEqual(shown);
    expect(buttons(result)).toEqual([['PRIMARY', 'Voltar para as lições']]);
    expect(announce).toHaveBeenCalledWith(
      'Sua resposta está certa. Esta lição não dá diamantes nem XP desta vez.',
    );

    // The course arrives: nothing moves under the student's finger.
    await course.arrive(python());
    expect(texts(result)).toEqual(shown);
    act(() => tree.unmount());
  });

  it('shows what this answer earned, and the totals on the path', async () => {
    const tree = await open();
    // After the answer the student has 80 diamonds: 70 and these 10.
    server.profile = ok(profile({accumulatedDiamonds: 80}));
    const result = await finish(tree, graded(8));
    expect(texts(result)).toContain('10 diamantes');
    expect(texts(result)).not.toContain('80 diamantes');

    await press(result, 'result-back');
    const path = tree.root.findByType(PathPage);
    expect(texts(path)).toContain('80 diamantes');
    expect(texts(path)).not.toContain('10 diamantes');
  });

  it('moves the buttons into the scrolling part when they take over half the screen', async () => {
    const result = await openResult(graded(8));
    const layout = (testID: string, height: number) =>
      act(async () =>
        control(result, testID).props.onLayout({
          nativeEvent: {layout: {x: 0, y: 0, width: 320, height}},
        }),
      );
    const inScroll = () => {
      let node = control(result, 'result-footer').parent;
      while (node && node !== result) {
        if (node.props.contentContainerStyle) {
          return true;
        }
        node = node.parent;
      }
      return false;
    };

    await layout('result', 780);
    await layout('result-footer', 170);
    expect(inScroll()).toBe(false);

    // A short screen with a 200% font.
    await layout('result', 500);
    await layout('result-footer', 290);
    expect(inScroll()).toBe(true);
    expect(buttons(result)).toHaveLength(2);
  });
});

describe('Conta with progress (MVP 2)', () => {
  const account = (tree: Tree) => tree.root.findByType(AccountHomePage);
  const rows = (node: Node) =>
    node.findAllByType(ListRow).map(row => row.props.label);

  it('shows the course and the progress after the profile card', async () => {
    const page = account(await open('Account'));

    expect(headers(page)).toEqual([
      'Conta',
      'Curso',
      'Progresso',
      'Preferências',
      'Ajuda',
      'Privacidade',
    ]);
    expect(texts(page).slice(0, 16)).toEqual([
      'Conta',
      'S',
      'student',
      'Desde 11 de outubro 2026',
      'Editar',
      'Curso',
      'Python · Nível iniciante',
      '7 de 15 lições concluídas',
      'Progresso',
      '6 dias',
      `de estudo em ${MONTH}`,
      '9 dias',
      'de estudo no total',
      '70 diamantes',
      'ganhos nas lições',
      '140 XP',
    ]);
    expect(texts(page)).toContain('pontos de experiência');
    expect(rows(page)).toEqual([
      'Configurações',
      'Relatar um problema',
      'Política de privacidade',
      'Baixar meus dados',
      'Sair da conta',
      'Apagar minha conta',
    ]);
  });

  it('has none of the old statistics', async () => {
    const all = texts(account(await open('Account'))).join('\n');

    for (const old of [
      'level',
      'Xp',
      'consecutivos',
      'Exercicios',
      'Acertos',
      'Tempo',
      'Diamonds',
      'Estatísticas',
    ]) {
      expect(all).not.toContain(old);
    }
  });

  it('reads the course as a button with its progress, and each number as one item', async () => {
    const page = account(await open('Account'));

    const course = control(page, 'account-course').props;
    expect(course.accessibilityRole).toBe('button');
    expect(course.accessibilityLabel).toBe(
      'Python · Nível iniciante. 7 de 15 lições concluídas',
    );
    expect(course.accessibilityHint).toBe('Abre as lições na aba Início.');
    expect(
      ['daysThisMonth', 'daysTotal', 'diamonds', 'xp'].map(key => {
        const cell = control(page, `account-stat-${key}`).props;
        return cell.accessible && cell.accessibilityLabel;
      }),
    ).toEqual([
      `6 dias de estudo em ${MONTH}`,
      '9 dias de estudo no total',
      '70 diamantes ganhos nas lições',
      '140 XP pontos de experiência',
    ]);
  });

  it('opens the path from the course', async () => {
    const tree = await open('Account');
    await press(account(tree), 'account-course');

    expect(where().tab).toBe('HomeStack');
    expect(where().screens).toEqual(['Home']);
  });

  it('loads again each time the tab comes into view', async () => {
    const tree = await open('Account');
    expect(requests('/profile/me')).toBe(1);

    // A lesson is finished on the Início tab, which loads the profile too.
    await act(async () => ref.navigate('HomeStack'));
    const profileRequests = requests('/profile/me');
    server.profile = ok(
      profile({
        accumulatedDiamonds: 80,
        accumulatedExpirience: 160,
        studyDaysThisMonth: 7,
        studyDaysTotal: 10,
      }),
    );
    server.course = ok(python(lessons(15, 8)));
    const courseRequests = requests('/courses/active');
    await act(async () => ref.navigate('Account'));

    expect(requests('/profile/me')).toBe(profileRequests + 1);
    expect(requests('/courses/active')).toBe(courseRequests + 1);
    const shown = texts(account(tree));
    expect(shown).toContain('8 de 15 lições concluídas');
    expect(shown).toContain('7 dias');
    expect(shown).toContain('10 dias');
    expect(shown).toContain('80 diamantes');
    expect(shown).toContain('160 XP');
  });

  it('counts a lesson just finished without waiting for the tab to load', async () => {
    const tree = await open();
    // No answer from the API after the lesson.
    server.course = later().reply;
    await finish(tree, graded(8));
    await act(async () => ref.navigate('Account'));

    expect(texts(account(tree))).toContain('8 de 15 lições concluídas');
  });

  it('shows a new student zeros in words, without a course', async () => {
    server.profile = ok(profile(null));
    server.course = notFound;
    const page = account(await open('Account'));

    expect(texts(page).slice(5, 17)).toEqual([
      'Curso',
      'Você ainda não tem um curso.',
      'Escolha um curso na aba Início.',
      'Progresso',
      '0 dias',
      `de estudo em ${MONTH}`,
      '0 dias',
      'de estudo no total',
      '0 diamantes',
      'ganhos nas lições',
      '0 XP',
      'pontos de experiência',
    ]);
    expect(spoken(page, 'account-course')).toBe(
      'Você ainda não tem um curso. Escolha um curso na aba Início.',
    );
    await press(page, 'account-course');
    expect(where().tab).toBe('HomeStack');
  });

  it('says a course has no lessons instead of counting them', async () => {
    server.course = ok(python([]));
    const page = account(await open('Account'));

    expect(texts(page)).toContain('Python · Nível iniciante');
    expect(texts(page)).toContain('Este curso ainda não tem lições.');
    expect(texts(page).join('\n')).not.toContain('0 de 0');
    expect(control(page, 'account-course').props.accessibilityRole).toBe(
      'button',
    );
  });

  it('writes one day and one diamond in the singular', async () => {
    server.profile = ok(
      profile({
        accumulatedDiamonds: 1,
        accumulatedExpirience: 1,
        studyDaysThisMonth: 1,
        studyDaysTotal: 1,
      }),
    );
    const page = account(await open('Account'));

    expect(spoken(page, 'account-stat-daysThisMonth')).toBe(
      `1 dia de estudo em ${MONTH}`,
    );
    expect(spoken(page, 'account-stat-daysTotal')).toBe(
      '1 dia de estudo no total',
    );
    expect(spoken(page, 'account-stat-diamonds')).toBe(
      '1 diamante ganho nas lições',
    );
    expect(spoken(page, 'account-stat-xp')).toBe('1 XP pontos de experiência');
  });

  it('shows no numbers while loading, and keeps the rest of Conta', async () => {
    const slowProfile = later();
    const slowCourse = later();
    server.profile = slowProfile.reply;
    server.course = slowCourse.reply;
    const page = account(await open('Account'));

    expect(texts(page)).toEqual([
      'Conta',
      '',
      'Editar',
      'Curso',
      'Carregando o curso…',
      'Progresso',
      'Carregando o progresso…',
      'Preferências',
      'Configurações',
      'Sons, vibração, animações, dados e senha',
      'Ajuda',
      'Relatar um problema',
      'Conte ao Vitor o que não funcionou.',
      'Privacidade',
      'Política de privacidade',
      'Baixar meus dados',
      'Seus dados são seus: leia como usamos, baixe uma cópia ou apague tudo.',
      'Sair da conta',
      'Apagar minha conta',
    ]);

    await slowProfile.arrive(profile());
    await slowCourse.arrive(python());
    expect(texts(page)).toContain('70 diamantes');
    expect(texts(page)).toContain('7 de 15 lições concluídas');
  });

  it('says what failed to load, with a way to try again', async () => {
    server.profile = fails;
    server.course = fails;
    const page = account(await open('Account'));

    expect(texts(page)).toContain('Não foi possível carregar o curso.');
    expect(texts(page)).toContain('Não foi possível carregar o progresso.');
    expect(texts(page).join('\n')).not.toMatch(/\d/);
    expect(rows(page)).toContain('Configurações');

    server.profile = ok(profile());
    server.course = ok(python());
    await press(page, 'account-progress-retry');
    expect(texts(page)).toContain('70 diamantes');
    expect(texts(page)).toContain('Não foi possível carregar o curso.');
    await press(page, 'account-course-retry');
    expect(texts(page)).toContain('7 de 15 lições concluídas');
  });

  it('keeps the last numbers when a refresh fails, and says they may be old', async () => {
    const tree = await open('Account');
    await act(async () => ref.navigate('HomeStack'));
    server.profile = fails;
    server.course = fails;
    await act(async () => ref.navigate('Account'));

    const shown = texts(account(tree));
    expect(shown).toContain('70 diamantes');
    expect(shown).toContain('7 de 15 lições concluídas');
    expect(shown).toContain(
      'Não foi possível atualizar o progresso. Ele pode estar desatualizado.',
    );
  });

  it('leaves the study days out when an older API sends none', async () => {
    server.profile = ok(
      profile({studyDaysThisMonth: undefined, studyDaysTotal: undefined}),
    );
    const page = account(await open('Account'));

    expect(find(page, 'account-stat-daysTotal')).toBeUndefined();
    expect(texts(page).join('\n')).not.toContain('dias');
    expect(texts(page)).toContain('70 diamantes');
    expect(texts(page)).toContain('140 XP');
  });

  it('puts the numbers in one column on a narrow screen or with a large font', async () => {
    expect(statsInTwoColumns(390, 1)).toBe(true);
    expect(statsInTwoColumns(320, 1)).toBe(true);
    expect(statsInTwoColumns(320, 1.3)).toBe(false);
    expect(statsInTwoColumns(390, 2)).toBe(false);

    const window = (width: number, fontScale: number) =>
      jest
        .spyOn(Dimensions, 'get')
        .mockReturnValue({width, height: 800, scale: 2, fontScale});
    window(390, 1);
    const widths = (page: Node) =>
      ['daysThisMonth', 'daysTotal', 'diamonds', 'xp'].map(
        key =>
          StyleSheet.flatten(control(page, `account-stat-${key}`).props.style)
            .width,
      );
    expect(widths(account(await open('Account')))).toEqual(
      Array(4).fill('50%'),
    );
    window(390, 2);

    expect(widths(account(await open('Account')))).toEqual(
      Array(4).fill('100%'),
    );
  });
});

describe('Conta in MVP 1', () => {
  it('is the screen it was: no course, no progress, no course request', async () => {
    mockMvp = 1;
    const tree = await open('Account');
    const page = tree.root.findByType(AccountHomePage);

    expect(texts(page)).toEqual([
      'Conta',
      'S',
      'student',
      'Desde 11 de outubro 2026',
      'Editar',
      'Preferências',
      'Configurações',
      'Sons, vibração, animações, dados e senha',
      'Ajuda',
      'Relatar um problema',
      'Conte ao Vitor o que não funcionou.',
      'Privacidade',
      'Política de privacidade',
      'Baixar meus dados',
      'Seus dados são seus: leia como usamos, baixe uma cópia ou apague tudo.',
      'Sair da conta',
      'Apagar minha conta',
    ]);
    expect(requests('/courses/active')).toBe(0);
    expect(requests('/profile/me')).toBe(1);
  });
});

describe('amounts', () => {
  it('names the month and counts days in words', () => {
    expect(monthName(new Date(2026, 11, 30))).toBe('dezembro');
    expect(monthName(new Date(2027, 2, 1))).toBe('março');
    expect([0, 1, 2].map(daysText)).toEqual(['0 dias', '1 dia', '2 dias']);
  });
});
