import {CorrectionGrade} from '../../models/speech-correction';

export const messages = [
  {
    author: {
      id: '4c2307ba-3d40-442f-b1ff-b271f639011ca',
    },
    createdAt: new Date().getTime(),
    id: 'c67ed376-52bf-4d4e-ba2a-7a0f8467b22a',
    text: '👋Hi! Welcome to Octavia',
    type: 'text',
    enableTranslate: false,
  },
  {
    author: {
      id: '4c2307ba-3d40-442f-b1ff-b271f639011ca',
    },
    createdAt: new Date().getTime(),
    id: 'c67ed376-52bf-4d4e-ba2a-7a0f841267b22a',
    text: 'Please select one of these role plays:',
    type: 'text',
    enableTranslate: false,
  },
  // {
  //   author: {
  //     id: '4c2307ba-3d40-442f-b1ff-b271f63904ca',
  //   },
  //   createdAt: new Date().getTime(),
  //   id: 'c67ed376-52bf-4d4e-ba2a-7a0f841267bas22a',
  //   text: 'Please select one of these role plays:',
  //   type: 'transcription',
  //   transcript: 'She *cook* dinner *yesterday* night.',
  //   correction: 'She *cooked* dinner *last* night.',
  //   explanation: 'Explanation example',
  //   grade: CorrectionGrade.A,
  // },
];

export const subjectIcons = ['🎯', '🛍', '💼', '👤', '🎒', '🎉'];
export const subjectBubble = {
  user: {
    interview: {
      customText: 'Interview',
      background: '#D783FF',
      textColor: '#10111E',
    },
    shopping: {
      customText: 'Shopping',
      background: '#C5F365',
      textColor: '#10111E',
    },
    meeting: {
      customText: 'Meeting',
      background: '#B6EEFF',
      textColor: '#10111E',
    },
    custom_scenario: {
      customText: 'My Own scenario',
      background: '#FFE4AF',
      textColor: '#10111E',
    },
    travel: {
      customText: 'Travel',
      background: '#32A9EB',
      textColor: '#10111E',
    },
    surprise: {
      customText: 'Surprise',
      background: '#32A9EB',
      textColor: '#10111E',
    },
  },
  bot: {
    interview: {
      icon: '🎯',
      textColor: '#D783FF',
      customText: 'Interview',
      textStart: 'mode started.',
      textEnd: 'mode endend.',
      backgroundColor: 'rgba(215, 131, 255, 0.15)',
      borderColor: 'rgba(215, 131, 255, 0.40)',
    },
    shopping: {
      icon: '🛍',
      textColor: '#C5F365',
      customText: 'Shopping',
      textStart: 'mode started.',
      textEnd: 'mode endend.',
      backgroundColor: 'rgba(197, 243, 101, 0.15)',
      borderColor: 'rgba(197, 243, 101, 0.40)',
    },
    meeting: {
      icon: '💼',
      textColor: '#B6EEFF',
      customText: 'Meeting',
      backgroundColor: 'rgba(30, 160, 231, 0.15)',
      borderColor: 'rgba(30, 160, 231, 0.40)',
    },
    custom_scenario: {
      icon: '👤',
      customText: 'Own scenario ',
      textColor: '#FFE4AF',
      textStart: 'mode started.',
      textEnd: 'mode endend.',
      backgroundColor: 'rgba(255, 228, 175, 0.15)',
      borderColor: 'rgba(255, 228, 175, 0.40)',
    },
    travel: {
      icon: '🎒',
      customText: 'Travel',
      textColor: '#32A9EB',
      textStart: 'mode started.',
      textEnd: 'mode endend.',
      backgroundColor: 'rgba(30, 160, 231, 0.15)',
      borderColor: 'rgba(30, 160, 231, 0.40)',
    },
    surprise: {
      icon: '🎉',
      customText: 'Surprise',
      textColor: '#32A9EB',
      textStart: 'mode started.',
      textEnd: 'mode endend.',
      backgroundColor: 'rgba(30, 160, 231, 0.15)',
      borderColor: 'rgba(30, 160, 231, 0.40)',
    },
  },
};

export const subjects = [
  {
    title: 'Interview',
    subtitle: 'Job Interview',
    value: 'INTERVIEW',
  },
  {
    title: 'Shopping',
    subtitle: 'Salesperson',
    value: 'SHOPPING',
  },
  {
    title: 'Meeting',
    subtitle: 'Global meeting',
    value: 'MEETING',
  },
  {
    title: 'Your Story',
    subtitle: 'Own Scenario',
    value: 'CUSTOM_SCENARIO',
  },
  {
    title: 'Travel',
    subtitle: 'Your Own Trip',
    value: 'TRAVEL',
  },
  {
    title: 'Surprise',
    subtitle: 'Connect to AI',
    value: 'Surprise',
  },
];

export const hintsColors = ['#C5F365', '#B6EEFF'];

export const subjectColors = [
  '#D06DFF',
  '#C5F365',
  '#B6EEFF',
  '#FFE4AF',
  '#16182A',
  '#16182A',
];

export const asyncStoragePath = '@octavia';

export const textNewlestter = `Nunca conheci quem tivesse levado porrada.
Todos os meus conhecidos têm sido campeões em tudo.E eu, tantas vezes reles, tantas vezes porco, tantas vezes vil,
Eu tantas vezes irrespondivelmente parasita,
Indesculpavelmente sujo,
Eu, que tantas vezes não tenho tido paciência para tomar banho,
Eu, que tantas vezes tenho sido ridículo, absurdo,
Que tenho enrolado os pés publicamente nos tapetes das etiquetas,
Que tenho sido grotesco, mesquinho, submisso e arrogante,
Que tenho sofrido enxovalhos e calado,
Que quando não tenho calado, tenho sido mais ridículo ainda;
Eu, que tenho sido cômico às criadas de hotel,
Eu, que tenho sentido o piscar de olhos dos moços de fretes,
Eu, que tenho feito vergonhas financeiras, pedido emprestado sem pagar,
Eu, que, quando a hora do soco surgiu, me tenho agachado,
Para fora da possibilidade do soco;
Eu, que tenho sofrido a angústia das pequenas coisas ridículas,
Eu verifico que não tenho par nisto tudo neste mundo.Toda a gente que eu conheço e que fala comigo
Nunca teve um ato ridículo, nunca sofreu enxovalho,
Nunca foi senão príncipe — todos eles príncipes — na vida...Quem me dera ouvir de alguém a voz humana
Que confessasse não um pecado, mas uma infâmia;
Que contasse, não uma violência, mas uma cobardia!
Não, são todos o Ideal, se os oiço e me falam.
Quem há neste largo mundo que me confesse que uma vez foi vil?
Ó príncipes, meus irmãos,Arre, estou farto de semideuses!
Onde é que há gente no mundo?Então sou só eu que é vil e errôneo nesta terra?Poderão as mulheres não os terem amado,
Podem ter sido traídos — mas ridículos nunca!
E eu, que tenho sido ridículo sem ter sido traído,
Como posso eu falar com os meus superiores sem titubear?
Eu, que tenho sido vil, literalmente vil,
Vil no sentido mesquinho e infame da vileza.`;
