import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Platform, Text, TextInput} from 'react-native';
import {AxiosError, AxiosHeaders} from 'axios';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
const mockGoBack = jest.fn();
let mockParams: object | undefined = {currentEmail: 'ana@example.com'};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({goBack: mockGoBack}),
  useRoute: () => ({params: mockParams}),
}));

import api from '../src/services/api';
import DefaultButton from '../src/components/DefaultButton';
import DefaultInput from '../src/components/DefaultInput';
import {Pulse} from '../src/components/Pulse';
import {SUPPORT_EMAIL} from '../src/config/support';
import {EmailChangePage} from '../src/modules/Account/pages/EmailChange';
import {onToast, ToastMessage} from '../src/utils/toast';

type Tree = renderer.ReactTestRenderer;

const NEW = 'ana.nova@example.com';
// 15:15 UTC. The tests run with the clock of the machine, like a phone.
const EXPIRES = new Date('2027-01-02T15:15:00.000Z');
const pad = (n: number) => String(n).padStart(2, '0');
const clock = (date: Date) =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;
const sent = (expiresAt = EXPIRES, email = NEW) => ({
  data: {email, sentTo: 'a***@example.com', expiresAt: expiresAt.toISOString()},
});

const refusal = (status: number | undefined, data?: object) => {
  const config = {headers: new AxiosHeaders()};
  return new AxiosError(
    'failed',
    status ? AxiosError.ERR_BAD_REQUEST : AxiosError.ERR_NETWORK,
    config,
    undefined,
    status ? {status, statusText: '', data, headers: {}, config} : undefined,
  );
};
const under = (field: string, message: string) => ({
  fields: [{field, message}],
});

let toasts: ToastMessage[];
let stopToasts: () => void;
let get: jest.SpiedFunction<typeof api.get>;
let post: jest.SpiedFunction<typeof api.post>;

beforeEach(() => {
  toasts = [];
  stopToasts = onToast(toast => toasts.push(toast));
  mockGoBack.mockClear();
  mockParams = {currentEmail: 'ana@example.com'};
  get = jest.spyOn(api, 'get').mockResolvedValue({data: {pending: null}});
  post = jest.spyOn(api, 'post').mockResolvedValue(sent());
});

afterEach(() => {
  stopToasts();
  jest.restoreAllMocks();
});

const open = async () => {
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(<EmailChangePage />);
  });
  return tree;
};
const words = (tree: Tree) =>
  tree.root
    .findAllByType(Text)
    .map(text => text.props.children)
    .filter(children => typeof children === 'string');
const fields = (tree: Tree) => tree.root.findAllByType(DefaultInput);
const field = (tree: Tree, label: string) =>
  fields(tree).find(input => input.props.label === label)!;
const buttons = (tree: Tree) =>
  tree.root.findAllByType(DefaultButton).map(button => button.props.title);
const type = (tree: Tree, label: string, text: string) =>
  act(async () => field(tree, label).props.onChangeText(text));
const press = (tree: Tree, title: string) =>
  act(async () => {
    await tree.root
      .findAllByType(DefaultButton)
      .find(button => button.props.title === title)!
      .props.onPress();
  });
const toCodeStep = async () => {
  const tree = await open();
  await type(tree, 'Novo email', NEW);
  await press(tree, 'Enviar código');
  return tree;
};

