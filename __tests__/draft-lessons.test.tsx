import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, ScrollView, Text} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {Activity} from '../src/models/course';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {PathPage} from '../src/modules/Home/pages/PathPage';
import {buildPath} from '../src/modules/Home/utils/path';
import {AppHeader} from '../src/components/AppHeader';
import DefaultButton from '../src/components/DefaultButton';
import {HomeStackScreen} from '../src/routes/home.stack.routes';
import {translateConcepts} from '../src/utils/programming';
import theme from '../src/styles/theme';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
// Used by the language icons: Jest can't load it as it is published.
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));

// The path and the lesson screens run for real inside the app's own Home
// stack. Only the API is replaced: `server` answers like code-x-node-api,
// which says of each lesson whether a teacher has reviewed it.
type Tree = renderer.ReactTestRenderer;
type Node = renderer.ReactTestInstance;
type Status = 'draft' | 'official' | undefined;

const DRAFTS =
  'Estas lições são rascunhos. Um professor ainda vai revisar cada uma.';
const NEXT_STEP =
  'O próximo passo é escrever programas inteiros, em um computador e com um professor. O tutor pode ajudar a planejar.';
const ERROR_TITLE = 'O programa para com este erro';
const NAME_ERROR = "NameError: name 'idade' is not defined";

const KINDS = [
  'explanation',
  'multiple_choice',
  'code_completion_exercise',
  'code_organization',
  'a_kind_from_the_future',
];

// One lesson of each kind, by the place it has in the course.
const LESSONS: Record<string, object> = {
  'ref-1': {
    template_name: 'explanation',
    topic: 'Variables',
    question: 'Erros',
    steps: [
      {
        title: 'Um nome que não existe',
        text: 'O programa mostra `oi` e depois para.',
        code: '```python\nprint("oi")\nprint(idade)\n```',
        output: 'oi',
        error: NAME_ERROR,
      },
      {
        title: 'Sem código',
        text: 'Um erro é de um código.',
        error: 'TypeError: nada',
      },
      {
        title: 'Sem erro',
        text: 'Este código não para.',
        code: 'print("oi")',
        output: 'oi',
      },
    ],
  },
  'ref-2': {
    template_name: 'multiple_choice',
    topic: 'On the Screen',
    question: 'O que este código mostra?',
    alternatives: {a: '5', b: '6'},
  },
  'ref-3': {
    template_name: 'code_completion_exercise',
    topic: 'Values and Operations',
    question: 'Complete.',
    code: 'x = ----',
    alternatives: {a: '1', b: '2'},
  },
  'ref-4': {
    template_name: 'code_organization',
    topic: 'Variables',
    question: 'Ordene.',
    code_lines: ['print(a)', 'a = 1'],
  },
};

const server = {
  /** What the path says of every lesson, and what each lesson says. */
  inPath: 'draft' as Status,
  inLesson: 'draft' as Status,
  // Every lesson finished: each one opens from its row.
  done: 5,
  kinds: KINDS,
  lessonFails: false,
};

const course = () => ({
  id: 1,
  name: 'Python',
  language: 'Python',
  level: 'beginner',
  activities: server.kinds.map(
    (type, index) =>
      ({
        id: index + 1,
        name: `Atividade ${index + 1}`,
        type,
        referenceId: `ref-${index + 1}`,
        courseId: 1,
        topic: 'Variables',
        enabled: index <= server.done,
        finished: index < server.done,
        status: server.inPath,
      } as unknown as Activity),
  ),
});

let announce: jest.SpiedFunction<
  typeof AccessibilityInfo.announceForAccessibility
>;

beforeEach(() => {
  Object.assign(server, {
    inPath: 'draft',
    inLesson: 'draft',
    done: 5,
    kinds: KINDS,
    lessonFails: false,
  });
  jest.spyOn(api, 'get').mockImplementation((async (url: string) => {
    if (url === '/courses/active') {
      return {data: course()};
    }
    if (url === '/profile/me') {
      return {data: {id: 1, diamonds: 0, progress: {accumulatedDiamonds: 0}}};
    }
    if (server.lessonFails) {
      throw new Error('Network Error');
    }
    const id = url.replace('/activities/python/', '');
    return {data: {_id: id, ...LESSONS[id], status: server.inLesson}};
  }) as never);
  jest.spyOn(api, 'post').mockImplementation((async () => ({
    data: {
      id: 1,
      activityId: 2,
      userCourseId: 1,
      correct: true,
      finished: true,
      progress: {
        accumulatedDiamonds: 10,
        accumulatedExpirience: 20,
        accumulatedTime: null,
        consecutiveDays: 1,
      },
    },
  })) as never);
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {});
  announce.mockClear();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const Tab = createBottomTabNavigator();
let ref = createNavigationContainerRef<any>();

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
  return tree;
};

const texts = (node: Node) =>
  node
    .findAllByType(Text)
    .map(text => text.props.children)
    .filter((child): child is string => typeof child === 'string');
