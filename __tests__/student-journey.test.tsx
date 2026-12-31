import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, Text} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {afterEach, beforeEach, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-toast-message', () => ({show: jest.fn()}));
// Used by the language icons: Jest can't load it as it is published.
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({logout: jest.fn()}),
}));
jest.mock('../src/config/sections', () => ({isSectionEnabled: () => true}));

import api from '../src/services/api';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {Account} from '../src/screens/Account';
import {HomeStackScreen} from '../src/routes/home.stack.routes';

// One student, from the first lesson to the last, through the screens as
// they are wired in the app. The other tests take each screen alone; this
// one is about what one hands to the next. The API is replaced by one
// that keeps the answers and follows the rules of code-x-node-api.
const LESSONS = [
  {
    referenceId: 'sum',
    type: 'multiple_choice',
    topic: 'Variables and Data Types',
    question: 'O que este código mostra na tela?',
    code: '```python\nx = 2\nprint(x * 3)\n```',
    alternatives: {a: '5', b: '6'},
    answer: '6',
    explanations: {a: '5 seria o resultado de somar 2 e 3.'},
  },
  {
    referenceId: 'grade',
    type: 'multiple_choice',
    options_are_output: true,
    topic: 'Control Structures',
    question: 'O que este programa mostra quando a nota é 7?',
    code: '```python\nnota = 7\nif nota >= 6:\n    print("passou")\nprint("fim")\n```',
    alternatives: {a: 'passou', b: 'passou\nfim'},
    answer: 'passou\nfim',
  },
  {
    referenceId: 'for',
    type: 'explanation',
    topic: 'Control Structures',
    question: 'O for e o range',
    steps: [
      {
        title: 'O for repete linhas',
        text: 'O `for` repete as linhas que estão dentro dele.',
        code: '```python\nfor i in range(3):\n    print("oi")\n```',
        output: 'oi\noi\noi',
      },
      {
        title: 'O range conta a partir do 0',
        text: '`range(3)` entrega os números 0, 1 e 2.',
        code: '```python\nfor i in range(3):\n    print(i)\n```',
        output: '0\n1\n2',
        variables: [{name: 'i', value: '2'}],
      },
    ],
  },
  {
    referenceId: 'loop',
    type: 'code_completion_exercise',
    topic: 'Control Structures',
    question: 'Complete o laço para repetir 3 vezes.',
    code: '```python\nfor i in ____(3):\n    print(i)\n```',
    alternatives: {a: 'list', b: 'range'},
    answer: 'range',
  },
  {
    referenceId: 'count',
    type: 'code_organization',
    topic: 'Control Structures',
    question: 'Coloque as linhas em ordem para o programa mostrar 1, 2 e 3.',
    code_lines: [
      '    print(numero)',
      'numero = 1',
      '    numero = numero + 1',
      'while numero <= 3:',
    ],
    answer:
      'numero = 1\nwhile numero <= 3:\n    print(numero)\n    numero = numero + 1',
    // By the place of the first line that is out of order.
    explanations: {
      '2': 'As linhas com recuo ficam dentro do while. Elas vêm depois dele.',
    },
  },
];

// An explanation read to its end counts as a right answer that earns nothing.
type Answer = {lesson: string; correct: boolean; revealed: boolean};
let answers: Answer[] = [];
let diamonds = 0;

const of = (id: string) => answers.filter(answer => answer.lesson === id);
const isFinished = (id: string) =>
  of(id).some(answer => answer.correct || answer.revealed);
// As the API says it: shown, and not answered right since.
const isRevealed = (id: string) =>
  of(id)
    .filter(answer => answer.correct || answer.revealed)
    .pop()?.revealed ?? false;
const wrongInARow = (id: string) => {
  const mine = of(id);
  const last = mine.map(a => a.correct || a.revealed).lastIndexOf(true);
  return mine.length - 1 - last;
};
const studyDays = () => (answers.some(answer => !answer.revealed) ? 1 : 0);

const course = () => ({
  id: 1,
  name: 'Python - Beginner',
  language: 'Python',
  level: 'beginner',
  activities: LESSONS.map(({referenceId, type, topic, question}, index) => ({
    id: index + 1,
    name: question,
    level: 'beginner',
    courseId: 1,
    position: index + 1,
    referenceId,
    type,
    topic,
    finished: isFinished(referenceId),
    revealed: isRevealed(referenceId),
    enabled:
      index === 0 ||
      isFinished(referenceId) ||
      isFinished(LESSONS[index - 1]!.referenceId),
  })),
});

const profile = () => ({
  id: 1,
  username: 'student',
  email: 'student@codex.local',
  createdAt: '2026-10-11T12:00:00.000Z',
  profile: {createdAt: '2026-10-11T12:00:00.000Z'},
  diamonds,
  progress: {
    accumulatedDiamonds: diamonds,
    accumulatedExpirience: diamonds * 2,
    studyDaysThisMonth: studyDays(),
    studyDaysTotal: studyDays(),
    accumulatedTime: null,
  },
});

