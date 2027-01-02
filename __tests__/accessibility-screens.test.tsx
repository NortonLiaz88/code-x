import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {
  NativeModules,
  Platform,
  AccessibilityInfo,
  Dimensions,
  KeyboardAvoidingView,
  StyleSheet,
} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {PaperProvider} from 'react-native-paper';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

// Drawn as an element with its colour, so the colour can be checked.
jest.mock('iconsax-react-native', () => {
  const {createElement} = require('react');
  return new Proxy(
    {},
    {
      get: (_, name) => (props: object) =>
        createElement('Icon', {name, ...props}),
    },
  );
});
// Jest can't load these as they are published.
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));
jest.mock('react-native-responsive-screen', () => ({
  heightPercentageToDP: (percent: number) => percent * 8,
  widthPercentageToDP: (percent: number) => percent * 3.6,
}));
jest.mock('react-native-uuid', () => ({v4: () => 'id'}));
jest.mock('react-native-vector-icons/Feather', () => 'FeatherIcon');
// Paper's checkbox.
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => ({
  __esModule: true,
  default: 'PaperIcon',
}));
// MVP 3 and 4: not in the first version.
jest.mock('../src/routes/schedule.stack.routes', () => ({}));
jest.mock('../src/screens/Store', () => ({}));
// The first store version: MVP 1 and MVP 2, by the rule in sections.ts.
jest.mock('../src/config/sections', () => {
  const sections = jest.requireActual<typeof import('../src/config/sections')>(
    '../src/config/sections',
  );
  return {
    ...sections,
    HOME_TAB: 'HomeStack',
    isSectionEnabled: (section: never) => sections.isSectionEnabled(section, 2),
  };
});

let mockAuth: Record<string, unknown> = {};
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  TEST_LOGIN_AVAILABLE: true,
  useAuthProvider: () => mockAuth,
}));

import {useForm} from 'react-hook-form';

import api from '../src/services/api';
import {AppHeader} from '../src/components/AppHeader';
import {ToastCard} from '../src/components/AppToast';
import {ConfirmDialog} from '../src/components/ConfirmDialog';
import {ActivityType} from '../src/enums';
import {MessageStatus, MessageType} from '../src/models/message';
import {AccountHomePage} from '../src/modules/Account/pages/AccountHome';
import {AccountProvider} from '../src/modules/Account/hooks/account';
import {CodeBlock} from '../src/modules/Chat/components/CodeBlock';
import {JumpToLatest} from '../src/modules/Chat/components/JumpToLatest';
import {ReportAnswerDialog} from '../src/modules/Chat/components/ReportAnswer';
import {ChatContext} from '../src/modules/Chat/hooks/useMessage';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {STEPS} from '../src/modules/SignUp/steps';
import ptBR from '../src/i18n/pt-BR';
import {AccountEmail} from '../src/screens/AccountEmail';
import {AccountForm} from '../src/screens/AccountForm';
import {AccountPassword} from '../src/screens/AccountPassword';
import Chat from '../src/screens/Chat';
import {ChatHistory} from '../src/screens/ChatHistory';
import CodeCompletion from '../src/screens/CodeCompletion';
import CodeOrdering from '../src/screens/CodeOrdering';
import Courses from '../src/screens/Courses';
import Explanation from '../src/screens/Explanation';
import ForgotPassword from '../src/screens/ForgotPassword';
import Home from '../src/screens/Home';
import LessonUnavailable from '../src/screens/LessonUnavailable';
import Login from '../src/screens/Login';
import MultipleChoice from '../src/screens/MultipleChoice';
import Onboarding from '../src/screens/Onboarding';
import PrivacyPolicy from '../src/screens/PrivacyPolicy';
import ProblemReport from '../src/screens/ProblemReport';
import {forgetDrafts} from '../src/modules/ProblemReport/utils/draft';
import ResetPassword from '../src/screens/ResetPassword';
import Result from '../src/screens/Result';
import {saveTripSecret} from '../src/modules/SocialLogin/service/trip-store';
import SocialLogin from '../src/screens/SocialLogin';
import SignUp from '../src/screens/SignUp';
import {AccountStackScreen} from '../src/routes/account.stack.routes';
import {AppStackRoutes} from '../src/routes/app.routes';
import {AuthRoutes} from '../src/routes/auth.routes';
import {ChatStackScreen} from '../src/routes/chat.stack.routes';
import {HomeStackScreen} from '../src/routes/home.stack.routes';
import {readTitleOnOpen} from '../src/hooks/useScreenTitle';
import {DECORATION, DRAWN, Pair, TEXT} from '../tools/colour-pairs';
import {contrast, onTop} from '../tools/contrast';

// Every screen of the first store version (MVP 1 and MVP 2), in the states
// a student meets, drawn on a 360 x 800 phone with the font at 100 %, at
// 130 % ("large") and at 200 %. For each one the test reads what is really on screen and lists
// what a student with TalkBack, low vision or a tremor would trip on.
//
// A new screen or a new state goes in SCREENS. To see a rule work, break
// it: take a label away, or make a button 40 dp.

const MIN_TARGET = 48;
const MAX_SLOP = 12;
const STATUS_BAR = 24;
const TEXT_CONTRAST = 4.5;
const DRAWING_CONTRAST = 3;

/* What the API answers --------------------------------------------------- */

const lesson = (position: number, type: string, extra = {}) => ({
  id: position,
  name: `Lição ${position}`,
  level: 'beginner',
  courseId: 1,
  position,
  referenceId: `ref-${position}`,
  type,
  topic: 'Control Structures',
  finished: false,
  revealed: false,
  enabled: false,
  status: 'draft',
  ...extra,
});

// One lesson of each state: done, current, open and locked.
const ACTIVITIES = [
  lesson(1, 'explanation', {finished: true, enabled: true}),
  lesson(2, 'multiple_choice', {enabled: true}),
  lesson(3, 'code_completion_exercise', {enabled: true}),
  lesson(4, 'code_organization'),
];

const course = (activities: object[] = ACTIVITIES) => ({
  id: 1,
  name: 'Python - Beginner',
  language: 'Python',
  level: 'beginner',
  activities,
});

const PROFILE = {
  id: 1,
  username: 'maria.eduarda',
  email: 'maria@example.com',
  profile: {createdAt: '2026-10-11T12:00:00.000Z'},
  userPreference: {soundEffects: true, vibration: false, chatAnimation: true},
  diamonds: 10,
  progress: {
    accumulatedDiamonds: 10,
    accumulatedExpirience: 20,
    accumulatedTime: null,
    studyDaysThisMonth: 1,
    studyDaysTotal: 4,
  },
};

