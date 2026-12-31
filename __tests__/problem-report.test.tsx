import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {
  AccessibilityInfo,
  NativeModules,
  Platform,
  TextInput,
} from 'react-native';
import {AxiosError} from 'axios';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-vector-icons/Feather', () => 'FeatherIcon');
const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
let mockParams: object | undefined;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({navigate: mockNavigate, goBack: mockGoBack}),
  useRoute: () => ({params: mockParams}),
  useFocusEffect: () => undefined,
}));
// What Firebase would get: nothing may.
jest.mock('../src/services/monitoring', () => ({
  ...jest.requireActual<object>('../src/services/monitoring'),
  trackEvent: jest.fn(),
  reportError: jest.fn(),
}));

import DefaultButton from '../src/components/DefaultButton';
import {Notice} from '../src/components/Notice';
import ptBR from '../src/i18n/pt-BR';
import {BaseFormError} from '../src/models/base-form-error';
import {ConnectionError} from '../src/models/connection-error';
import {LessonScreen} from '../src/modules/Activity/components/LessonFrame';
import {problemSchema} from '../src/modules/ProblemReport/form';
import {
  MAX_PROBLEM_TEXT,
  PROBLEM_KINDS,
  ProblemContext,
} from '../src/modules/ProblemReport/models';
import {ProblemReportPage} from '../src/modules/ProblemReport/pages/ProblemReportPage';
import {
  reportOf,
  sendProblemReport,
} from '../src/modules/ProblemReport/service/problem-report-service';
import {deviceDetails} from '../src/modules/ProblemReport/utils/device';
import {
  forgetDraft,
  forgetDrafts,
  keepDraft,
  readDraft,
} from '../src/modules/ProblemReport/utils/draft';
import {
  lessonProblem,
  whatGoes,
} from '../src/modules/ProblemReport/utils/what-goes';
import api from '../src/services/api';
import {reportError, trackEvent} from '../src/services/monitoring';

const words = ptBR.report;
const DEVICE = {
  appVersion: '1.0-beta',
  androidVersion: '14',
  deviceModel: 'samsung SM-A155M',
};
const LESSON = {
  referenceId: '67184d947555eb9485db5713',
  name: 'O que este código mostra na tela?',
  recordId: 'py-V2-1',
  version: 3,
};
const IN_LESSON: ProblemContext = {screen: 'lesson', lesson: LESSON};

type Tree = renderer.ReactTestRenderer;

let post: jest.SpiedFunction<typeof api.post>;
let said: jest.SpiedFunction<typeof AccessibilityInfo.announceForAccessibility>;
let focused: jest.SpiedFunction<
  typeof AccessibilityInfo.sendAccessibilityEvent
>;

const phone = (constants: object | undefined, versionName?: unknown) => {
  Object.defineProperty(Platform, 'OS', {value: 'android', configurable: true});
  Object.defineProperty(Platform, 'constants', {
    value: constants,
    configurable: true,
  });
  NativeModules.AppInfo = versionName === undefined ? undefined : {versionName};
};

beforeEach(() => {
  mockParams = undefined;
  mockNavigate.mockReset();
  mockGoBack.mockReset();
  forgetDrafts();
  phone(
    {Release: '14', Manufacturer: 'samsung', Model: 'SM-A155M'},
    '1.0-beta',
  );
  post = jest.spyOn(api, 'post').mockResolvedValue({data: {id: 12}});
  said = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => undefined);
  focused = jest
    .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
    .mockImplementation(() => undefined);
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const ACCOUNT: ProblemContext = {screen: 'account'};
const open = async (params?: ProblemContext) => {
  mockParams = params;
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(<ProblemReportPage />);
  });
  return tree;
};

const textsOf = (tree: Tree): string[] =>
  tree.root
    .findAll(node => (node.type as unknown) === 'Text')
    .map(node =>
      [node.props.children]
        .flat(Infinity)
        .filter(child => typeof child === 'string' || typeof child === 'number')
        .join(''),
    )
    .filter(Boolean);
const shows = (tree: Tree, text: string) => textsOf(tree).includes(text);
const byId = (tree: Tree, testID: string) =>
  tree.root.findAll(node => node.props.testID === testID)[0];
const choose = (tree: Tree, kind: string) =>
  act(async () => byId(tree, `report-kind-${kind}`).props.onPress());