const lessonOf = (id: string) => {
  const found = LESSONS.find(lesson => lesson.referenceId === id);
  if (!found) {
    throw new Error(`No lesson ${id}`);
  }
  return found;
};

const read = (url: string) => {
  if (url === '/courses/active') {
    return course();
  }
  if (url === '/profile/me') {
    return profile();
  }
  const {
    answer: _a,
    explanations: _e,
    type,
    ...lesson
  } = lessonOf(url.replace('/activities/python/', ''));
  return {...lesson, template_name: type};
};

const progress = (earns: boolean) => ({
  accumulatedDiamonds: earns ? 10 : 0,
  accumulatedExpirience: earns ? 20 : 0,
  accumulatedTime: null,
  studyDaysThisMonth: studyDays(),
  studyDaysTotal: studyDays(),
  consecutiveDays: 1,
});

const write = (url: string, body: {activityId: string; response: string}) => {
  const id = body.activityId;
  const lesson = lessonOf(id);
  if (url === '/user-activities/read') {
    if (lesson.type !== 'explanation') {
      throw new Error('400');
    }
    answers.push({lesson: id, correct: true, revealed: false});
    return {activityId: id, finished: true, progress: progress(false)};
  }
  if (lesson.answer === undefined) {
    throw new Error('400');
  }
  if (url === '/user-activities/answer') {
    if (wrongInARow(id) < 3) {
      throw new Error('409');
    }
    answers.push({lesson: id, correct: false, revealed: true});
    return {activityId: id, correctAnswer: lesson.answer, revealed: true};
  }
  const correct = body.response === lesson.answer;
  const earns = correct && !isFinished(id);
  answers.push({lesson: id, correct, revealed: false});
  diamonds += earns ? 10 : 0;
  // What the explanation is for: the chosen option, or the place of the
  // first line that is out of order.
  const rightLines = lesson.answer.split('\n');
  const reason = lesson.alternatives
    ? Object.entries(lesson.alternatives).find(
        ([, text]) => text === body.response,
      )?.[0]
    : String(
        body.response.split('\n').findIndex((l, i) => l !== rightLines[i]) + 1,
      );
  return {
    id: answers.length,
    activityId: LESSONS.indexOf(lesson) + 1,
    correct,
    finished: correct,
    wrongAnswers: wrongInARow(id),
    canSeeAnswer: wrongInARow(id) >= 3,
    explanation: (lesson.explanations as Record<string, string> | undefined)?.[
      reason ?? ''
    ],
    progress: progress(earns),
  };
};

