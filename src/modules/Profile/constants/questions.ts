export const questions = [
  {
    label: 'Quanto que você conhece sobre essa linguagem de programação ?',
    isMultiple: false,
    responses: [
      {
        label: 'Nunca programei',
        value: 'new_programmer',
      },
      {
        label: 'Domino a lógica',
        value: 'know_logic',
      },
      {
        label: 'Fiz alguns progromas simples',
        value: 'base_codes',
      },
      {
        label: 'Fiz alguns programas complexos',
        value: 'complex_codes',
      },
    ],
  },

  {
    label: 'Qual linguagem de programação você deseja aprender ?',
    isMultiple: true,
    responses: [
      {
        label: 'Java',
        value: 'java',
      },
      {
        label: 'Python',
        value: 'python',
      },
      {
        label: 'Javascript',
        value: 'javascript',
      },
      {
        label: 'C++',
        value: 'c++',
      },
    ],
  },

  {
    label: 'Quais tópicos você se interessa ?',
    isMultiple: true,
    responses: [
      {
        label: 'Algoritmos',
        value: 'Algorithms',
      },
      {
        label: 'Condicionais',
        value: 'conditional',
      },
      {
        label: 'Laços de repetição',
        value: 'loops',
      },
      {
        label: 'Variáveis',
        value: 'variables',
      },
    ],
  },

  {
    label: 'Para quais finalidades você deseja aprender programação ?',
    isMultiple: true,
    responses: [
      {
        label: 'Acadêmicas',
        value: 'Algorithms',
      },
      {
        label: 'Desenvolvimento Web',
        value: 'conditional',
      },
      {
        label: 'Ciência de Dados',
        value: 'loops',
      },
      {
        label: 'Variáveis',
        value: 'variables',
      },
    ],
  },
];