const path = (tree: Tree) => tree.root.findByType(PathPage);
const outer = (node: Node, testID: string) =>
  node.findAll(
    each =>
      each.props.testID === testID && each.parent?.props.testID !== testID,
  );
// Finished lessons open from their row; the path stays under the lesson.
const openLesson = (tree: Tree, number: number) =>
  act(async () =>
    outer(path(tree), `path-lesson-${number}`)[0]!.props.onPress(),
  );
/** The header of the open lesson: the path under it has another kind. */
const header = (tree: Tree) => tree.root.findByType(AppHeader);
const count = (words: string[], text: string) =>
  words.filter(word => word === text).length;

describe('the header of a lesson', () => {
  it.each(KINDS.map((kind, index) => [kind, index + 1] as const))(
    'says a %s is a draft, once, beside its topic',
    async (_kind, number) => {
      const tree = await open();
      await openLesson(tree, number);

      expect(header(tree).props.tag).toBe('Rascunho');
      expect(count(texts(header(tree)), 'Rascunho')).toBe(1);
      // Nowhere else on the lesson's screen.
      const screen = header(tree).parent!.parent!;
      expect(count(texts(screen), 'Rascunho')).toBe(1);
      act(() => tree.unmount());
    },
  );

  it.each([['official'], [undefined]] as [Status][])(
    'says nothing for a lesson whose status is %s',
    async status => {
      server.inPath = status;
      server.inLesson = status;
      const tree = await open();
      for (const number of [1, 2, 3, 4, 5]) {
        await openLesson(tree, number);
        expect(header(tree).props.tag).toBeUndefined();
        expect(texts(tree.root)).not.toContain('Rascunho');
        await act(async () => ref.goBack());
      }
      act(() => tree.unmount());
    },
  );

  it('believes the lesson over the path, and the path until the lesson loads', async () => {
    // Reviewed since the path loaded.
    server.inLesson = 'official';
    const tree = await open();
    await openLesson(tree, 2);
    expect(header(tree).props.tag).toBeUndefined();
    await act(async () => ref.goBack());

    // An older API: only the path says it.
    server.inLesson = undefined;
    await openLesson(tree, 2);
    expect(header(tree).props.tag).toBe('Rascunho');
    await act(async () => ref.goBack());

    // The lesson doesn't load: still said.
    server.lessonFails = true;
    await openLesson(tree, 2);
    expect(texts(tree.root)).toContain('Não foi possível carregar a lição.');
    expect(header(tree).props.tag).toBe('Rascunho');
    act(() => tree.unmount());
  });

  it('is heard once, with the title and the topic', async () => {
    const tree = await open();
    await openLesson(tree, 2);
    const groups = header(tree).findAll(
      node =>
        node.props.accessible === true &&
        node.props.accessibilityRole === 'header' &&
        node.parent?.props.accessible !== true,
    );

    expect(groups[0]!.props.accessibilityLabel).toBe(
      'Lição, Mostrar na tela, Rascunho',
    );
    // The title inside it isn't a second header.
    expect(
      header(tree)
        .findAllByType(Text)
        .filter(node => node.props.accessibilityRole === 'header'),
    ).toHaveLength(0);
    // A word in an outline, in the header's greys: no alarm colour.
    const tag = outer(header(tree), 'app-header-tag')[0]!;
    expect(tag.props.style).toMatchObject({
      borderWidth: 1,
      color: theme.colors.text,
    });
    expect(JSON.stringify(tag.props.style)).not.toContain(theme.colors.danger);
    act(() => tree.unmount());
  });

  it('is as it was without a tag', () => {
    let tree!: Tree;
    act(() => {
      tree = renderer.create(
        <AppHeader title="Lição" subtitle="Variáveis" onBack={() => {}} />,
      );
    });
    const titles = tree.root.findAllByType(Text);
    expect(titles.map(node => node.props.children)).toEqual([
      'Lição',
      'Variáveis',
    ]);
    expect(titles[0]!.props.accessibilityRole).toBe('header');
    expect(titles[0]!.parent!.parent!.props.accessible).toBe(false);
    act(() => tree.unmount());
  });
});

describe('the path of a course with drafts', () => {
  it('says so in one line above the lessons, not on every row', async () => {
    const tree = await open();

    expect(count(texts(path(tree)), DRAFTS)).toBe(1);
    expect(texts(path(tree)).join(' ')).not.toMatch(/Rascunho/);
    expect(outer(path(tree), 'path-drafts')[0]!.props.style).toMatchObject({
      color: theme.colors.text,
    });
    act(() => tree.unmount());
  });

  it.each([['official'], [undefined]] as [Status][])(
    'says nothing when every lesson is %s',
    async status => {
      server.inPath = status;
      const tree = await open();
      expect(texts(path(tree))).not.toContain(DRAFTS);
      act(() => tree.unmount());
    },
  );

  it('says so when only one lesson is a draft', () => {
    const activities = course().activities.map((activity, index) => ({
      ...activity,
      status: index === 3 ? ('draft' as const) : ('official' as const),
    }));
    expect(buildPath(activities).hasDrafts).toBe(true);
    expect(buildPath(activities.slice(0, 3)).hasDrafts).toBe(false);
    expect(buildPath([]).hasDrafts).toBe(false);
  });
});