const QUESTION = {
  template_name: 'multiple_choice',
  topic: 'Control Structures',
  question: 'O que este código mostra na tela?',
  code: '```python\nx = 2\nprint(x * 3)\n```',
  alternatives: {a: '5', b: 'print(x)'},
  hint: 'O sinal * multiplica.',
  status: 'draft',
};
const LESSONS = {
  choice: QUESTION,
  screens: {
    ...QUESTION,
    options_are_output: true,
    alternatives: {a: 'passou', b: 'passou\nfim'},
  },
  completion: {
    ...QUESTION,
    template_name: 'code_completion_exercise',
    code: '```python\nfor i in ____(3):\n    print(i)\n```',
    alternatives: {a: 'list', b: 'range'},
  },
  ordering: {
    ...QUESTION,
    template_name: 'code_organization',
    code: undefined,
    alternatives: undefined,
    code_lines: ['    print(numero)', 'numero = 1', 'while numero <= 3:'],
  },
  explanation: {
    ...QUESTION,
    template_name: 'explanation',
    code: undefined,
    alternatives: undefined,
    steps: [
      {
        title: 'O range conta a partir do 0',
        text: '`range(3)` entrega os números 0, 1 e 2.',
        code: '```python\nfor i in range(3):\n    print(i)\n```',
        output: '0\n1\n2',
        variables: [{name: 'i', value: '2'}],
      },
      {
        title: 'Um nome que não existe para o programa',
        text: 'O Python diz o nome do erro.',
        code: '```python\nprint(idade)\n```',
        error: "NameError: name 'idade' is not defined",
      },
    ],
  },
};

const CONVERSATIONS = [
  {
    referenceId: 'c1',
    topic: 'Laços',
    subject: 'fundamentals',
    preview: 'O que é um laço de repetição?',
    createdAt: '2026-12-30T10:00:00.000Z',
    lastMessageAt: '2026-12-30T10:05:00.000Z',
  },
];

type Answers = Record<string, unknown>;
const FAILS = Symbol('fails');
const NEVER = Symbol('never');
const NO_COURSE = Symbol('no course');

const SERVER: Answers = {
  '/courses/active': course(),
  '/courses': [
    {
      id: 1,
      name: 'Python',
      language: 'Python',
      level: 'beginner',
      lessons: 4,
      finished: 1,
      active: true,
    },
    {
      id: 2,
      name: 'Java',
      language: 'Java',
      level: 'beginner',
      lessons: 0,
      finished: 0,
      active: false,
    },
  ],
  '/profile/me': PROFILE,
  '/privacy-policy': {
    version: '2026-10-12',
    sections: [{title: 'Quais dados guardamos', text: 'Seu nome e email.'}],
  },
  '/chat/sessions': CONVERSATIONS,
};

const answer = (answers: Answers) => (url: string) => {
  const data = Object.keys(answers).includes(url)
    ? answers[url]
    : answers.lesson;
  if (data === NEVER) {
    return new Promise(() => {});
  }
  if (data === NO_COURSE) {
    return Promise.reject(
      Object.assign(new Error(), {response: {status: 404}}),
    );
  }
  return data === FAILS || data === undefined
    ? Promise.reject(new Error('down'))
    : Promise.resolve({data});
};

/* What is on screen ------------------------------------------------------ */

type Host = renderer.ReactTestRendererJSON;
type Style = Record<string, any>;

interface Drawn {
  node: Host;
  /** From the closest to the root. */
  around: Host[];
}

const styleOf = (node: Host): Style =>
  (StyleSheet.flatten(node.props.style) ?? {}) as Style;

const isHidden = (node: Host) =>
  node.props.importantForAccessibility === 'no-hide-descendants' ||
  node.props.accessibilityElementsHidden === true ||
  node.props['aria-hidden'] === true;

const childrenOf = (node: Host): Host[] =>
  (node.children ?? []).filter(
    (child): child is Host => typeof child !== 'string',
  );

const walk = (node: Host, around: Host[] = []): Drawn[] =>
  styleOf(node).display === 'none'
    ? []
    : [
        {node, around},
        ...childrenOf(node).flatMap(child => walk(child, [node, ...around])),
      ];

const ICON_TYPES = ['Icon', 'FeatherIcon', 'PaperIcon', 'RNSVGSvgView'];

/** The words in a node, as they are drawn. */
const wordsOf = (node: Host): string =>
  (node.children ?? [])
    .map(child =>
      typeof child === 'string' ? child : isHidden(child) ? '' : wordsOf(child),
    )
    .join(node.type === 'Text' ? '' : ' ')
    .trim();

const nameOf = (node: Host): string =>
  (node.props.accessibilityLabel ??
    node.props['aria-label'] ??
    wordsOf(node)) ||
  '';

const roleOf = (node: Host) => node.props.accessibilityRole ?? node.props.role;

/** What a person can press: the backdrop of a dialog is not for them. */
const isPressable = ({node, around}: Drawn) =>
  typeof node.props.onClick === 'function' &&
  node.props.accessible !== false &&
  ![node, ...around].some(isHidden);

const isOff = ({node, around}: Drawn) =>
  [node, ...around].some(
    each =>
      each.props.accessibilityState?.disabled === true ||
      each.props['aria-disabled'] === true,
  );

const where = (drawn: Drawn) =>
  `${drawn.node.props.testID ?? ''} "${nameOf(drawn.node).slice(
    0,
    40,
  )}"`.trim();

const number = (...values: unknown[]) =>
  values.find((value): value is number => typeof value === 'number');

const edges = (
  style: Style,
  kind: 'padding' | 'margin',
  axis: 'Top' | 'Left',
) =>
  axis === 'Top'
    ? (number(style[`${kind}Top`], style[`${kind}Vertical`], style[kind]) ??
        0) +
      (number(style[`${kind}Bottom`], style[`${kind}Vertical`], style[kind]) ??
        0)
    : (number(style[`${kind}Left`], style[`${kind}Horizontal`], style[kind]) ??
        0) +
      (number(style[`${kind}Right`], style[`${kind}Horizontal`], style[kind]) ??
        0);

const borders = (style: Style) =>
  (number(style.borderTopWidth, style.borderWidth) ?? 0) +
  (number(style.borderBottomWidth, style.borderWidth) ?? 0);

/**
 * How tall a node is at least, from its style and what is in it: one line
 * for each text, as if nothing wrapped. Jest has no layout.
 */