describe('Trocar email, step 1', () => {
  it('asks for the new email and says where the code goes and what comes next', async () => {
    const tree = await open();

    expect(words(tree)).toEqual([
      'Trocar email',
      'Passo 1 de 2: novo email',
      'Digite o novo email da sua conta.',
      'Vamos enviar um código para o seu email atual, ana@example.com. Depois, você digita o código aqui.',
      'Novo email',
      'Enviar código',
      `Não consegue mais abrir o email atual? Escreva para ${SUPPORT_EMAIL}.`,
    ]);
    expect(fields(tree).map(input => input.props.label)).toEqual([
      'Novo email',
    ]);
    expect(field(tree, 'Novo email').props.keyboardType).toBe('email-address');
  });

  it('says the same without the address when it does not know it', async () => {
    mockParams = undefined;

    const tree = await open();

    expect(words(tree)).toContain(
      'Vamos enviar um código para o seu email atual. Depois, você digita o código aqui.',
    );
  });

  it('writes the support address in one place', () => {
    expect(SUPPORT_EMAIL).toBe('codextutor.app@gmail.com');
  });

  it('shows that it is loading until it knows which step to open', async () => {
    get.mockReturnValue(new Promise(() => {}));

    const tree = await open();

    expect(tree.root.findAllByType(Pulse)).toHaveLength(1);
    expect(fields(tree)).toHaveLength(0);
    expect(words(tree)).toEqual(['Trocar email']);
  });

  it('opens on step 1 when it can not ask whether a code waits', async () => {
    get.mockRejectedValue(refusal(undefined));

    const tree = await open();

    expect(words(tree)).toContain('Passo 1 de 2: novo email');
    expect(toasts).toEqual([]);
  });

  it('sends nothing for something that is not an email, and says so under the field', async () => {
    const tree = await open();
    await type(tree, 'Novo email', 'sem-arroba');

    await press(tree, 'Enviar código');

    expect(post).not.toHaveBeenCalled();
    expect(field(tree, 'Novo email').props.messageError).toBe(
      'Email inválido.',
    );
    expect(field(tree, 'Novo email').props.value).toBe('sem-arroba');
  });

  it("puts the API's words under the field and keeps what was typed", async () => {
    post.mockRejectedValue(
      refusal(409, under('email', 'Este email já está em uso.')),
    );
    const tree = await open();
    await type(tree, 'Novo email', NEW);

    await press(tree, 'Enviar código');

    expect(words(tree)).toContain('Passo 1 de 2: novo email');
    expect(field(tree, 'Novo email').props.messageError).toBe(
      'Este email já está em uso.',
    );
    expect(field(tree, 'Novo email').props.value).toBe(NEW);
    expect(toasts).toEqual([]);
  });

  it.each([
    [429, 'Você já pediu muitos códigos. Espere uma hora e peça outro código.'],
    [
      503,
      'Não conseguimos enviar o email com o código. Seu email não mudou. Tente de novo mais tarde.',
    ],
  ])(
    "says the API's words for a %i and stays on the step",
    async (status, message) => {
      post.mockRejectedValue(refusal(status, {message}));
      const tree = await open();
      await type(tree, 'Novo email', NEW);

      await press(tree, 'Enviar código');

      // On the screen until the next try, not in a toast that leaves.
      expect(toasts).toEqual([]);
      expect(words(tree)).toContain('O código não foi enviado');
      expect(words(tree)).toContain(message);
      expect(words(tree)).toContain('Passo 1 de 2: novo email');
      expect(field(tree, 'Novo email').props.value).toBe(NEW);
    },
  );

  it('says that there is no connection, as the other screens do', async () => {
    post.mockRejectedValue(refusal(undefined));
    const tree = await open();
    await type(tree, 'Novo email', NEW);

    await press(tree, 'Enviar código');

    expect(words(tree)).toContain('Sem conexão');
    expect(words(tree)).toContain('Erro de conexão com servidor');
    expect(field(tree, 'Novo email').props.value).toBe(NEW);

    // Gone with the next try.
    post.mockResolvedValue(sent(EXPIRES));
    await press(tree, 'Enviar código');
    expect(words(tree)).not.toContain('Sem conexão');
    expect(words(tree)).toContain('Passo 2 de 2: código');
  });
});