const field = (tree: Tree) => tree.root.findByType(TextInput);
const write = (tree: Tree, text: string) =>
  act(async () => field(tree).props.onChangeText(text));
const send = (tree: Tree) =>
  act(async () => {
    tree.root
      .findAllByType(DefaultButton)
      .find(button => button.props.title === words.send)!
      .props.onPress();
  });
const goes = (tree: Tree) =>
  byId(tree, 'report-goes')
    .findAll(node => (node.type as unknown) === 'Text')
    .map(node => node.props.children);
const offline = () =>
  new AxiosError('Network Error', 'ERR_NETWORK', undefined, {});
const answered = (status: number, data: object) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, {}, {
    status,
    data,
  } as never);

describe('the words of the screen', () => {
  it('offers the four kinds, in this order', () => {
    expect(PROBLEM_KINDS).toEqual([
      'app_broken',
      'lesson_error',
      'unclear',
      'other',
    ]);
    expect(Object.values(words.kinds)).toEqual([
      'O app parou ou não funciona',
      'Uma lição tem um erro',
      'Não entendi o que fazer',
      'Outro problema',
    ]);
  });

  it('says who reads it and that an answer may come by email, with no date', () => {
    expect(words.sentBody).toBe(
      'O Vitor lê todos os relatos. Ele pode responder no email da sua conta. Não há prazo para a resposta.',
    );
    expect(`${words.sentBody} ${words.sentNumber}`).not.toMatch(
      /\bhoras?\b|\bdias?\b|em breve|logo|rápido/i,
    );
  });

  it('says what never goes with a report', () => {
    expect(words.notSent).toBe(
      'Não vai junto: foto da tela, conversa com o tutor, nem resposta que você deu em uma lição.',
    );
  });
});

describe('what is sent', () => {
  it('is the kind, the screen and what the phone knows', () => {
    expect(reportOf('unclear', '   ', {screen: 'account'}, DEVICE)).toEqual({
      kind: 'unclear',
      screen: 'account',
      ...DEVICE,
    });
  });

  it('is also the text, trimmed, and the lesson with the version seen', () => {
    expect(
      reportOf('lesson_error', ' A b está certa. ', IN_LESSON, {}),
    ).toEqual({
      kind: 'lesson_error',
      text: 'A b está certa.',
      screen: 'lesson',
      lessonId: LESSON.referenceId,
      lessonVersion: 3,
    });
  });

  it('has no version for a lesson whose record the app does not know', () => {
    const {recordId: _id, version: _version, ...unknown} = LESSON;
    const report = reportOf(
      'lesson_error',
      '',
      {screen: 'lesson_not_loaded', lesson: unknown},
      {},
    );

    expect(report).toEqual({
      kind: 'lesson_error',
      screen: 'lesson_not_loaded',
      lessonId: LESSON.referenceId,
    });
  });

  // The promise of the screen: every field that leaves has its line, and
  // every line is a field that leaves.
  it.each<[string, ProblemContext, object]>([
    ['from Conta', {screen: 'account'}, DEVICE],
    ['from a lesson', IN_LESSON, DEVICE],
    ['from a phone that says nothing', IN_LESSON, {}],
    ['from a path that did not load', {screen: 'path_not_loaded'}, DEVICE],
    [
      'from a lesson that did not load',
      {screen: 'lesson_not_loaded', lesson: {...LESSON, recordId: undefined}},
      {appVersion: '1.0'},
    ],
  ])('is exactly what the screen lists: %s', (_name, context, device) => {
    const {kind, text, lessonVersion, ...rest} = reportOf(
      'other',
      'x',
      context,
      device,
    );
    const lines = whatGoes(context, device);

    expect([kind, text]).toEqual(['other', 'x']);
    expect(lines.map(line => line.field).sort()).toEqual(
      [...Object.keys(rest), 'account'].sort(),
    );
    // The version goes only when the lesson's line says it.
    const lessonLine = lines.find(line => line.field === 'lessonId')?.line;
    expect(lessonVersion !== undefined).toBe(
      !!lessonLine?.includes(`versão ${context.lesson?.version}`),
    );
  });

  it('is listed in words', () => {
    expect(whatGoes(IN_LESSON, DEVICE).map(({line}) => line)).toEqual([
      'Tela: Lição',
      'Lição: py-V2-1, versão 3',
      'Versão do app: 1.0-beta',
      'Versão do Android: 14',
      'Modelo do celular: samsung SM-A155M',
      'Sua conta, para o Vitor saber de quem é o relato.',
    ]);
    expect(
      whatGoes(
        {screen: 'lesson_not_loaded', lesson: {...LESSON, version: undefined}},
        {},
      ).map(({line}) => line),
    ).toEqual([
      'Tela: Lição que não abriu',
      'Lição: O que este código mostra na tela?',
      'Sua conta, para o Vitor saber de quem é o relato.',
    ]);
  });
});