const heightOf = (node: Host, fontScale: number): number => {
  const style = styleOf(node);
  const fixed = number(style.height);
  if (fixed !== undefined) {
    return fixed;
  }
  if (ICON_TYPES.includes(node.type)) {
    return number(node.props.size, node.props.height, node.props.bbHeight) ?? 0;
  }
  const inside =
    node.type === 'Text' || node.type === 'TextInput'
      ? (number(style.lineHeight) ?? (number(style.fontSize) ?? 14) * 1.3) *
        fontScale
      : (() => {
          const heights = childrenOf(node)
            .filter(child => styleOf(child).position !== 'absolute')
            .map(
              child =>
                heightOf(child, fontScale) +
                edges(styleOf(child), 'margin', 'Top'),
            );
          const gap = number(style.rowGap, style.gap) ?? 0;
          return style.flexDirection === 'row'
            ? Math.max(0, ...heights)
            : heights.reduce((sum, height) => sum + height, 0) +
                gap * Math.max(0, heights.length - 1);
        })();
  return Math.max(
    number(style.minHeight) ?? 0,
    inside + edges(style, 'padding', 'Top') + borders(style),
  );
};

/* Jest has no layout, so the widths are worked out here ------------------ */

// Of a letter of Nunito, in its font size: a little more in bold.
const LETTER = 0.54;
const MONOSPACE_LETTER = 0.61;

const letterOf = (node: Host, fontScale: number) => {
  const style = styleOf(node);
  return (
    (number(style.fontSize) ?? 14) *
    fontScale *
    (style.fontFamily === 'monospace' ? MONOSPACE_LETTER : LETTER)
  );
};

/** How wide a node is when nothing wraps. */
const naturalWidth = (node: Host, fontScale: number): number => {
  const style = styleOf(node);
  const fixed = number(style.width);
  if (fixed !== undefined) {
    return fixed + edges(style, 'margin', 'Left');
  }
  if (ICON_TYPES.includes(node.type)) {
    return number(node.props.size, node.props.width, node.props.bbWidth) ?? 0;
  }
  const around =
    edges(style, 'padding', 'Left') + edges(style, 'margin', 'Left');
  if (node.type === 'Text') {
    return wordsOf(node).length * letterOf(node, fontScale) + around;
  }
  const widths = childrenOf(node).map(child => naturalWidth(child, fontScale));
  const gap = number(style.columnGap, style.gap) ?? 0;
  return (
    around +
    (style.flexDirection === 'row'
      ? widths.reduce((sum, width) => sum + width, 0) +
        gap * Math.max(0, widths.length - 1)
      : Math.max(0, ...widths))
  );
};

/** The width a text has for its lines: the screen's, less what is around. */
const roomOf = ({node, around}: Drawn, fontScale: number) => {
  // From the root to the text.
  const chain = [node, ...around].reverse();
  return chain.reduce((room, each, at) => {
    const style = styleOf(each);
    const inside =
      Math.min(room, number(style.width) ?? room) -
      edges(style, 'padding', 'Left') -
      edges(style, 'margin', 'Left');
    const next = chain[at + 1];
    if (!next || style.flexDirection !== 'row' || style.flexWrap === 'wrap') {
      return inside;
    }
    const beside = childrenOf(each).filter(child => child !== next);
    const gap = number(style.columnGap, style.gap) ?? 0;
    return beside.reduce(
      (left, child) => left - naturalWidth(child, fontScale) - gap,
      inside,
    );
  }, Dimensions.get('window').width);
};

/** The lines the words need, broken between words as Android does. */
const linesOf = (words: string, letters: number) => {
  let lines = 1;
  let used = 0;
  words.split(/\s+/).forEach(word => {
    if (used && used + 1 + word.length > letters) {
      lines += 1;
      used = 0;
    }
    used += (used ? 1 : 0) + word.length;
    // A word longer than the line goes on in the next ones.
    while (used > letters && letters >= 1) {
      lines += 1;
      used -= Math.floor(letters);
    }
  });
  return lines;
};

const slop = (node: Host, ...sides: string[]) => {
  const hitSlop = node.props.hitSlop;
  return typeof hitSlop === 'number'
    ? hitSlop * sides.length
    : sides.reduce((sum, side) => sum + (hitSlop?.[side] ?? 0), 0);
};

/** The colour under a node: every ground up to the first solid one. */
const groundOf = (around: Host[], own?: string): string => {
  const layers = [
    own,
    ...around.map(node => styleOf(node).backgroundColor),
  ].filter((colour): colour is string => typeof colour === 'string');
  return onTop(layers);
};

/* The rules -------------------------------------------------------------- */

const ROLES = ['button', 'link', 'radio', 'checkbox', 'switch', 'tab', 'alert'];
const NEEDS_CHECKED = ['radio', 'checkbox', 'switch'];

// Text that is cut on purpose, with where the rest of it is.
const MAY_BE_CUT = [
  // A preview of the code; "Abrir" shows all of it.
  'codigo-longo',
  // The student's own question in the list; the conversation has it whole.
  'O que é um laço de repetição?',
];

const SCROLLS = 'RCTScrollView';
const PARAGRAPH = 40;
// Smaller than this, what stays over a list leaves it room enough.
const VERY_LARGE = 1.5;
// Short notices over a list or a button, which take room from them.
const DOES_NOT_SCROLL = [
  // The header, which grows.
  `${ptBR.chat.subject.recursion_dp.label} · ${ptBR.chat.scenario.concept.label}`,
  ptBR.chat.offline,
  ptBR.path.refreshFailed,
  ptBR.courses.changeFailedBody,
  ptBR.result.saved,
];

type Rule = (drawn: Drawn, fontScale: number) => string | false;

