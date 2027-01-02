#!/usr/bin/env python3
"""Try the sign-in with Google and GitHub on a phone connected by USB.

  python3 tools/phone-check/social_login.py            # alone, no account
  python3 tools/phone-check/social_login.py --guided   # with a person

Alone, it checks the buttons, the pages they open, and links that were
cancelled, failed or forged. Nothing is created and nobody signs in.

Guided, it also creates an account, comes back to it, cancels, and links a
provider to an account that has a password. The person does what only they
may do: sign in at the provider, type passwords, accept the policy.

It never asks for a password. While the browser is in front it takes no
screenshot, and reads only the address bar. No dependencies: standard
library and adb. What it prints is in Portuguese, for who runs it.
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

API = 'https://api-codex.coffelabs.com.br'
NAMES = {'google': 'Google', 'github': 'GitHub', 'facebook': 'Facebook'}
HOSTS = {'google': 'accounts.google.com', 'github': 'github.com'}
CASES = ('buttons', 'forged', 'broken', 'cancelled', 'failed', 'opens')
# As long as a real one, so the API looks it up instead of refusing its shape.
FORGED = 'forged-by-the-phone-check-'.ljust(43, 'x')
GUIDED = ('cancel', 'create', 'again', 'link')

# The app's own texts (src/i18n/pt-BR.ts); test_social_login.py compares them.
TEXT = {
    'have_account': 'Já tenho uma conta',
    'login': 'Que bom te ver de novo',
    'waiting': 'Entrando…',
    'stopped': 'Você não entrou',
    'cancelled': 'A entrada foi cancelada. Nada mudou na sua conta.',
    'failed': 'Não deu para entrar. Tente de novo ou use seu email e sua senha.',
    'expired': 'O tempo para entrar acabou. Comece de novo.',
    'back_to_login': 'Voltar para o login',
    'exists': 'Você já tem uma conta',
    'wrong_password': 'A senha não confere.',
    'sign_up': 'Falta pouco. Confira seus dados.',
    'enter': 'Entrar',
    'next': 'Continuar',
    'create': 'Criar conta',
    'level': 'Nunca programei',
    'interest': 'Variáveis',
    'tab_home': 'Início',
    'tab_account': 'Conta',
    'sign_out': 'Sair da conta',
    'sign_out_title': 'Sair da conta?',
    'sign_out_confirm': 'Sair',
}


NEW_BROWSER = ('o navegador deste celular nunca foi aberto: abra o Chrome uma '
               'vez, passe pela tela de boas-vindas e rode de novo')


class Failed(Exception):
    """A check that didn't hold."""


class Skipped(Exception):
    """A case that can't run with this account."""


@dataclass
class Node:
    text: str
    desc: str
    id: str
    package: str
    bounds: tuple
    editable: bool
    password: bool

    @property
    def centre(self):
        left, top, right, bottom = self.bounds
        return (left + right) // 2, (top + bottom) // 2


def parse(xml):
    """The nodes of a uiautomator dump."""
    end = xml.rfind('</hierarchy>')
    if end < 0:
        return []
    nodes = []
    for item in ET.fromstring(xml[xml.index('<'):end + 12]).iter('node'):
        box = [int(n) for n in re.findall(r'-?\d+', item.get('bounds', ''))]
        if len(box) == 4 and box[2] > box[0] and box[3] > box[1]:
            nodes.append(Node(
                item.get('text', ''), item.get('content-desc', ''),
                item.get('resource-id', '').split('/')[-1],
                item.get('package', ''), tuple(box),
                item.get('class', '').endswith('EditText'),
                item.get('password') == 'true'))
    return nodes


def find(nodes, label):
    """The node with this text; the last one is the one on top."""
    found = [n for n in nodes if label in (n.text, n.desc)]
    # A tab is read as "Conta, 3 de 3" on some versions of Android.
    found = found or [n for n in nodes if n.desc.startswith(label + ',')]
    return found[-1] if found else None


def screen_of(nodes):
    """Which screen of the app this is."""
    for name, label in (
        ('waiting', 'waiting'), ('stopped', 'stopped'), ('exists', 'exists'),
        ('sign_up', 'sign_up'), ('login', 'login'),
        ('onboarding', 'have_account'),
    ):
        if find(nodes, TEXT[label]):
            return name
    if find(nodes, TEXT['tab_home']) and find(nodes, TEXT['tab_account']):
        return 'home'
    return 'unknown'