describe('the lesson of a report', () => {
  const activity = {referenceId: LESSON.referenceId, name: LESSON.name};

  it('has the record id and version once the lesson loaded with them', () => {
    expect(
      lessonProblem(activity, {recordId: 'py-V2-1', recordVersion: 3}, true),
    ).toEqual(IN_LESSON);
  });

  it('has only its id and name before that, or without a record', () => {
    const plain = {
      screen: 'lesson_not_loaded',
      lesson: {referenceId: LESSON.referenceId, name: LESSON.name},
    };
    expect(lessonProblem(activity, null, false)).toEqual(plain);
    expect(lessonProblem(activity, {recordId: 'py-V2-1'}, false)).toEqual(
      plain,
    );
    expect(
      lessonProblem(activity, {recordId: '', recordVersion: 0}, false),
    ).toEqual(plain);
    expect(lessonProblem(undefined, null, false)).toEqual({
      screen: 'lesson_not_loaded',
    });
  });
});

describe('what the phone says of itself', () => {
  it('is the app version, the Android version and the model', () => {
    expect(deviceDetails()).toEqual(DEVICE);
  });

  it('does not say the maker twice', () => {
    phone({Release: '13', Manufacturer: 'motorola', Model: 'motorola edge 40'});
    expect(deviceDetails()).toEqual({
      androidVersion: '13',
      deviceModel: 'motorola edge 40',
    });
  });

  it('leaves out what it does not know', () => {
    phone(undefined);
    expect(deviceDetails()).toEqual({});
    phone({Release: '', Model: 5}, '');
    expect(deviceDetails()).toEqual({deviceModel: '5'});
  });

  it('is one short line of plain characters, as the API takes it', () => {
    phone(
      {Release: '14\nBcc: x@example.com', Manufacturer: 'x', Model: '<b>A</b>'},
      'v'.repeat(40),
    );
    const details = deviceDetails();

    expect(details.androidVersion).toBe('14 Bcc x example.com');
    expect(details.deviceModel).toBe('x b A /b');
    expect(details.appVersion).toHaveLength(32);
  });
});

describe('the rules of the form', () => {
  const check = (form: object) =>
    problemSchema.validate(form, {abortEarly: false}).then(
      () => [],
      (err: {inner: {path: string; message: string}[]}) =>
        err.inner.map(({path, message}) => `${path}: ${message}`),
    );

  it('asks for a kind', async () => {
    expect(await check({kind: null, text: 'x'})).toEqual([
      'kind: Escolha o que aconteceu.',
    ]);
    expect(await check({kind: 'spam', text: 'x'})).toEqual([
      'kind: Escolha o que aconteceu.',
    ]);
  });

  it('asks for a text only for "Outro problema"', async () => {
    for (const kind of ['app_broken', 'lesson_error', 'unclear']) {
      expect(await check({kind, text: ''})).toEqual([]);
    }
    expect(await check({kind: 'other', text: '   '})).toEqual([
      'text: Escreva o que aconteceu.',
    ]);
    expect(await check({kind: 'other', text: 'x'})).toEqual([]);
  });

  it('takes up to 1000 characters', async () => {
    expect(MAX_PROBLEM_TEXT).toBe(1000);
    expect(await check({kind: 'unclear', text: 'x'.repeat(1000)})).toEqual([]);
    expect(await check({kind: 'unclear', text: 'x'.repeat(1001)})).toEqual([
      'text: Use até 1000 caracteres.',
    ]);
  });
});