const RULES: Record<string, Rule> = {
  'a pressable has a name': drawn =>
    isPressable(drawn) && !nameOf(drawn.node) && 'has no name',

  'a pressable has a role': drawn =>
    isPressable(drawn) &&
    !ROLES.includes(roleOf(drawn.node)) &&
    `has the role ${roleOf(drawn.node)}`,

  'a choice says whether it is chosen': drawn =>
    isPressable(drawn) &&
    NEEDS_CHECKED.includes(roleOf(drawn.node)) &&
    typeof drawn.node.props.accessibilityState?.checked !== 'boolean' &&
    'has no checked state',

  'a target is 48 dp': (drawn, fontScale) => {
    const {node} = drawn;
    if (!isPressable(drawn) && node.type !== 'TextInput') {
      return false;
    }
    const style = styleOf(node);
    // Android gives a text field no hitSlop.
    const around = node.type === 'TextInput' ? 0 : slop(node, 'top', 'bottom');
    const height = heightOf(node, fontScale) + around;
    // Without a width of its own it is as wide as its row or its words.
    const own = number(style.width);
    const width =
      own === undefined ? undefined : own + slop(node, 'left', 'right');
    return (
      (height < MIN_TARGET || (width !== undefined && width < MIN_TARGET)) &&
      `is ${width ?? '?'} x ${Math.round(height)} dp`
    );
  },

  // Farther out it takes taps meant for what is beside it.
  'a target ends near what is drawn': ({node}) => {
    const far = ['top', 'bottom', 'left', 'right'].filter(
      side => slop(node, side) > MAX_SLOP,
    );
    return far.length > 0 && `reaches too far: ${far.join(', ')}`;
  },

  'a field has a name': ({node}) =>
    node.type === 'TextInput' &&
    !node.props.accessibilityLabel &&
    'has no name',

  'an image is named or hidden': ({node, around}) =>
    ICON_TYPES.includes(node.type) &&
    node.props.accessible === true &&
    !isHidden(node) &&
    !around.some(isHidden) &&
    !node.props.accessibilityLabel &&
    'can be reached and has no name',

  // React Native gives a group with a role the words of its children as
  // its name, so TalkBack stops at the group and then at each of them.
  'a group does not repeat what is in it': ({node}) =>
    !node.props.accessible &&
    typeof node.props.onClick !== 'function' &&
    node.type === 'View' &&
    !!roleOf(node) &&
    !node.props.accessibilityLabel &&
    childrenOf(node).some(child => child.type === 'Text') &&
    `reads "${wordsOf(node).slice(0, 40)}" twice`,

  'text grows with the font': ({node}) =>
    node.type === 'Text' &&
    !!wordsOf(node) &&
    (node.props.allowFontScaling === false ||
      (typeof node.props.maxFontSizeMultiplier === 'number' &&
        node.props.maxFontSizeMultiplier > 0 &&
        node.props.maxFontSizeMultiplier < 2)) &&
    'stops growing before 200 %',

  'text is not cut with a large font': (drawn, fontScale) => {
    const {node, around} = drawn;
    if (fontScale === 1 || node.type !== 'Text' || !wordsOf(node)) {
      return false;
    }
    const allowed = number(node.props.numberOfLines) ?? 0;
    if (allowed > 0 && !MAY_BE_CUT.includes(wordsOf(node))) {
      const letters = roomOf(drawn, fontScale) / letterOf(node, fontScale);
      const needed = linesOf(wordsOf(node), letters);
      if (needed > allowed) {
        return `needs ${needed} lines and has ${allowed}`;
      }
    }
    const line = heightOf(node, fontScale);
    const box = around.find(each => number(styleOf(each).height) !== undefined);
    // Drawn letters, such as the initial in its circle, are not read.
    return (
      !!box &&
      !around.some(isHidden) &&
      styleOf(box).height < line &&
      `needs ${Math.round(line)} dp in a box of ${styleOf(box).height} dp`
    );
  },

  // Jest has no layout, so the test can't see what falls off the screen.
  // What it can see is whether a longer text is in something that scrolls.
  'a paragraph can be scrolled to with a large font': (drawn, fontScale) =>
    fontScale >= VERY_LARGE &&
    drawn.node.type === 'Text' &&
    wordsOf(drawn.node).length > PARAGRAPH &&
    !drawn.around.some(({type}) => type === 'Text' || type === SCROLLS) &&
    !DOES_NOT_SCROLL.includes(wordsOf(drawn.node)) &&
    `"${wordsOf(drawn.node).slice(0, 40)}" is not in anything that scrolls`,

  'text is 4.5:1 on its ground': drawn => {
    const {node, around} = drawn;
    // Words of its own: a text inside it is checked with its own colour.
    const words = (node.children ?? []).some(
      child => typeof child === 'string' && !!child.trim(),
    );
    if (node.type !== 'Text' || !words || isOff(drawn)) {
      return false;
    }
    const colour = [node, ...around]
      .filter(each => each.type === 'Text')
      .map(each => styleOf(each).color)
      .find(Boolean) as string | undefined;
    if (!colour) {
      return 'has no colour of its own';
    }
    const ground = groundOf(around, styleOf(node).backgroundColor);
    const ratio = contrast(colour, ground);
    return (
      ratio < TEXT_CONTRAST &&
      `is ${ratio.toFixed(2)}:1 (${colour} on ${ground})`
    );
  },

  'an icon is 3:1 on its ground': drawn => {
    const {node, around} = drawn;
    const colour = node.props.color;
    if (
      !['Icon', 'FeatherIcon', 'PaperIcon'].includes(node.type) ||
      !colour ||
      isOff(drawn)
    ) {
      return false;
    }
    const ground = groundOf(around);
    const ratio = contrast(colour, ground);
    return (
      ratio < DRAWING_CONTRAST &&
      `is ${ratio.toFixed(2)}:1 (${colour} on ${ground})`
    );
  },
};

/* The screens ------------------------------------------------------------ */

const Stack = createNativeStackNavigator();

const screen = (component: React.ComponentType<any>, params?: object) => (
  <NavigationContainer>
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen
        name="Screen"
        component={component}
        initialParams={params as never}
      />
    </Stack.Navigator>
  </NavigationContainer>
);

const lessonScreen = (
  component: React.ComponentType<any>,
  type: ActivityType,
) => (
  <HomeProvider>
    {screen(component, {activity: {...ACTIVITIES[1], type}})}
  </HomeProvider>
);

const LoginWithErrors = () => {
  const {control} = useForm();
  mockAuth = {
    ...mockAuth,
    control,
    errors: {email: {message: 'Email inválido.'}},
  };
  return <Login />;
};
const PlainLogin = () => {
  const {control} = useForm();
  mockAuth = {...mockAuth, control, errors: {}};
  return <Login />;
};

const message = (id: string, author: string, text: string, extra = {}) => ({
  id,
  text,
  type: MessageType.Text,
  author: {id: author},
  ...extra,
});
const nothing = () => {};
const CHAT = {
  topic: '',
  scenario: '',
  subject: '',
  suggestedSubject: '',
  canPickSubject: false,
  canPickScenario: false,
  messages: [message('m1', 'tutor', 'Olá! Escreva a sua dúvida.')],
  quickReplies: [],
  currentMessage: '',
  online: true,
  loadingResponse: false,
  waitingForTutor: false,
  setCurrentMessage: nothing,
  sendMessage: nothing,
  resendMessage: nothing,
  reportAnswer: nothing,
  pickScenario: nothing,
  pickSubject: nothing,
  openSuggestedSubject: nothing,
  startNewConversation: nothing,
  openConversation: nothing,
};
const chat = (state: object) => (
  <ChatContext.Provider value={{...CHAT, ...state} as never}>
    {screen(Chat)}
  </ChatContext.Provider>
);

