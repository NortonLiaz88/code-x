import unittest
from pathlib import Path

from social_login import TEXT, find, masked, parse, screen_of

ROOT = Path(__file__).resolve().parents[2]


def dump(*nodes):
    return '<?xml version="1.0"?><hierarchy rotation="0">' + ''.join(
        f'<node text="{text}" content-desc="{desc}" resource-id="" '
        f'class="android.view.View" package="com.river.codex" password="false" '
        f'bounds="[0,{i * 100}][100,{i * 100 + 50}]" />'
        for i, (text, desc) in enumerate(nodes)
    ) + '</hierarchy>UI hierchary dumped to: /dev/tty'


class SocialLoginTest(unittest.TestCase):
    def test_texts_are_the_ones_of_the_app(self):
        source = (ROOT / 'src/i18n/pt-BR.ts').read_text()
        for name, text in TEXT.items():
            self.assertIn(f"'{text}'", source, name)

    def test_names_each_screen(self):
        for screen, label in (
            ('login', 'login'), ('stopped', 'stopped'), ('exists', 'exists'),
            ('sign_up', 'sign_up'), ('waiting', 'waiting'),
            ('onboarding', 'have_account'),
        ):
            self.assertEqual(screen_of(parse(dump((TEXT[label], '')))), screen)
        tabs = dump(('', 'Início, 1 de 3'), ('', 'Conta, 3 de 3'))
        self.assertEqual(screen_of(parse(tabs)), 'home')
        self.assertEqual(screen_of(parse(dump(('Outra', '')))), 'unknown')

    def test_taps_the_node_on_top_and_whole_labels_only(self):
        nodes = parse(dump(('Sair da conta', ''), ('Sair', ''), ('Sair', '')))
        self.assertEqual(find(nodes, 'Sair').centre, (50, 225))
        self.assertIsNone(find(nodes, 'Sai'))

    def test_a_dump_that_failed_has_no_nodes(self):
        self.assertEqual(parse('ERROR: could not get idle state.'), [])

    def test_hides_emails(self):
        self.assertEqual(masked('de ana.silva@gmail.com'), 'de a***@gmail.com')


if __name__ == '__main__':
    unittest.main()