beforeEach(() => {
  answers = [];
  diamonds = 0;
  jest
    .spyOn(api, 'get')
    .mockImplementation((async (url: string) => ({data: read(url)})) as never);
  jest.spyOn(api, 'post').mockImplementation((async (
    url: string,
    body: never,
  ) => ({
    data: write(url, body),
  })) as never);
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const Tab = createBottomTabNavigator();

it('takes a student from the first lesson to the end of the course', async () => {
  const ref = createNavigationContainerRef<any>();
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <HomeProvider>
        <NavigationContainer ref={ref}>
          <Tab.Navigator screenOptions={{headerShown: false}}>
            <Tab.Screen name="HomeStack" component={HomeStackScreen} />
            <Tab.Screen name="Account" component={Account} />
          </Tab.Navigator>
        </NavigationContainer>
      </HomeProvider>,
    );
  });

  /** The screens of the lessons' stack, the open one last. */
  const stack = () =>
    (ref.getRootState()!.routes[0]!.state?.routes ?? [{name: 'Home'}]).map(
      route => route.name,
    );
  // The path stays under the lesson, so the last match is the open screen's.
  const last = (matches: (node: renderer.ReactTestInstance) => boolean) => {
    const found = tree.root.findAll(matches);
    return found[found.length - 1];
  };
  const tap = (testID: string) =>
    act(async () => {
      const node = last(
        each => each.props.testID === testID && !!each.props.onPress,
      );
      if (!node || node.props.disabled) {
        throw new Error(`${testID} is not there to tap`);
      }
      node.props.onPress();
    });
  const words = () =>
    tree.root
      .findAllByType(Text)
      .map(node => node.props.children)
      .filter((child): child is string => typeof child === 'string');

  // A new student: one open lesson and nothing earned.
  expect(words()).toEqual(
    expect.arrayContaining([
      '0 de 5 lições concluídas',
      '0 diamantes',
      'Começar a lição 1',
      'Bloqueada · abre depois da lição 1',
    ]),
  );

  // Lesson 1: three wrong answers, then the right one is shown.
  await tap('path-start');
  expect(stack()).toEqual(['Home', 'MultipleChoiceExercise']);
  await tap('lesson-option-a');
  await tap('lesson-send');
  expect(words()).toContain('5 seria o resultado de somar 2 e 3.');
  await tap('lesson-send');
  await tap('lesson-send');
  await tap('lesson-see-answer');
  expect(words()).toContain('Esta é a resposta certa.');
  await tap('lesson-continue');

  // Back on the path, not on a result: nothing earned, lesson 2 open.
  expect(stack()).toEqual(['Home']);
  expect(words()).toEqual(
    expect.arrayContaining([
      '1 de 5 lições concluídas',
      '0 diamantes',
      'Começar a lição 2',
    ]),
  );

  // Lesson 2, right at once: the result names what it earned and lesson 3.
  await tap('path-start');
  await tap('lesson-option-b');
  await tap('lesson-send');
  await tap('lesson-continue');
  expect(stack()).toEqual(['Home', 'Finish']);
  expect(words()).toEqual(
    expect.arrayContaining([
      'Lição 2 concluída',
      '10 diamantes',
      '20 XP',
      'Ir para a lição 3',
    ]),
  );

  // Lesson 3 is an explanation: two steps to read, forward and back,
  // and nothing to answer.
  await tap('result-next');
  expect(stack()).toEqual(['Home', 'Explanation']);
  expect(words()).toEqual(
    expect.arrayContaining(['Passo 1 de 2', 'O for repete linhas']),
  );
  await tap('explanation-forward');
  await tap('explanation-back');
  await tap('explanation-forward');
  expect(words()).toEqual(
    expect.arrayContaining([
      'Passo 2 de 2',
      'O range conta a partir do 0',
      'Valores depois deste código',
      'Ir às perguntas',
    ]),
  );

  // Reading it earned nothing and opened lesson 4, which takes its place:
  // words to put in the code instead of options.
  await tap('explanation-forward');
  expect(diamonds).toBe(10);
  expect(stack()).toEqual(['Home', 'CodeCompletionExercise']);
  const range = last(
    node =>
      /^lesson-word-/.test(node.props.testID ?? '') &&
      node.props.accessibilityLabel === 'range' &&
      !!node.props.onPress,
  )!;
  await tap(range.props.testID);
  await tap('lesson-send');
  await tap('lesson-continue');
  expect(words()).toEqual(
    expect.arrayContaining(['Lição 4 concluída', 'Ir para a lição 5']),
  );

  // Lesson 5, the last one: lines to put in order. One move isn't enough,
  // the agent says why, and two more make it right.
  await tap('result-next');
  expect(stack()).toEqual(['Home', 'CodeOrderingExercise']);
  await tap('lesson-line-2-up');
  await tap('lesson-send');
  expect(words()).toEqual(
    expect.arrayContaining([
      'Ainda não está certo.',
      'As linhas com recuo ficam dentro do while. Elas vêm depois dele.',
    ]),
  );
  await tap('lesson-line-4-up');
  await tap('lesson-line-3-up');
  await tap('lesson-send');
  await tap('lesson-continue');
  expect(words()).toEqual(
    expect.arrayContaining([
      'Lição 5 concluída',
      '10 diamantes',
      'Seu progresso está salvo. Você concluiu as lições deste curso.',
    ]),
  );
  await tap('result-back');

  // The path and Conta agree with what the student did.
  expect(stack()).toEqual(['Home']);
  expect(words()).toEqual(
    expect.arrayContaining([
      '5 de 5 lições concluídas',
      '30 diamantes',
      'Você concluiu as lições deste curso.',
    ]),
  );
  await act(async () => ref.navigate('Account'));
  expect(words()).toEqual(
    expect.arrayContaining(['5 de 5 lições concluídas', '60 XP', '1 dia']),
  );

  // Lesson 2 again: right, finished before, so it earns nothing.
  await act(async () => ref.navigate('HomeStack'));
  await tap('path-lesson-2');
  await tap('lesson-option-b');
  await tap('lesson-send');
  await tap('lesson-continue');
  expect(words()).toContain(
    'Você já tinha concluído esta lição. Diamantes e XP são ganhos uma vez por lição.',
  );
  expect(diamonds).toBe(30);
  await tap('result-back');

  // Lesson 1 again, right this time: its answer had been shown.
  const again = async () => {
    await tap('path-lesson-1');
    await tap('lesson-option-b');
    await tap('lesson-send');
    await tap('lesson-continue');
  };
  await again();
  expect(words()).toContain(
    'A resposta desta lição já tinha sido mostrada. Por isso ela não dá diamantes nem XP.',
  );
  expect(diamonds).toBe(30);
  await tap('result-back');

  // Once more: now the student has finished it themselves.
  await again();
  expect(words()).toContain(
    'Você já tinha concluído esta lição. Diamantes e XP são ganhos uma vez por lição.',
  );
  expect(diamonds).toBe(30);
  await tap('result-back');

  // The explanation again: it is read to the end and opens the lesson
  // after it, with the same diamonds as before.
  await tap('path-lesson-3');
  await tap('explanation-forward');
  await tap('explanation-forward');
  expect(stack()).toEqual(['Home', 'CodeCompletionExercise']);
  expect(diamonds).toBe(30);
  act(() => tree.unmount());
});