def masked(text):
    """Without the emails: what is printed may be pasted somewhere."""
    return re.sub(r'([\w.+-])[\w.+-]*@([\w-]+(?:\.[\w-]+)+)', r'\1***@\2', text)


class Phone:
    def __init__(self, serial, package):
        adb = shutil.which('adb') or next(
            (path for root in (os.environ.get('ANDROID_HOME'),
                               Path.home() / 'Android/Sdk') if root
             for path in [str(Path(root) / 'platform-tools/adb')]
             if Path(path).exists()), None)
        if not adb:
            sys.exit('Não achei o adb. Instale o Android SDK Platform-Tools.')
        self.package = package
        self.adb = [adb]
        if not serial:
            listed = self.run('devices').splitlines()[1:]
            ready = [l.split()[0] for l in listed if l.endswith('\tdevice')]
            if len(ready) != 1:
                sys.exit(f'Preciso de um celular conectado e autorizado; achei '
                         f'{len(ready)}. Com mais de um, use --serial.')
            serial = ready[0]
        self.adb = [adb, '-s', serial]

    def run(self, *args, binary=False):
        out = subprocess.run([*self.adb, *args], capture_output=True, timeout=60)
        return out.stdout if binary else out.stdout.decode('utf8', 'replace')

    def shell(self, command):
        return self.run('shell', command)

    def front(self):
        """The package in front, or '' while a window changes."""
        line = re.search(r'mCurrentFocus=.*', self.shell('dumpsys window'))
        found = re.search(r' ([\w.]+)/', line.group()) if line else None
        return found.group(1) if found else ''

    def browser_is_new(self):
        """Chrome's welcome, which comes before any page the first time."""
        return 'firstrun' in self.shell('dumpsys window | grep mCurrentFocus')

    def nodes(self):
        # A screen that moves has no dump: uiautomator waits for it to stop.
        for _ in range(4):
            found = parse(self.run('exec-out', 'uiautomator', 'dump', '/dev/tty'))
            if found:
                return found
            time.sleep(0.5)
        return []

    def app_nodes(self):
        """Nothing when the browser, or anything else, is in front."""
        if self.front() != self.package:
            return []
        return [n for n in self.nodes() if n.package == self.package]

    def tap(self, node):
        self.shell('input tap %d %d' % node.centre)

    def wait(self, label, seconds=20):
        end = time.time() + seconds
        while time.time() < end:
            node = find(self.app_nodes(), label)
            if node:
                return node
            time.sleep(0.5)
        raise Failed(f'não apareceu "{label}" em {seconds} s')

    def press(self, label, seconds=20):
        # A dump waits for the screen to stop, so its places are final.
        self.tap(self.wait(label, seconds))

    def scroll_to(self, label, swipes=10):
        for _ in range(swipes):
            nodes = self.app_nodes()
            node = find(nodes, label)
            bar = find(nodes, TEXT['tab_home'])
            # Under the tab bar, a tap would land on a tab.
            if node and (not bar or node.centre[1] < bar.bounds[1] - 40):
                return node
            width, height = self.size()
            self.shell(f'input swipe {width // 2} {height * 7 // 10} '
                       f'{width // 2} {height * 4 // 10} 400')
            time.sleep(0.8)
        raise Failed(f'não achei "{label}" ao rolar a tela')

    def size(self):
        found = re.findall(r'(\d+)x(\d+)', self.shell('wm size'))[-1]
        return int(found[0]), int(found[1])

    def link(self, query):
        self.shell(f"am start -W -a android.intent.action.VIEW "
                   f"-d 'codex://social-login?{query}' {self.package}")

    def open(self, fresh=False):
        if fresh:
            self.shell(f'am force-stop {self.package}')
        self.shell(f'monkey -p {self.package} '
                   '-c android.intent.category.LAUNCHER 1')

    def browser_host(self, seconds=20):
        """The address bar's host. Nothing else of the page is kept."""
        end = time.time() + seconds
        while time.time() < end:
            if self.browser_is_new():
                raise Skipped(NEW_BROWSER)
            if self.front() not in ('', self.package):
                for node in self.nodes():
                    if node.id in ('url_bar', 'title_url', 'origin'):
                        host = re.sub(r'^https?://', '', node.text).split('/')[0]
                        if '.' in host:
                            return host
            time.sleep(1)
        return ''


