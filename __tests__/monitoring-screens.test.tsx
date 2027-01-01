import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import {useForm} from 'react-hook-form';
import {PermissionsAndroid, Platform} from 'react-native';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';
import {getApps} from '@react-native-firebase/app';
import {
  activate,
  fetchConfig,
  getValue,
} from '@react-native-firebase/remote-config';
import {deleteToken, subscribeToTopic} from '@react-native-firebase/messaging';
import {logEvent} from '@react-native-firebase/analytics';
import {onToast, ToastMessage} from '../src/utils/toast';
import {resetAnalyticsData} from '@react-native-firebase/analytics';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
    isFocused: () => true,
  }),
  useFocusEffect: (effect: () => void) =>
    jest
      .requireActual<typeof import('react')>('react')
      .useEffect(effect, [effect]),
}));
jest.mock('../src/modules/Auth/service/refresh-service', () => ({
  ...(jest.requireActual(
    '../src/modules/Auth/service/refresh-service',
  ) as object),
  refreshSession: jest.fn(),
}));

import api from '../src/services/api';
import {AccountContext} from '../src/modules/Account/hooks/account';
import {AccountForm} from '../src/modules/Account/components/Form';
import {
  AuthProvider,
  useAuthProvider,
} from '../src/modules/Auth/hooks/use-auth';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {PathPage} from '../src/modules/Home/pages/PathPage';
import {useLesson} from '../src/modules/Activity/hooks/use-lesson';
import {ActivityType} from '../src/enums';
import {Activity} from '../src/models/course';
import {ListGroup, SwitchRow} from '../src/components/List';
import {setSwitch, startMonitoring} from '../src/services/monitoring';
import {t} from '../src/i18n';

type Mock = jest.Mock<(...args: any[]) => any>;
const apps = getApps as unknown as Mock;

const WithAccount: React.FC<{children: React.ReactNode}> = ({children}) => {
  const {control} = useForm<any>({
    defaultValues: {username: 'student', email: 'student@codex.local'},
  });
  return (
    <AccountContext.Provider
      value={{
        profile: null,
        profileStatus: 'idle',
        loading: false,
        fetchProfile: async () => undefined,
        refreshProfile: async () => undefined,
        handleEditAccount: async () => true,
        toggleSwitch: async () => undefined,
        errors: {},
        control,
        isValid: true,
      }}>
      {children}
    </AccountContext.Provider>
  );
};

// Taken off the screen after each test, so no switch of an earlier test
// is still listening.
const mounted: renderer.ReactTestRenderer[] = [];
const mount = async (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(element);
  });
  mounted.push(tree);
  return tree;
};
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  jest.restoreAllMocks();
});

const openSettings = () =>
  mount(
    <WithAccount>
      <AccountForm />
    </WithAccount>,
  );

const NAMES = ['crashReports', 'usageData', 'notifications'];
const monitoringSwitches = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(SwitchRow)
    .filter(row => NAMES.includes(row.props.testID.replace('switch-', '')));
const tap = (tree: renderer.ReactTestRenderer, name: string) =>
  act(async () => {
    tree.root.findByProps({testID: `switch-${name}`}).props.onValueChange(true);
  });

beforeEach(() => {
  apps.mockReturnValue([{}]);
  Object.defineProperty(Platform, 'OS', {value: 'android'});
  Object.defineProperty(Platform, 'Version', {value: 34});
});

describe('Configurações', () => {
  it('has no monitoring switches in a build without Firebase', async () => {
    apps.mockReturnValue([]);
    const tree = await openSettings();
    expect(monitoringSwitches(tree)).toHaveLength(0);
  });

  it('shows three switches, all off, each saying what is and never is sent', async () => {
    const tree = await openSettings();
    const rows = monitoringSwitches(tree);

    expect(rows.map(row => row.props.label)).toEqual([
      'Enviar avisos de falha',
      'Enviar dados de uso',
      'Receber avisos do CodeXLogi',
    ]);
    expect(rows.map(row => row.props.value)).toEqual([false, false, false]);
    expect(rows[0].props.hint).toMatch(/Nunca envia/);
    expect(rows[1].props.hint).toMatch(/Nunca envia/);
  });

  it('a refused permission puts the switch back and says how to allow it', async () => {
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('denied');
    const tree = await openSettings();

    await tap(tree, 'notifications');

    expect(monitoringSwitches(tree)[2].props.value).toBe(false);
    const group = tree.root
      .findAllByType(ListGroup)
      .find(item => item.props.title === t('monitoring.title'))!;
    expect(group.props.footnote).toBe(t('monitoring.notificationsRefused'));
    expect(group.props.footnote).toMatch(/Configurações do celular/);
  });

  it('says so when a switch could not be turned on', async () => {
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
    (subscribeToTopic as unknown as Mock).mockRejectedValueOnce(
      new Error('offline'),
    );
    const toasts: ToastMessage[] = [];
    const stop = onToast(toast => toasts.push(toast));
    const tree = await openSettings();

    await tap(tree, 'notifications');
    stop();

    expect(monitoringSwitches(tree)[2].props.value).toBe(false);
    expect(toasts).toEqual([
      {
        type: 'error',
        title: t('common.error'),
        message: 'Não deu para ligar. A opção continua desligada.',
      },
    ]);
  });

  it('says everything that is sent', async () => {
    const tree = await openSettings();
    const [crash, usage, notices] = monitoringSwitches(tree).map(
      row => row.props.hint as string,
    );
    [
      'parte do código',
      'versão do app',
      'modelo do celular',
      'versão do Android',
      'código aleatório',
      'fechar e abrir o app',
    ].forEach(words => expect(crash).toContain(words));
    [
      'lição foi aberta ou terminada',
      'conversa com o tutor começou',
      'versão do app',
      'modelo do celular',
      'versão do Android',
      'idioma',
      'país',
      'código aleatório',
    ].forEach(words => expect(usage).toContain(words));
    ['código aleatório', 'versão do app', 'idioma', 'país'].forEach(words =>
      expect(notices).toContain(words),
    );
  });

  it('turns a switch on at once', async () => {
    const tree = await openSettings();
    await tap(tree, 'usageData');
    expect(monitoringSwitches(tree)[1].props.value).toBe(true);
  });
});