type Tree = renderer.ReactTestRenderer;
const press = async (tree: Tree, matches: (props: any) => boolean) => {
  const [node] = tree.root.findAll(
    each => typeof each.props.onPress === 'function' && matches(each.props),
  );
  if (!node) {
    throw new Error('Nothing to press');
  }
  await act(async () => node.props.onPress());
};
const pressId = (testID: string) => (tree: Tree) =>
  press(tree, props => props.testID === testID);
const pressTitle = (title: string) => (tree: Tree) =>
  press(
    tree,
    props => props.title === title || props.accessibilityLabel === title,
  );

interface Screen {
  name: string;
  /** Words that are there only when the screen got to this state. */
  shows?: string;
  draw: () => React.ReactElement;
  /** What the API answers here instead of SERVER. */
  api?: Answers;
  /** Takes the screen to the state. */
  then?: (tree: Tree) => Promise<void>;
  /** Not a whole screen: no heading is asked of it. */
  piece?: boolean;
}

const signUpStep = (index: number): Screen => ({
  name: `sign-up, step ${index + 1}`,
  shows: `Passo ${index + 1} de ${STEPS.length}`,
  draw: () => screen(SignUp),
  then: async tree => {
    for (let step = 0; step < index; step++) {
      await fillStep(tree, step);
      await pressTitle('Continuar')(tree);
    }
    // Nothing filled in: the step also shows its errors. The last step
    // asks for nothing.
    if (index < STEPS.length - 1) {
      await pressTitle('Continuar')(tree);
    }
  },
});

const fillStep = async (tree: Tree, step: number) => {
  if (step === 0) {
    const values = ['maria', 'maria@example.com', '', 'segredo1'];
    const fields = tree.root.findAll(
      node => (node.type as unknown) === 'TextInput',
    );
    for (const [index, field] of fields.entries()) {
      await act(async () => field.props.onChangeText?.(values[index]));
    }
    await press(tree, props => props.label === 'Tenho 18 anos ou mais');
    await press(
      tree,
      props => props.label === 'Li e aceito a política de privacidade',
    );
    return;
  }
  await press(tree, props =>
    ['radio', 'checkbox'].includes(props.accessibilityRole),
  );
};

const wrongAnswer = {
  correct: false,
  finished: false,
  wrongAnswers: 3,
  canSeeAnswer: true,
  explanation: '5 seria o resultado de somar 2 e 3.',
};

const RESULT = {
  id: 1,
  activityId: 2,
  correct: true,
  finished: true,
  progress: {...PROFILE.progress, accumulatedDiamonds: 10},
};

// Trocar email: the longest addresses a student is likely to have.
const EMAIL_CHANGE = '/profile/me/email-change';
const LONG_EMAIL = 'maria.eduarda.nascimento.oliveira@estudante.example.com';
const CODE_SENT = {
  email: 'maria.eduarda.oliveira.nova@estudante.example.com',
  sentTo: 'm***@estudante.example.com',
  expiresAt: '2027-01-02T15:15:00.000Z',
};

// "Relatar um problema", opened from a lesson.
const REPORT_IN_LESSON = {
  screen: 'lesson',
  lesson: {
    referenceId: 'ref-2',
    name: 'O que este código mostra na tela?',
    recordId: 'py-V2-1',
    version: 3,
  },
};
const sendReport = (kind: string) => async (tree: Tree) => {
  await pressId(`report-kind-${kind}`)(tree);
  await pressTitle('Enviar relato')(tree);
};