describe('sending', () => {
  const report = {kind: 'unclear', screen: 'account'} as const;

  it('posts the report and answers with its number', async () => {
    await expect(sendProblemReport(report)).resolves.toBe(12);
    expect(post).toHaveBeenCalledWith('/problem-reports', report);
  });

  it('says there is no connection, and that nothing was lost', async () => {
    post.mockRejectedValue(offline());

    const err = await sendProblemReport(report).catch(e => e);

    expect(err).toBeInstanceOf(ConnectionError);
    expect(err.message).toBe(words.offline);
  });

  it("shows the API's sentence when a limit was reached", async () => {
    const message =
      'Você já enviou 10 relatos hoje. Amanhã você pode enviar de novo.';
    post.mockRejectedValue(
      answered(429, {error: 'PROBLEM_REPORT_DAILY_LIMIT', message}),
    );

    const err = await sendProblemReport(report).catch(e => e);

    expect(err).toBeInstanceOf(BaseFormError);
    expect(err.message).toBe(message);
    expect(err.fields).toEqual([]);
  });

  it('gives a refused field back to the form', async () => {
    const fields = [
      {field: 'text', message: 'Escreva o que aconteceu.'},
      {field: 'screen', message: 'screen must be one of…'},
    ];
    post.mockRejectedValue(answered(400, {fields}));

    const err = await sendProblemReport(report).catch(e => e);

    expect(err.fields).toEqual([fields[0]]);
  });

  it('says it was not sent for any other answer', async () => {
    post.mockRejectedValue(answered(500, {}));
    expect((await sendProblemReport(report).catch(e => e)).message).toBe(
      words.failed,
    );
    post.mockResolvedValue({data: {}});
    await expect(sendProblemReport(report)).rejects.toThrow();
  });
});