describe('a step whose program stops with an error', () => {
  const box = (tree: Tree) => outer(tree.root, 'explanation-error');

  it('shows the message under the screen, wrapped, as one thing to hear', async () => {
    const tree = await open();
    await openLesson(tree, 1);
    const [error] = box(tree);

    expect(error!.props.accessible).toBe(true);
    expect(error!.props.accessibilityLabel).toBe(
      `${ERROR_TITLE}: ${NAME_ERROR}`,
    );
    expect(texts(error!)).toEqual([ERROR_TITLE, NAME_ERROR]);
    // After what was printed before the error.
    const words = texts(tree.root);
    expect(words.indexOf('O programa mostra')).toBeGreaterThan(-1);
    expect(words.indexOf(ERROR_TITLE)).toBeGreaterThan(
      words.indexOf('O programa mostra'),
    );
    // It wraps: no sideways scroll and no line limit.
    expect(error!.findAllByType(ScrollView)).toHaveLength(0);
    const message = error!
      .findAllByType(Text)
      .find(node => node.props.children === NAME_ERROR)!;
    expect(message.props.numberOfLines).toBeUndefined();
    expect([message.props.style].flat(3)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({fontFamily: 'monospace'}),
      ]),
    );
    // Calm: the greys of the other boxes, and never the danger red.
    expect(JSON.stringify(error!.props.style)).not.toContain(
      theme.colors.danger,
    );
    // Opening the step is silent: an error here is something to read. Only
    // the path under it was said, as it loaded.
    expect(announce.mock.calls).toEqual([['5 de 5 lições concluídas']]);
    act(() => tree.unmount());
  });

  it('shows no error for a step without code, or without an error', async () => {
    const tree = await open();
    await openLesson(tree, 1);
    const forward = () =>
      act(async () =>
        tree.root
          .findAllByType(DefaultButton)
          .find(each => each.props.testID === 'explanation-forward')!
          .props.onPress(),
      );

    await forward();
    expect(texts(tree.root)).toContain('Sem código');
    expect(box(tree)).toHaveLength(0);
    await forward();
    expect(texts(tree.root)).toContain('Sem erro');
    expect(box(tree)).toHaveLength(0);
    act(() => tree.unmount());
  });
});

describe('the units of the course map', () => {
  it('have their names in Portuguese, like the old topics', () => {
    expect(translateConcepts('On the Screen')).toBe('Mostrar na tela');
    expect(translateConcepts('Values and Operations')).toBe(
      'Valores e operações',
    );
    expect(translateConcepts('Variables')).toBe('Variáveis');
    expect(translateConcepts('Variables and Data Types')).toBe(
      'Variáveis e Tipos de Dados',
    );
    expect(translateConcepts('Control Structures')).toBe(
      'Estruturas de Controle',
    );
  });
});

describe('the end of a course', () => {
  it('says on the path what comes after the lessons', async () => {
    server.kinds = ['multiple_choice', 'multiple_choice'];
    server.done = 2;
    const tree = await open();
    const card = outer(path(tree), 'path-all-done')[0]!;

    expect(texts(card)).toEqual([
      'Você concluiu as lições deste curso.',
      'Você pode refazer uma lição ou escolher outro curso.',
      NEXT_STEP,
      'Trocar de curso',
    ]);
    act(() => tree.unmount());
  });

  it('does not say it while lessons are left', async () => {
    server.done = 1;
    const tree = await open();
    expect(texts(tree.root)).not.toContain(NEXT_STEP);
    act(() => tree.unmount());
  });

  it('says it on the result of the last lesson, and of no other', async () => {
    const answer = async (tree: Tree) => {
      const press = (testID: string) =>
        act(async () => {
          const found = tree.root.findAll(
            node => node.props.testID === testID && !!node.props.onPress,
          );
          found[found.length - 1]!.props.onPress();
        });
      await press('path-start');
      await press('lesson-option-b');
      await press('lesson-send');
      await press('lesson-continue');
      return outer(tree.root, 'result-footer')[0]!;
    };

    // Lesson 2 of 3: one more to go.
    server.kinds = ['explanation', 'multiple_choice', 'multiple_choice'];
    server.done = 1;
    const middle = await open();
    expect(texts(await answer(middle))).not.toContain(NEXT_STEP);
    act(() => middle.unmount());

    // Lesson 2 of 2: the course is finished.
    server.kinds = ['explanation', 'multiple_choice'];
    const last = await open();
    expect(texts(await answer(last))).toEqual([
      'Seu progresso está salvo. Você concluiu as lições deste curso.',
      NEXT_STEP,
      'Voltar para as lições',
    ]);
    act(() => last.unmount());
  });
});