describe('signing out', () => {
  it('turns the switches off and deletes what they kept', async () => {
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
    await setSwitch('usageData', true);
    await setSwitch('notifications', true);
    let auth!: ReturnType<typeof useAuthProvider>;
    const Probe = () => {
      auth = useAuthProvider();
      return null;
    };
    await mount(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await act(async () => {
      await auth.logout();
    });

    expect(resetAnalyticsData).toHaveBeenCalled();
    expect(deleteToken).toHaveBeenCalled();
    const tree = await openSettings();
    expect(monitoringSwitches(tree).map(row => row.props.value)).toEqual([
      false,
      false,
      false,
    ]);
  });
});

describe('Início', () => {
  it('shows the notice of this start as plain text, and no other', async () => {
    await setSwitch('usageData', true);
    (activate as unknown as Mock).mockResolvedValue(true);
    (fetchConfig as unknown as Mock).mockResolvedValue(undefined);
    (getValue as unknown as Mock).mockImplementation((_config, key) => ({
      getSource: () => 'remote',
      asString: () =>
        key === 'notice'
          ? 'O tutor está em <b>manutenção</b>\naté as 14h.'
          : '2999-01-01T14:00:00-03:00',
    }));
    await startMonitoring();
    jest.spyOn(api, 'get').mockImplementation(async (url: string) => ({
      data:
        url === '/courses/active'
          ? {
              id: 1,
              name: 'Python',
              language: 'Python',
              level: 'beginner',
              activities: [
                {
                  id: 1,
                  name: 'Atividade 1',
                  type: 'multiple_choice',
                  referenceId: 'ref-1',
                  courseId: 1,
                  position: 1,
                  enabled: true,
                  finished: false,
                },
              ],
            }
          : {id: 1, diamonds: 0, progress: null},
    }));

    const tree = await mount(
      <HomeProvider>
        <PathPage {...({navigation: {navigate: jest.fn()}} as any)} />
      </HomeProvider>,
    );

    const notice = tree.root.findAll(
      node => node.type === Text && node.props.testID === 'path-notice-team',
    );
    expect(notice).toHaveLength(1);
    expect(notice[0].props.children).toBe(
      'O tutor está em manutenção até as 14h.',
    );
  });
});

describe('a lesson', () => {
  const QUESTION = 'Qual linha repete o texto de Ana Souza?';
  const ANSWER = 'for nome in ["Ana Souza"]: print(nome)';
  const activity = {
    id: 7,
    name: 'Atividade de Ana',
    description: 'Descrição com Ana',
    type: ActivityType.multiple_choice,
    referenceId: 'ref-7',
    courseId: 1,
    topic: 'Control Structures',
    enabled: true,
    finished: false,
  } as Activity;
  const course = {
    id: 1,
    name: 'Python',
    language: 'Python',
    level: 'beginner',
    activities: [activity],
  };
  const events = () =>
    (logEvent as unknown as Mock).mock.calls.map(call => call.slice(1));

  const open = async () => {
    jest.spyOn(api, 'get').mockImplementation(async (url: string) => ({
      data:
        url === '/courses/active'
          ? course
          : url.startsWith('/activities/')
          ? {question: QUESTION, alternatives: {a: ANSWER, b: 'print(Ana)'}}
          : {id: 1, diamonds: 0, progress: null},
    }));
    let lesson!: ReturnType<typeof useLesson>;
    const Probe = () => {
      lesson = useLesson(activity, ActivityType.multiple_choice);
      return null;
    };
    await mount(
      <HomeProvider>
        <Probe />
      </HomeProvider>,
    );
    return () => lesson;
  };

  beforeEach(async () => {
    (logEvent as unknown as Mock).mockClear();
    await setSwitch('usageData', true);
  });

  it('says which kind, unit and language was opened and finished, and nothing the student read or wrote', async () => {
    const lesson = await open();
    expect(lesson().phase).toBe('ready');
    expect(events()).toEqual([
      [
        'lesson_opened',
        {
          kind: 'multiple_choice',
          unit: 'control_structures',
          language: 'python',
        },
      ],
    ]);

    jest.spyOn(api, 'post').mockResolvedValue({data: {correct: false}});
    await act(async () => lesson().send('print(Ana)'));
    expect(events()).toHaveLength(1);

    jest.spyOn(api, 'post').mockResolvedValue({data: {correct: true}});
    await act(async () => lesson().send(ANSWER));

    expect(events()[1]).toEqual([
      'lesson_finished',
      {
        kind: 'multiple_choice',
        unit: 'control_structures',
        language: 'python',
      },
    ]);
    expect(events()).toHaveLength(2);
    expect(JSON.stringify(events())).not.toMatch(/ana|souza|print|ref-7/i);
  });

  it('sends nothing with the switch off', async () => {
    await setSwitch('usageData', false);
    const lesson = await open();
    expect(lesson().phase).toBe('ready');
    expect(events()).toEqual([]);
  });
});