const SCREENS: Screen[] = [
  {
    name: 'report a problem',
    shows: 'O que vai junto com o relato',
    draw: () => screen(ProblemReport, {screen: 'account'}),
  },
  {
    name: 'report a problem, in a lesson',
    shows: 'Lição: py-V2-1, versão 3',
    draw: () => screen(ProblemReport, REPORT_IN_LESSON),
  },
  {
    name: 'report a problem, nothing chosen',
    shows: 'Escolha o que aconteceu.',
    draw: () => screen(ProblemReport, {screen: 'account'}),
    then: pressTitle('Enviar relato'),
  },
  {
    name: 'report a problem, nothing written',
    shows: 'Escreva o que aconteceu.',
    draw: () => screen(ProblemReport, {screen: 'account'}),
    then: sendReport('other'),
  },
  {
    name: 'report a problem, not sent',
    shows: 'O relato não foi enviado',
    draw: () => screen(ProblemReport, REPORT_IN_LESSON),
    then: sendReport('lesson_error'),
  },
  {
    name: 'report a problem, sent',
    shows: 'O número do seu relato é 12.',
    draw: () => screen(ProblemReport, {screen: 'account'}),
    api: {'/problem-reports': {id: 12}},
    then: sendReport('unclear'),
  },
  {
    name: 'welcome',
    shows: 'Olá! Eu sou o Logi.',
    draw: () => screen(Onboarding),
  },
  {
    name: 'sign-in',
    shows: 'Que bom te ver de novo',
    draw: () => screen(PlainLogin),
  },
  {
    name: 'sign-in with an error',
    shows: 'Email inválido.',
    draw: () => screen(LoginWithErrors),
  },
  ...STEPS.map((_, index) => signUpStep(index)),
  {
    name: 'forgot password',
    shows: 'Enviar link',
    draw: () => screen(ForgotPassword),
  },
  {
    name: 'forgot password, sent',
    shows: 'Voltar para o login',
    draw: () => screen(ForgotPassword),
    api: {'/auth/forgot-password': {}},
    then: async tree => {
      const [field] = tree.root.findAll(
        node => (node.type as unknown) === 'TextInput',
      );
      await act(async () => field!.props.onChangeText('maria@example.com'));
      await pressTitle('Enviar link')(tree);
    },
  },
  {
    name: 'new password',
    shows: 'Repita a nova senha',
    draw: () => screen(ResetPassword, {token: 't'}),
  },
  {
    name: 'new password, old link',
    shows: 'Link expirado',
    draw: () => screen(ResetPassword),
  },
  {
    name: 'sign-in with the three providers',
    shows: 'Continuar com o Facebook',
    draw: () => screen(LoginWithErrors),
    api: {'/auth/social': {providers: ['google', 'github', 'facebook']}},
  },
  {
    name: 'sign-up with the three providers',
    shows: 'Ou preencha seus dados',
    draw: () => screen(SignUp),
    api: {'/auth/social': {providers: ['google', 'github', 'facebook']}},
  },
  {
    name: 'sign-up from Google',
    shows: 'Você vai entrar com o Google, sem senha.',
    draw: () =>
      screen(SignUp, {social: {provider: 'google', email: 'ana@example.com'}}),
  },
  {
    name: 'back from a provider, stopped',
    shows: 'Voltar para o login',
    draw: () => screen(SocialLogin, {error: 'cancelled'}),
  },
  {
    name: 'back from a provider, the account exists',
    shows: 'Você já tem uma conta',
    draw: () => screen(SocialLogin, {code: 'c'}),
    api: {
      '/auth/social/finish': {
        status: 'account_exists',
        provider: 'google',
        email: 'ana@example.com',
        entersWith: ['password'],
      },
    },
  },
  {
    name: 'change password, without one',
    shows: 'Sua conta não tem senha. Ela abre com: Google.',
    draw: () => screen(AccountPassword),
    api: {
      '/profile/me': {
        email: 'ana@example.com',
        hasPassword: false,
        socialLogins: ['google'],
      },
    },
  },
  {
    name: 'privacy policy',
    shows: 'Quais dados guardamos',
    draw: () => screen(PrivacyPolicy),
  },
  {
    name: 'privacy policy, loading',
    shows: 'Política de privacidade',
    draw: () => screen(PrivacyPolicy),
    api: {'/privacy-policy': NEVER},
  },
  {
    name: 'privacy policy, failed',
    shows: 'Tentar de novo',
    draw: () => screen(PrivacyPolicy),
    api: {'/privacy-policy': FAILS},
  },

  {
    name: 'tutor, the longest header',
    shows: 'Recursão e programação dinâmica · Entender um conceito',
    draw: () =>
      chat({
        topic: 'Recursão e programação dinâmica',
        subject: 'recursion_dp',
        scenario: 'concept',
      }),
  },
  {
    name: 'tutor, picking an agent',
    shows: 'Com qual agente você quer estudar?',
    draw: () => chat({canPickSubject: true}),
  },
  {
    name: 'tutor, picking what to do',
    shows: 'O que você quer fazer?',
    draw: () => chat({canPickScenario: true, subject: 'algorithms'}),
  },
  {
    name: 'tutor, a conversation',
    shows: 'Não foi enviada',
    draw: () =>
      chat({
        topic: 'Laços de repetição',
        subject: 'fundamentals',
        scenario: 'concept',
        quickReplies: ['Quero um exemplo'],
        suggestedSubject: 'recursion_dp',
        currentMessage: 'E o while?',
        messages: [
          message('m1', 'student', 'O que é um laço?'),
          message(
            'm2',
            'tutor',
            'Um **laço** repete `linhas`:\n\n```python\ncodigo-longo\n```',
            {generated: true},
          ),
          message('m3', 'student', 'E agora?', {status: MessageStatus.Failed}),
          message('m4', 'student', 'E depois?', {
            status: MessageStatus.Waiting,
          }),
        ],
      }),
  },
  {
    name: 'tutor, offline and answering',
    shows: 'O tutor está respondendo…',
    draw: () =>
      chat({
        online: false,
        loadingResponse: true,
        waitingForTutor: true,
        questionsLeft: 0,
      }),
  },
  {
    name: 'conversations',
    shows: 'O que é um laço de repetição?',
    draw: () => chatHistory(),
  },
  {
    name: 'conversations, none',
    shows: 'Você ainda não conversou com o tutor.',
    draw: () => chatHistory(),
    api: {'/chat/sessions': []},
  },
  {
    name: 'conversations, loading',
    shows: 'Carregando conversas…',
    draw: () => chatHistory(),
    api: {'/chat/sessions': NEVER},
  },
  {
    name: 'conversations, failed',
    shows: 'Tentar de novo',
    draw: () => chatHistory(),
    api: {'/chat/sessions': FAILS},
  },

  {name: 'path', shows: 'Começar a lição 2', draw: () => home()},
  {
    name: 'path, loading',
    shows: 'Carregando a trilha…',
    draw: () => home(),
    api: {'/courses/active': NEVER},
  },
  {
    name: 'path, failed',
    shows: 'Tentar de novo',
    draw: () => home(),
    api: {'/courses/active': FAILS},
  },
  {
    name: 'path, no course',
    shows: 'Escolher um curso',
    draw: () => home(),
    api: {'/courses/active': NO_COURSE},
  },
  {
    name: 'path, no lessons',
    shows: 'Conversar com o tutor',
    draw: () => home(),
    api: {'/courses/active': course([])},
  },
  {
    name: 'path, all done',
    shows: 'Você concluiu as lições deste curso.',
    draw: () => home(),
    api: {
      '/courses/active': course(
        ACTIVITIES.map(each => ({...each, finished: true, enabled: true})),
      ),
    },
  },
  {
    name: 'courses',
    shows: 'Usar este curso',
    draw: () => <HomeProvider>{screen(Courses)}</HomeProvider>,
  },
  {
    name: 'courses, change failed',
    shows: 'Não foi possível trocar de curso.',
    draw: () => <HomeProvider>{screen(Courses)}</HomeProvider>,
    then: async tree => {
      await pressId('courses-language-Java')(tree);
      await pressId('courses-use')(tree);
    },
  },

  {
    name: 'multiple choice',
    shows: 'Escolha uma opção.',
    draw: () => lessonScreen(MultipleChoice, ActivityType.multiple_choice),
    api: {lesson: LESSONS.choice},
    then: pressId('lesson-option-a'),
  },
  {
    name: 'multiple choice, wrong three times',
    shows: 'Ver a resposta certa',
    draw: () => lessonScreen(MultipleChoice, ActivityType.multiple_choice),
    api: {lesson: LESSONS.choice, '/user-activities': wrongAnswer},
    then: async tree => {
      await pressId('lesson-option-a')(tree);
      await pressId('lesson-send')(tree);
    },
  },
  {
    name: 'multiple choice, right',
    shows: 'Resposta certa.',
    draw: () => lessonScreen(MultipleChoice, ActivityType.multiple_choice),
    api: {lesson: LESSONS.choice, '/user-activities': RESULT},
    then: async tree => {
      await pressId('lesson-option-a')(tree);
      await pressId('lesson-send')(tree);
    },
  },
  {
    name: 'multiple choice, not sent',
    shows: 'Não foi possível enviar sua resposta.',
    draw: () => lessonScreen(MultipleChoice, ActivityType.multiple_choice),
    api: {lesson: LESSONS.choice},
    then: async tree => {
      await pressId('lesson-option-a')(tree);
      await pressId('lesson-send')(tree);
    },
  },
  {
    name: 'what does this code show',
    shows: 'Escolha a tela certa.',
    draw: () => lessonScreen(MultipleChoice, ActivityType.multiple_choice),
    api: {lesson: LESSONS.screens},
    then: pressId('lesson-option-b'),
  },
  {
    name: 'code completion',
    shows: 'Limpar resposta',
    draw: () =>
      lessonScreen(CodeCompletion, ActivityType.code_completion_exercise),
    api: {lesson: LESSONS.completion},
    then: pressId('lesson-word-0'),
  },
  {
    name: 'code ordering',
    shows: 'Linha movida',
    draw: () => lessonScreen(CodeOrdering, ActivityType.code_organization),
    api: {lesson: LESSONS.ordering},
    then: pressId('lesson-line-1-down'),
  },
  {
    name: 'explanation, first step',
    shows: 'Passo 1 de 2',
    draw: () => lessonScreen(Explanation, ActivityType.explanation),
    api: {lesson: LESSONS.explanation},
  },
  {
    name: 'explanation, last step',
    shows: 'Não foi possível continuar.',
    draw: () => lessonScreen(Explanation, ActivityType.explanation),
    api: {lesson: LESSONS.explanation},
    then: async tree => {
      await pressId('explanation-forward')(tree);
      await pressId('explanation-forward')(tree);
    },
  },
  {
    name: 'lesson, loading',
    shows: 'Carregando a lição…',
    draw: () => lessonScreen(MultipleChoice, ActivityType.multiple_choice),
    api: {lesson: NEVER},
  },
  {
    name: 'lesson, failed',
    shows: 'Tentar de novo',
    draw: () => lessonScreen(MultipleChoice, ActivityType.multiple_choice),
    api: {lesson: FAILS},
  },
  {
    name: 'lesson the app does not know',
    shows: 'Este tipo de lição ainda não está disponível no app.',
    draw: () => lessonScreen(LessonUnavailable, ActivityType.multiple_choice),
  },
  {
    name: 'result',
    shows: 'Você ganhou',
    draw: () => (
      <HomeProvider>{screen(Result, {activity: RESULT})}</HomeProvider>
    ),
  },

  {
    name: 'account',
    shows: 'de estudo no total',
    draw: () => (
      <HomeProvider>
        <AccountProvider>{screen(AccountHomePage)}</AccountProvider>
      </HomeProvider>
    ),
  },
  {
    name: 'account, failed',
    shows: 'Não foi possível carregar o progresso.',
    draw: () => (
      <HomeProvider>
        <AccountProvider>{screen(AccountHomePage)}</AccountProvider>
      </HomeProvider>
    ),
    api: {'/courses/active': FAILS, '/profile/me': FAILS},
  },
  {name: 'settings', shows: 'Resposta tátil', draw: () => screen(AccountForm)},
  {
    name: 'change password',
    shows: 'Senha atual',
    draw: () => screen(AccountPassword),
  },
  {
    name: 'change email',
    shows: 'Passo 1 de 2: novo email',
    draw: () => screen(AccountEmail, {currentEmail: LONG_EMAIL}),
    api: {[EMAIL_CHANGE]: {pending: null}},
  },
  {
    name: 'change email, loading',
    draw: () => screen(AccountEmail, {currentEmail: LONG_EMAIL}),
    api: {[EMAIL_CHANGE]: NEVER},
  },
  {
    name: 'change email, not an email',
    shows: 'Email inválido.',
    draw: () => screen(AccountEmail, {currentEmail: LONG_EMAIL}),
    api: {[EMAIL_CHANGE]: {pending: null}},
    then: async tree => {
      const [field] = tree.root.findAll(
        node => (node.type as unknown) === 'TextInput',
      );
      await act(async () => field!.props.onChangeText('maria'));
      await pressTitle('Enviar código')(tree);
    },
  },
  {
    name: 'change email, the code',
    shows: 'Passo 2 de 2: código',
    draw: () => screen(AccountEmail, {currentEmail: LONG_EMAIL}),
    api: {[EMAIL_CHANGE]: {pending: CODE_SENT}},
  },
  {
    name: 'change email, a code that is too short',
    shows: 'O código tem 6 números.',
    draw: () => screen(AccountEmail, {currentEmail: LONG_EMAIL}),
    api: {[EMAIL_CHANGE]: {pending: CODE_SENT}},
    then: async tree => {
      const [field] = tree.root.findAll(
        node => (node.type as unknown) === 'TextInput',
      );
      await act(async () => field!.props.onChangeText('123'));
      await pressTitle('Trocar email')(tree);
    },
  },

  // Pieces that open over a screen, or that the screens above don't show.
  {
    name: 'a question before an action',
    shows: 'Apagar sua conta?',
    draw: () => (
      <ConfirmDialog
        visible
        destructive
        title="Apagar sua conta?"
        message={ptBR.privacy.deleteMessage}
        confirmText="Apagar conta"
        onConfirm={nothing}
        onCancel={nothing}
      />
    ),
  },
  {
    name: 'reporting an answer',
    shows: 'Errada ou confusa',
    draw: () => (
      <ReportAnswerDialog visible onChoose={nothing} onCancel={nothing} />
    ),
  },
  {
    name: 'code, opened',
    shows: 'Copiar código',
    draw: () => <CodeBlock code="codigo-longo" language="python" />,
    then: pressTitle('Abrir'),
  },
  {
    name: 'the way to the newest message',
    draw: () => <JumpToLatest visible onPress={nothing} />,
    piece: true,
  },
  {
    name: 'an error message',
    shows: 'Sem conexão',
    draw: () => (
      <ToastCard
        type="error"
        title="Sem conexão"
        message="Não deu para salvar."
        onPress={nothing}
      />
    ),
    piece: true,
  },
  {
    name: 'a message that it worked',
    shows: 'Conta salva',
    draw: () => (
      <ToastCard type="success" title="Conta salva" onPress={nothing} />
    ),
    piece: true,
  },
  {
    name: 'a header with everything',
    shows: 'Rascunho',
    draw: () => (
      <AppHeader
        title="Programação dinâmica"
        subtitle="Recursão e programação dinâmica"
        tag="Rascunho"
        onBack={nothing}
        actions={[{icon: () => null, label: 'Nova conversa', onPress: nothing}]}
      />
    ),
  },
];