class Check:
    def __init__(self, phone, folder, providers):
        self.phone = phone
        self.folder = folder
        self.providers = providers
        self.results = []

    # Getting around

    def settled(self, seconds=40):
        """The screen the app stops at, with its nodes."""
        end = time.time() + seconds
        last, since = None, 0.0
        while time.time() < end:
            nodes = self.phone.app_nodes()
            screen = screen_of(nodes) if nodes else 'unknown'
            if screen != last:
                last, since = screen, time.time()
            # The login shows for a moment before the link's answer.
            stay = 5 if screen == 'login' else 0
            if screen not in ('waiting', 'unknown') and \
                    time.time() - since >= stay:
                return screen, nodes
            time.sleep(0.5)
        raise Failed(f'o app não chegou a uma tela conhecida em {seconds} s')

    def to_login(self):
        if screen_of(self.phone.app_nodes()) == 'login':
            return
        self.phone.open(fresh=True)
        screen, _ = self.settled()
        if screen == 'home':
            self.sign_out()
            screen, _ = self.settled()
        if screen == 'onboarding':
            self.phone.press(TEXT['have_account'])
        self.phone.wait(TEXT['login'])

    def sign_out(self):
        self.phone.press(TEXT['tab_account'])
        self.phone.tap(self.phone.scroll_to(TEXT['sign_out']))
        self.phone.wait(TEXT['sign_out_title'])
        self.phone.press(TEXT['sign_out_confirm'])

    def button(self, provider):
        for _ in range(10):
            for node in self.phone.app_nodes():
                if node.id == f'social-{provider}':
                    return node
            time.sleep(0.5)
        return None

    def press_provider(self, provider):
        node = self.button(provider)
        if not node:
            raise Failed(f'não há botão do {NAMES[provider]}')
        self.phone.tap(node)

    def expect_stopped(self, *messages):
        screen, nodes = self.settled()
        if screen != 'stopped':
            raise Failed(f'esperava "{TEXT["stopped"]}"; a tela é "{screen}"')
        if not any(find(nodes, message) for message in messages):
            raise Failed('a tela não explica o motivo esperado')
        self.phone.press(TEXT['back_to_login'])
        self.phone.wait(TEXT['login'])

    # Alone

    def buttons(self, _):
        self.to_login()
        self.button(self.providers[0])
        shown = [p for p in NAMES if find(
            self.phone.app_nodes(), f'Continuar com o {NAMES[p]}')]
        if shown != self.providers:
            raise Failed(f'a API tem {self.providers} e o app mostra {shown}')
        return 'botões: ' + ', '.join(NAMES[p] for p in shown)

    def forged(self, _):
        self.to_login()
        self.phone.link(f'code={FORGED}')
        self.expect_stopped(TEXT['expired'], TEXT['failed'])
        return 'um link com código inventado não entra'

    def broken(self, _):
        self.to_login()
        # Without a sign-in under way the app answers by itself: start one,
        # so the API is asked, and leave the browser.
        self.press_provider(self.providers[0])
        self.leave_app()
        self.phone.link('code=cut')
        self.expect_stopped(TEXT['expired'], TEXT['failed'])
        return 'um link cortado é explicado em português'

    def leave_app(self):
        for _ in range(30):
            if self.phone.front() not in ('', self.phone.package):
                return
            time.sleep(0.5)
        raise Failed('o navegador não abriu')

    def cancelled(self, _):
        self.to_login()
        self.phone.link('error=cancelled')
        self.expect_stopped(TEXT['cancelled'])
        return 'explica e volta para o login'

    def failed(self, _):
        self.to_login()
        self.phone.link('error=failed')
        self.expect_stopped(TEXT['failed'])
        return 'explica e volta para o login'

    def opens(self, provider):
        self.to_login()
        self.press_provider(provider)
        host = self.phone.browser_host()
        if host != HOSTS[provider]:
            raise Failed(f'abriu "{host or "nada"}", não {HOSTS[provider]}')
        # A sign-in is under way now, so the API is who refuses this one.
        self.phone.link(f'code={FORGED}')
        self.expect_stopped(TEXT['expired'], TEXT['failed'])
        return f'abre {host}; código inventado no meio não entra'

    # Guided

    def at_provider(self, provider, instruction, minutes=5):
        """The person's turn in the browser. Waits for the app to be back."""
        self.to_login()
        say(instruction)
        self.press_provider(provider)
        self.leave_app()
        if self.phone.browser_is_new():
            raise Skipped(NEW_BROWSER)
        end = time.time() + minutes * 60
        while self.phone.front() != self.phone.package:
            if time.time() > end:
                raise Failed(f'o app não voltou em {minutes} minutos')
            time.sleep(1)
        return self.settled()

    def cancel(self, provider):
        how = ('toque em Cancel (Cancelar)' if provider == 'github' else
               'feche a página no X ou no botão de voltar')
        screen, nodes = self.at_provider(
            provider, f'No {NAMES[provider]}, NÃO entre: {how}.')
        if screen == 'stopped' and find(nodes, TEXT['cancelled']):
            return 'o app voltou e explicou'
        if screen == 'login':
            return 'a página foi fechada e o login continua pronto'
        raise Failed(f'depois de cancelar, a tela é "{screen}"')

    def create(self, provider):
        screen, nodes = self.at_provider(
            provider, f'Entre com uma conta do {NAMES[provider]} que ainda '
            'NÃO tem conta no CodeXLogi.')
        if screen == 'home':
            raise Skipped('essa conta já entrava no CodeXLogi; use outra')
        if screen == 'exists':
            raise Skipped('o email já tem conta; o caso "link" testa isso')
        if screen != 'sign_up':
            raise Failed(f'esperava o cadastro; a tela é "{screen}"')
        fields = [n for n in nodes if n.editable]
        if any(n.password for n in fields):
            raise Failed('o cadastro pede senha, e não devia')
        email = any('@' in n.text for n in fields)
        if fields:
            self.phone.tap(fields[0])
            time.sleep(0.5)
            self.phone.shell(f'input text teste_{provider}_{int(time.time()) % 10**6}')
            self.phone.shell('input keyevent 111')  # Closes the keyboard.
        say('No celular: confira os dados, marque as duas opções se concordar '
            'e toque em Continuar. O resto eu preencho.')
        self.phone.wait('Python', 300)
        for choice in ('Python', TEXT['level'], TEXT['interest']):
            self.phone.press(choice)
            self.phone.press(TEXT['next'])
        self.phone.press(TEXT['create'])
        screen, _ = self.settled(60)
        if screen != 'home':
            raise Failed(f'a conta não abriu a trilha; a tela é "{screen}"')
        return 'conta criada, sem senha' + (
            ', com o email do provedor' if email else '; o provedor não deu email')

    def again(self, provider):
        screen, _ = self.at_provider(
            provider, f'Entre com a MESMA conta do {NAMES[provider]}.')
        if screen != 'home':
            raise Failed(f'não entrou direto; a tela é "{screen}"')
        return 'entrou direto, sem novo cadastro'

    def link(self, provider):
        screen, nodes = self.at_provider(
            provider, f'Entre com uma conta do {NAMES[provider]} cujo email já '
            'tem conta COM SENHA no CodeXLogi, ainda não ligada.')
        field = next((n for n in nodes if n.editable and n.password), None)
        if screen != 'exists' or not field:
            raise Skipped(f'essa conta não serve para o caso (tela "{screen}")')
        self.phone.tap(field)
        time.sleep(0.5)
        self.phone.shell('input text senha-errada-0')
        self.phone.shell('input keyevent 111')
        self.phone.press(TEXT['enter'])
        self.phone.wait(TEXT['wrong_password'])
        say('A senha errada foi recusada, como devia. Apague o campo, digite a '
            'senha certa no celular e toque em Entrar. Eu não leio o campo.')
        end = time.time() + 300
        while time.time() < end:
            if screen_of(self.phone.app_nodes()) == 'home':
                return 'recusou a senha errada e ligou com a certa'
            time.sleep(1)
        raise Failed('não entrou em 5 minutos')

    # Running

    def case(self, name, provider=None):
        label = name + (f' ({NAMES[provider]})' if provider else '')
        print(f'\n▶ {label}')
        try:
            result, detail = 'OK', getattr(self, name)(provider)
        except Skipped as why:
            result, detail = 'PULADO', str(why)
        except Failed as why:
            result, detail = 'FALHOU', str(why) + self.picture(label)
        except subprocess.TimeoutExpired:
            result, detail = 'FALHOU', 'o celular parou de responder ao adb'
        print(f'  {result}: {masked(detail)}')
        self.results.append((label, result, masked(detail)))
        return result == 'OK'

    def picture(self, label):
        """Only of the app, never of the browser."""
        if self.phone.front() != self.phone.package:
            return ''
        file = self.folder / (re.sub(r'\W+', '-', label).strip('-') + '.png')
        file.write_bytes(self.phone.run('exec-out', 'screencap', '-p', binary=True))
        return f' (tela em {file})'