describe('Relatar um problema', () => {
  it('lists what goes with it before anything is sent', async () => {
    const tree = await open({screen: 'account'});

    expect(goes(tree)).toEqual([
      'Tela: Conta',
      'Versão do app: 1.0-beta',
      'Versão do Android: 14',
      'Modelo do celular: samsung SM-A155M',
      'Sua conta, para o Vitor saber de quem é o relato.',
    ]);
    expect(shows(tree, words.notSent)).toBe(true);
    expect(shows(tree, words.lessonAttached)).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });

  it('says in a lesson that the lesson is attached, and which', async () => {
    const tree = await open(IN_LESSON);

    expect(shows(tree, words.lessonAttached)).toBe(true);
    expect(goes(tree)).toContain('Lição: py-V2-1, versão 3');
  });

  it('sends what was chosen and written, and nothing the screen did not list', async () => {
    const tree = await open(IN_LESSON);
    await choose(tree, 'lesson_error');
    await write(tree, 'A opção b também está certa.');
    await send(tree);

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/problem-reports', {
      kind: 'lesson_error',
      text: 'A opção b também está certa.',
      screen: 'lesson',
      lessonId: LESSON.referenceId,
      lessonVersion: 3,
      ...DEVICE,
    });
  });

  it('then says who reads it, gives the number and offers the way back', async () => {
    const tree = await open();
    await choose(tree, 'unclear');
    await send(tree);

    expect(shows(tree, 'Relato enviado')).toBe(true);
    expect(shows(tree, 'O número do seu relato é 12.')).toBe(true);
    expect(shows(tree, words.sentBody)).toBe(true);
    expect(said).toHaveBeenLastCalledWith(
      `Relato enviado. O número do seu relato é 12. ${words.sentBody}`,
    );
    // A screen reader goes to the title of what took the form's place.
    expect(focused).toHaveBeenCalledWith(expect.anything(), 'focus');
    // The form is gone: nothing to send twice.
    expect(tree.root.findAllByType(TextInput)).toEqual([]);
    await act(async () => byId(tree, 'report-done').props.onPress());
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it('starts empty again after a report was sent', async () => {
    const tree = await open();
    await choose(tree, 'other');
    await write(tree, 'O som não toca.');
    await send(tree);
    act(() => tree.unmount());

    expect(readDraft(ACCOUNT)).toEqual({kind: null, text: ''});
    const again = await open();
    expect(field(again).props.value).toBe('');
  });

  it('asks for a kind first, aloud, and sends nothing', async () => {
    const tree = await open();
    await write(tree, 'Não sei o que escolher.');
    await send(tree);

    expect(post).not.toHaveBeenCalled();
    expect(byId(tree, 'report-kind-error').props.children).toBe(
      'Escolha o que aconteceu.',
    );
    expect(said).toHaveBeenCalledWith('Escolha o que aconteceu.');
    expect(field(tree).props.value).toBe('Não sei o que escolher.');
  });

  it('asks for the text of "Outro problema", with the name of the field', async () => {
    const tree = await open();
    await choose(tree, 'other');
    await send(tree);

    expect(post).not.toHaveBeenCalled();
    expect(field(tree).props.accessibilityLabel).toBe(
      'Explique com suas palavras',
    );
    expect(field(tree).props.accessibilityHint).toBe(
      'Escreva o que aconteceu.',
    );
    expect(said).toHaveBeenCalledWith(
      'Explique com suas palavras: Escreva o que aconteceu.',
    );

    // Another kind needs no text: the error goes with the choice.
    await choose(tree, 'app_broken');
    expect(field(tree).props.accessibilityLabel).toBe(
      'Explique com suas palavras (opcional)',
    );
    expect(field(tree).props.accessibilityHint).toBe(
      'Até 1000 caracteres. Você escreveu 0.',
    );
    await send(tree);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('cuts no pasted text: it says the limit, and sends nothing over it', async () => {
    const tree = await open();
    await choose(tree, 'lesson_error');
    const pasted = 'a'.repeat(1001);
    await write(tree, pasted);

    expect(field(tree).props.maxLength).toBeUndefined();
    await send(tree);

    expect(post).not.toHaveBeenCalled();
    expect(field(tree).props.value).toBe(pasted);
    expect(field(tree).props.accessibilityHint).toBe(
      'Use até 1000 caracteres.',
    );
  });

  it('says how many characters were written', async () => {
    const tree = await open();
    await write(tree, 'abc');

    expect(field(tree).props.accessibilityHint).toBe(
      'Até 1000 caracteres. Você escreveu 3.',
    );
  });

  it('keeps everything when there is no internet, and says so', async () => {
    post.mockRejectedValue(offline());
    const tree = await open(IN_LESSON);
    await choose(tree, 'other');
    await write(tree, 'A lição 3 não abre.');
    await send(tree);

    expect(shows(tree, 'O relato não foi enviado')).toBe(true);
    expect(shows(tree, words.offline)).toBe(true);
    expect(said).toHaveBeenLastCalledWith(
      `O relato não foi enviado. ${words.offline}`,
    );
    expect(field(tree).props.value).toBe('A lição 3 não abre.');
    expect(
      byId(tree, 'report-kind-other').props.accessibilityState.checked,
    ).toBe(true);

    // The same button sends it once the internet is back.
    post.mockResolvedValue({data: {id: 13}});
    await send(tree);
    expect(shows(tree, 'O número do seu relato é 13.')).toBe(true);
    expect(post.mock.calls[1][1]).toMatchObject({text: 'A lição 3 não abre.'});
  });

  it('keeps everything when the API refuses, and shows its sentence', async () => {
    const message =
      'Você já enviou 10 relatos hoje. Amanhã você pode enviar de novo.';
    post.mockRejectedValue(answered(429, {message}));
    const tree = await open();
    await choose(tree, 'unclear');
    await write(tree, 'Não achei o botão.');
    await send(tree);

    expect(shows(tree, message)).toBe(true);
    expect(field(tree).props.value).toBe('Não achei o botão.');
    expect(readDraft(ACCOUNT)).toEqual({
      kind: 'unclear',
      text: 'Não achei o botão.',
    });
  });

  it('shows under the field what the API refused in it', async () => {
    post.mockRejectedValue(
      answered(400, {
        fields: [{field: 'text', message: 'Use até 1000 caracteres.'}],
      }),
    );
    const tree = await open();
    await choose(tree, 'unclear');
    await write(tree, 'x');
    await send(tree);

    expect(field(tree).props.accessibilityHint).toBe(
      'Use até 1000 caracteres.',
    );
    expect(field(tree).props.value).toBe('x');
  });

  it('keeps what was written when the student leaves and comes back', async () => {
    const tree = await open(IN_LESSON);
    await choose(tree, 'lesson_error');
    await write(tree, 'Falta um parêntese no código.');
    act(() => tree.unmount());

    const again = await open(IN_LESSON);

    expect(field(again).props.value).toBe('Falta um parêntese no código.');
    expect(
      byId(again, 'report-kind-lesson_error').props.accessibilityState.checked,
    ).toBe(true);
  });

  it('never puts the words about one lesson in the report of another', async () => {
    const tree = await open(IN_LESSON);
    await choose(tree, 'lesson_error');
    await write(tree, 'Falta um parêntese no código.');
    act(() => tree.unmount());

    const other = {
      screen: 'lesson' as const,
      lesson: {referenceId: 'another-lesson', name: 'Outra lição'},
    };
    for (const context of [other, ACCOUNT]) {
      const elsewhere = await open(context);
      expect(field(elsewhere).props.value).toBe('');
      act(() => elsewhere.unmount());
    }

    expect(field(await open(IN_LESSON)).props.value).toBe(
      'Falta um parêntese no código.',
    );
  });

  it('sends one report for two taps', async () => {
    let arrive!: (answer: object) => void;
    post.mockReturnValue(new Promise(resolve => (arrive = resolve)) as never);
    const tree = await open();
    await choose(tree, 'unclear');
    await send(tree);
    await send(tree);

    expect(post).toHaveBeenCalledTimes(1);
    await act(async () => arrive({data: {id: 12}}));
    expect(shows(tree, 'Relato enviado')).toBe(true);
  });

  it('tells Firebase nothing, sent or not', async () => {
    const tree = await open();
    await choose(tree, 'unclear');
    post.mockRejectedValueOnce(offline());
    await send(tree);
    await send(tree);

    expect(shows(tree, 'Relato enviado')).toBe(true);
    expect(trackEvent).not.toHaveBeenCalled();
    expect(reportError).not.toHaveBeenCalled();
    // Nor past the app's one door to Firebase.
    for (const library of ['analytics', 'crashlytics', 'messaging']) {
      const calls = jest.requireMock<Record<string, jest.Mock>>(
        `@react-native-firebase/${library}`,
      );
      for (const call of Object.values(calls)) {
        expect(call).not.toHaveBeenCalled();
      }
    }
  });
});

describe('the draft', () => {
  it('is kept in memory and forgotten when asked', () => {
    keepDraft(ACCOUNT, {kind: 'other', text: 'abc'});
    keepDraft(IN_LESSON, {kind: 'unclear', text: 'def'});
    expect(readDraft(ACCOUNT)).toEqual({kind: 'other', text: 'abc'});

    forgetDraft(ACCOUNT);
    expect(readDraft(ACCOUNT)).toEqual({kind: null, text: ''});
    expect(readDraft(IN_LESSON)).toEqual({kind: 'unclear', text: 'def'});

    forgetDrafts();
    expect(readDraft(IN_LESSON)).toEqual({kind: null, text: ''});
  });
});

describe('the ways in', () => {
  const render = (element: React.ReactElement) => {
    let tree!: Tree;
    act(() => {
      tree = renderer.create(element);
    });
    return tree;
  };

  it('a lesson has the report in its header, with the lesson attached', () => {
    const report = jest.fn();
    const tree = render(
      <LessonScreen onBack={jest.fn()} onReport={report}>
        {null}
      </LessonScreen>,
    );
    const flag = byId(tree, 'lesson-report');

    expect(flag.props.accessibilityLabel).toBe('Relatar um problema');
    expect(flag.props.accessibilityRole).toBe('button');
    act(() => flag.props.onPress());
    expect(report).toHaveBeenCalledTimes(1);
  });

  it('a message that something failed has it under its button', () => {
    const report = jest.fn();
    const tree = render(
      <Notice
        text="Não foi possível carregar a trilha."
        action={{title: 'Tentar de novo', onPress: jest.fn()}}
        onReport={report}
      />,
    );
    const link = byId(tree, 'notice-report');

    expect(textsOf(tree)).toContain('Relatar um problema');
    act(() => link.props.onPress());
    expect(report).toHaveBeenCalledTimes(1);
  });

  it('a message that is not a failure has none', () => {
    const tree = render(
      <Notice
        text="Você ainda não tem um curso."
        action={{title: 'Escolher um curso', onPress: jest.fn()}}
      />,
    );

    expect(byId(tree, 'notice-report')).toBeUndefined();
  });
});