function chatHistory() {
  return (
    <ChatContext.Provider value={CHAT as never}>
      {screen(ChatHistory)}
    </ChatContext.Provider>
  );
}

function home() {
  return <HomeProvider>{screen(Home)}</HomeProvider>;
}

/* The tests -------------------------------------------------------------- */

const phone = (fontScale: number) =>
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({width: 360, height: 800, scale: 2, fontScale});

const open = async ({draw, api: answers, then}: Screen) => {
  const reply = answer({...SERVER, ...answers}) as never;
  jest.spyOn(api, 'get').mockImplementation(reply);
  // Only what this state lists can be sent.
  jest
    .spyOn(api, 'post')
    .mockImplementation(((url: string) =>
      answers && url in answers
        ? answer(answers)(url)
        : Promise.reject(new Error('down'))) as never);
  jest.spyOn(api, 'put').mockRejectedValue(new Error('down'));
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(
      <SafeAreaInsetsContext.Provider
        value={{top: STATUS_BAR, right: 0, bottom: 0, left: 0}}>
        <PaperProvider>{draw()}</PaperProvider>
      </SafeAreaInsetsContext.Provider>,
    );
  });
  await then?.(tree);
  return tree;
};

const drawnIn = (tree: Tree): Drawn[] =>
  [tree.toJSON()].flat().flatMap(root => (root ? walk(root) : []));