def say(text):
    print(f'\n  👉 {text}', flush=True)


def providers_of(api):
    request = urllib.request.Request(
        f'{api}/auth/social', headers={'User-Agent': 'codex-phone-check'})
    with urllib.request.urlopen(request, timeout=15) as answer:
        on = json.load(answer)['providers']
    return [name for name in NAMES if name in on]


def main():
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--guided', action='store_true',
                        help='also the cases that need a person and an account')
    parser.add_argument('--only', help='cases, with commas: '
                        + ', '.join(CASES + GUIDED))
    parser.add_argument('--provider', choices=list(HOSTS))
    parser.add_argument('--package', default='com.river.codex')
    parser.add_argument('--api', default=API)
    parser.add_argument('--serial', help='which phone, when there are two')
    parser.add_argument('--out', default=str(Path.home() / 'codex-phone-check'))
    args = parser.parse_args()

    wanted = args.only.split(',') if args.only else \
        list(CASES + (GUIDED if args.guided else ()))
    unknown = set(wanted) - set(CASES + GUIDED)
    if unknown:
        parser.error('no such case: ' + ', '.join(sorted(unknown)))

    phone = Phone(args.serial, args.package)
    if not phone.shell(f'pm path {args.package}').strip():
        sys.exit(f'{args.package} não está instalado neste celular.')
    if 'isKeyguardShowing=true' in phone.shell('dumpsys window'):
        sys.exit('Desbloqueie o celular e rode de novo.')
    others = phone.shell('cmd package query-activities --brief -a '
                         "android.intent.action.VIEW -d 'codex://social-login'")
    if len(set(re.findall(r'(\S+)/\S+', others))) > 1:
        print('Atenção: há mais de um CodeXLogi no celular. Na volta do '
              'provedor, o Android pode perguntar qual abrir.')

    try:
        on = providers_of(args.api)
    except (OSError, ValueError, KeyError) as why:
        sys.exit(f'A API não respondeu em {args.api}: {why}')
    if not on:
        sys.exit('A API não tem nenhum provedor ligado.')
    chosen = [p for p in on if p in HOSTS and args.provider in (None, p)]

    folder = Path(args.out) / datetime.now().strftime('%Y-%m-%d-%H%M%S')
    folder.mkdir(parents=True, mode=0o700)
    check = Check(phone, folder, on)

    # Every case starts signed out.
    phone.open(fresh=True)
    try:
        screen, _ = check.settled()
    except Failed as why:
        sys.exit(f'O app não abriu: {why}')
    if screen == 'home' and input(
            'Há uma conta aberta no app. Posso sair dela? [s/N] ').lower() != 's':
        sys.exit('Nada foi feito.')
    if set(wanted) & set(GUIDED) and input(
            f'A parte guiada cria contas reais em {args.api}. '
            'Continuar? [s/N] ').lower() != 's':
        sys.exit('Nada foi feito.')

    started = phone.shell("date '+%m-%d %H:%M:%S.000'").strip()
    try:
        for name in CASES[:-1]:
            if name in wanted:
                check.case(name)
        for provider in chosen:
            if 'opens' in wanted:
                check.case('opens', provider)
        for provider in chosen:
            for name in ('cancel', 'create', 'again'):
                if name in wanted:
                    check.case(name, provider)
        if 'link' in wanted and chosen:
            check.case('link', chosen[0])
    except KeyboardInterrupt:
        print('\nInterrompido.')

    crashes = phone.shell(f"logcat -b crash -d -T '{started}'")
    crashed = args.package in crashes
    check.results.append(('sem travar', 'FALHOU' if crashed else 'OK',
                          'o app fechou sozinho; veja crash.txt' if crashed
                          else 'nenhuma falha no registro do Android'))
    if crashed:
        (folder / 'crash.txt').write_text(masked(crashes))

    lines = ['| Caso | Resultado | Detalhe |', '| --- | --- | --- |'] + [
        f'| {" | ".join(row)} |' for row in check.results]
    (folder / 'report.md').write_text('\n'.join(lines) + '\n')
    print('\n' + '\n'.join(lines) + f'\n\nRelatório: {folder / "report.md"}')
    sys.exit(any(result == 'FALHOU' for _, result, _ in check.results))


if __name__ == '__main__':
    main()