describe('Trocar email, step 2', () => {
  it('says where the code went, what it does and until when it works', async () => {
    const tree = await toCodeStep();

    expect(post).toHaveBeenCalledWith('/profile/me/email-change', {email: NEW});
    expect(words(tree)).toEqual([
      'Trocar email',
      'Passo 2 de 2: código',
      'Enviamos um código de 6 números para a***@example.com.',
      `Digite o código aqui para trocar o email da conta para ${NEW}.`,
      `O código vale até ${clock(EXPIRES)}.`,
      'Código',
      'Os 6 números que estão no email.',
      'Trocar email',
      'Enviar outro código',
      'Mudar o novo email',
      `Não consegue mais abrir o email atual? Escreva para ${SUPPORT_EMAIL}.`,
    ]);
  });

  it('has one field for the code, with the numeric keyboard, marked as a one-time code', async () => {
    const tree = await toCodeStep();

    expect(tree.root.findAllByType(TextInput)).toHaveLength(1);
    const code = field(tree, 'Código').props;
    expect(code.keyboardType).toBe('number-pad');
    expect(code.inputMode).toBe('numeric');
    expect(code.textContentType).toBe('oneTimeCode');
    expect(code.autoComplete).toBe(
      Platform.OS === 'android' ? 'sms-otp' : 'one-time-code',
    );
    // Nothing cuts what is typed or pasted.
    expect(code.maxLength).toBeUndefined();
  });

  it('counts nothing down: an hour later the screen says the same', async () => {
    jest.useFakeTimers();
    try {
      const tree = await toCodeStep();
      const before = words(tree);

      await act(async () => {
        jest.advanceTimersByTime(60 * 60_000);
      });

      expect(words(tree)).toEqual(before);
    } finally {
      jest.useRealTimers();
    }
  });

  it('opens here when a code is waiting, as after reading the email in another app', async () => {
    get.mockResolvedValue({data: {pending: sent().data}});

    const tree = await open();

    expect(get).toHaveBeenCalledWith('/profile/me/email-change');
    expect(words(tree)).toContain('Passo 2 de 2: código');
    expect(words(tree)).toContain(
      `Digite o código aqui para trocar o email da conta para ${NEW}.`,
    );
    expect(post).not.toHaveBeenCalled();
    // And the new email is there if the student goes back to change it.
    await press(tree, 'Mudar o novo email');
    expect(field(tree, 'Novo email').props.value).toBe(NEW);
  });

  it('keeps the step and what was typed while the app is behind another', async () => {
    const tree = await toCodeStep();
    await type(tree, 'Código', '4829');

    // Nothing listens to the app going away and coming back.
    await act(async () => {
      tree.update(<EmailChangePage />);
    });

    expect(words(tree)).toContain('Passo 2 de 2: código');
    expect(field(tree, 'Código').props.value).toBe('4829');
    expect(get).toHaveBeenCalledTimes(1);
  });

  it.each(['12345', '1234567', 'abcdef', ''])(
    'sends nothing for %j and says that the code has 6 numbers',
    async typed => {
      const tree = await toCodeStep();
      post.mockClear();
      await type(tree, 'Código', typed);

      await press(tree, 'Trocar email');

      expect(post).not.toHaveBeenCalled();
      expect(field(tree, 'Código').props.messageError).toBe(
        typed ? 'O código tem 6 números.' : 'Esse campo é obrigatório.',
      );
      expect(field(tree, 'Código').props.value).toBe(typed);
    },
  );

  it('changes the email, says what changed and goes back', async () => {
    const tree = await toCodeStep();
    post.mockResolvedValue({data: {email: NEW}});
    await type(tree, 'Código', '482 913');

    await press(tree, 'Trocar email');

    expect(post).toHaveBeenLastCalledWith('/profile/me/email-change/confirm', {
      code: '482913',
    });
    expect(toasts).toEqual([
      {
        type: 'success',
        title: 'Email trocado',
        message: `O email da conta agora é ${NEW}. Use esse email para entrar.`,
      },
    ]);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it("puts the API's words under the code, keeps it and stays", async () => {
    const tree = await toCodeStep();
    const message = 'O código não confere. Você pode tentar mais 4 vezes.';
    post.mockRejectedValue(refusal(400, under('code', message)));
    await type(tree, 'Código', '000000');

    await press(tree, 'Trocar email');

    expect(field(tree, 'Código').props.messageError).toBe(message);
    expect(field(tree, 'Código').props.value).toBe('000000');
    expect(words(tree)).toContain('Passo 2 de 2: código');
    expect(mockGoBack).not.toHaveBeenCalled();
    expect(toasts).toEqual([]);
  });

  it('goes back to the new email, with why, when someone else got it meanwhile', async () => {
    const tree = await toCodeStep();
    post.mockRejectedValue(
      refusal(409, under('email', 'Este email já está em uso.')),
    );
    await type(tree, 'Código', '482913');

    await press(tree, 'Trocar email');

    expect(words(tree)).toContain('Passo 1 de 2: novo email');
    expect(field(tree, 'Novo email').props.value).toBe(NEW);
    expect(field(tree, 'Novo email').props.messageError).toBe(
      'Este email já está em uso.',
    );
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it('says that there is no connection and keeps the code', async () => {
    const tree = await toCodeStep();
    post.mockRejectedValue(refusal(undefined));
    await type(tree, 'Código', '482913');

    await press(tree, 'Trocar email');

    expect(toasts).toEqual([]);
    expect(words(tree)).toContain('Sem conexão');
    expect(words(tree)).toContain('Erro de conexão com servidor');
    expect(field(tree, 'Código').props.value).toBe('482913');
    expect(words(tree)).toContain('Passo 2 de 2: código');
  });

  describe('Enviar outro código', () => {
    it('asks for a code for the same new email and says until when the new one works', async () => {
      const tree = await toCodeStep();
      const later = new Date(EXPIRES.getTime() + 7 * 60_000);
      post.mockClear();
      post.mockResolvedValue(sent(later));
      await type(tree, 'Código', '4829');

      await press(tree, 'Enviar outro código');

      expect(post).toHaveBeenCalledTimes(1);
      expect(post).toHaveBeenCalledWith('/profile/me/email-change', {
        email: NEW,
      });
      expect(toasts).toEqual([
        {
          type: 'success',
          title: 'Enviamos outro código',
          message: `O código anterior não vale mais. O novo código vale até ${clock(
            later,
          )}.`,
        },
      ]);
      expect(words(tree)).toContain(`O código vale até ${clock(later)}.`);
      expect(words(tree)).toContain('Passo 2 de 2: código');
      // What was typed belongs to the code that no longer works.
      expect(field(tree, 'Código').props.value).toBe('');
    });

    it("says the API's words when no other code can be sent, and changes nothing", async () => {
      const tree = await toCodeStep();
      const message =
        'Você já pediu muitos códigos. Espere uma hora e peça outro código.';
      post.mockRejectedValue(refusal(429, {message}));
      await type(tree, 'Código', '4829');

      await press(tree, 'Enviar outro código');

      expect(toasts).toEqual([]);
      expect(words(tree)).toContain('O código não foi enviado');
      expect(words(tree)).toContain(message);
      expect(words(tree)).toContain(`O código vale até ${clock(EXPIRES)}.`);
      // The earlier code still works, and so does what was typed of it.
      expect(field(tree, 'Código').props.value).toBe('4829');
    });
  });

  describe('Mudar o novo email', () => {
    it('goes back to step 1 with the email still there, and a new code starts from empty', async () => {
      const tree = await toCodeStep();
      await type(tree, 'Código', '4829');
      post.mockClear();

      await press(tree, 'Mudar o novo email');

      expect(post).not.toHaveBeenCalled();
      expect(words(tree)).toContain('Passo 1 de 2: novo email');
      expect(field(tree, 'Novo email').props.value).toBe(NEW);

      const other = 'outra@example.com';
      post.mockResolvedValue(sent(EXPIRES, other));
      await type(tree, 'Novo email', other);
      await press(tree, 'Enviar código');

      expect(post).toHaveBeenCalledWith('/profile/me/email-change', {
        email: other,
      });
      expect(words(tree)).toContain(
        `Digite o código aqui para trocar o email da conta para ${other}.`,
      );
      expect(field(tree, 'Código').props.value).toBe('');
    });
  });

  it('lets one thing be sent at a time', async () => {
    const tree = await toCodeStep();
    let answerNow!: (value: unknown) => void;
    post.mockReturnValue(
      new Promise(resolve => {
        answerNow = resolve;
      }) as never,
    );
    await type(tree, 'Código', '482913');

    await act(async () => {
      tree.root
        .findAllByType(DefaultButton)
        .find(button => button.props.title === 'Trocar email')!
        .props.onPress();
    });

    const state = tree.root
      .findAllByType(DefaultButton)
      .map(({props}) => [props.title, !!props.loading, !!props.disabled]);
    expect(state).toEqual([
      ['Trocar email', true, true],
      ['Enviar outro código', false, true],
      ['Mudar o novo email', false, true],
    ]);
    await act(async () => answerNow({data: {email: NEW}}));
    expect(buttons(tree)).toHaveLength(3);
  });
});