beforeEach(async () => {
  // A phone with a browser, and a sign-in with a provider under way.
  Platform.OS = 'android';
  NativeModules.Browser = {open: nothing};
  await saveTripSecret('s');
  // Each state starts with nothing chosen and nothing written.
  forgetDrafts();
  mockAuth = {
    loading: false,
    loginAsTestUser: nothing,
    onPressLogin: nothing,
    logout: nothing,
    signInWith: nothing,
  };
  // Nothing moves, so every state is drawn as it ends.
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe.each([1, 1.3, 2])('with the font at %f', fontScale => {
  it.each(SCREENS)('$name', async each => {
    phone(fontScale);
    const tree = await open(each);
    const drawn = drawnIn(tree);

    const problems = drawn.flatMap(one =>
      Object.entries(RULES).flatMap(([rule, check]) => {
        const problem = check(one, fontScale);
        return problem ? [`${rule}: ${where(one)} ${problem}`] : [];
      }),
    );
    if (each.shows) {
      expect(drawn.map(({node}) => wordsOf(node))).toContain(each.shows);
    }
    if (!each.piece && !drawn.some(({node}) => roleOf(node) === 'header')) {
      problems.push('a screen has a heading: there is none');
    }
    // The app draws edge to edge: without this the keyboard covers the
    // fields, and without the offset their last lines.
    const keyboard = tree.root.findAllByType(KeyboardAvoidingView);
    if (
      drawn.some(({node}) => node.type === 'TextInput') &&
      !keyboard.some(
        ({props}) =>
          props.behavior === 'padding' &&
          props.keyboardVerticalOffset === STATUS_BAR,
      )
    ) {
      problems.push('a screen with a field makes room for the keyboard');
    }
    act(() => tree.unmount());

    expect(Array.from(new Set(problems))).toEqual([]);
  });
});

const tabs = (): Screen => ({
  name: 'tabs',
  draw: () => (
    <HomeProvider>
      <ChatContext.Provider value={CHAT as never}>
        <NavigationContainer>
          <AppStackRoutes />
        </NavigationContainer>
      </ChatContext.Provider>
    </HomeProvider>
  ),
});

it('draws the colours of the table in tools/colour-pairs.ts, and no other', async () => {
  const seen = {
    text: new Map<string, string>(),
    drawn: new Map<string, string>(),
  };
  const key = (over: string, under: string) =>
    `${onTop([over, under])} on ${onTop([under])}`;

  for (const each of [...SCREENS, tabs()]) {
    phone(1);
    const tree = await open(each);
    drawnIn(tree).forEach(({node, around}) => {
      const style = styleOf(node);
      const place = `${each.name}: "${wordsOf(node).slice(0, 30)}"`;
      const add = (kind: 'text' | 'drawn', over: unknown, ground: string) => {
        if (typeof over === 'string' && over !== 'transparent') {
          seen[kind].set(key(over, ground), place);
        }
      };
      const ground = groundOf(around);
      if (
        node.type === 'Text' &&
        node.children?.some(
          child => typeof child === 'string' && !!child.trim(),
        )
      ) {
        add(
          'text',
          [node, ...around]
            .filter(({type}) => type === 'Text')
            .map(text => styleOf(text).color)
            .find(Boolean),
          groundOf(around, style.backgroundColor),
        );
      }
      if (['Icon', 'FeatherIcon'].includes(node.type)) {
        add('drawn', node.props.color, ground);
      }
      if (node.type === 'RCTSwitch') {
        const {value, onTintColor, tintColor} = node.props;
        add('drawn', value ? onTintColor : tintColor, ground);
      }
      if (
        style.borderWidth ||
        style.borderTopWidth ||
        style.borderBottomWidth
      ) {
        add(
          'drawn',
          style.borderTopColor ?? style.borderBottomColor ?? style.borderColor,
          ground,
        );
      }
      // A shape with nothing in it: a mark, a bar, a line between rows.
      if (node.type === 'View' && !node.children) {
        add('drawn', style.backgroundColor, ground);
      }
    });
    act(() => tree.unmount());
  }

  const inTable = (pairs: Pair[]) =>
    new Map(pairs.map(([what, over, under]) => [key(over, under), what]));
  const compare = (drawn: Map<string, string>, table: Map<string, string>) => ({
    notInTheTable: Array.from(drawn)
      .filter(([pair]) => !table.has(pair))
      .map(([pair, place]) => `${pair} (${place})`),
    notDrawn: Array.from(table)
      .filter(([pair]) => !drawn.has(pair))
      .map(([pair, what]) => `${pair} (${what})`),
  });
  const same = {notInTheTable: [], notDrawn: []};
  expect(compare(seen.text, inTable(TEXT))).toEqual(same);
  expect(compare(seen.drawn, inTable([...DRAWN, ...DECORATION]))).toEqual(same);
});

it('names every tab and says which one is open', async () => {
  phone(1);
  const tree = await open(tabs());
  const selected = ({node}: Drawn) =>
    node.props.accessibilityState?.selected ?? node.props['aria-selected'];
  const found = drawnIn(tree).filter(
    one => isPressable(one) && typeof selected(one) === 'boolean',
  );
  // On iOS, which Jest stands for, the library adds ", tab, 1 of 3".
  const name = ({node}: Drawn) => nameOf(node).split(',')[0];
  expect(found.map(one => [name(one), selected(one)])).toEqual([
    ['Início', true],
    ['Tutor', false],
    ['Conta', false],
  ]);
  act(() => tree.unmount());
});

// What it does with them is in accessibility-spoken.test.tsx.
it.each([
  ['sign-in', AuthRoutes],
  ['path', HomeStackScreen],
  ['tutor', ChatStackScreen],
  ['account', AccountStackScreen],
])(
  'sends the focus to the title of a screen in the %s stack',
  async (_, Routes) => {
    const tree = await open({
      name: 'stack',
      draw: () => (
        <HomeProvider>
          <ChatContext.Provider value={CHAT as never}>
            <NavigationContainer>
              <Routes />
            </NavigationContainer>
          </ChatContext.Provider>
        </HomeProvider>
      ),
    });
    expect(
      tree.root.findAll(node => node.props.screenListeners === readTitleOnOpen)
        .length,
    ).toBeGreaterThan(0);
    act(() => tree.unmount());
  },
);
