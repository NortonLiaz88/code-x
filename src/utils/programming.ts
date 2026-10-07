// Lista única de conceitos de programação em inglês
export const concepts: string[] = [
  'Variables and Data Types',
  'Control Structures',
  'Functions and Methods',
  'Basic Input/Output',
  'Error Handling',
  'Arrays and Lists',
  'Object-Oriented Programming (OOP)',
  'Recursion',
  'Data Structures',
  'Memory Management',
  'Concurrency and Multithreading',
  'Networking Basics',
  'Design Patterns',
  'Algorithm Complexity and Big O Notation',
  'Advanced Data Structures',
  'Functional Programming',
  'Compiler Theory',
  'Parallel Computing',
];

// Função para traduzir os conceitos do inglês para o português usando chave-valor
export function translateConcepts(item: string): string {
  const mapTranslation: {[key: string]: string} = {
    'Variables and Data Types': 'Variáveis e Tipos de Dados',
    'Control Structures': 'Estruturas de Controle',
    'Functions and Methods': 'Funções e Métodos',
    'Basic Input/Output': 'Entrada/Saída Básica',
    'Error Handling': 'Tratamento de Erros',
    'Arrays and Lists': 'Arrays e Listas',
    'Object-Oriented Programming (OOP)':
      'Programação Orientada a Objetos (POO)',
    Recursion: 'Recursão',
    'Data Structures': 'Estruturas de Dados',
    'Memory Management': 'Gerenciamento de Memória',
    'Concurrency and Multithreading': 'Concorrência e Multithreading',
    'Networking Basics': 'Noções Básicas de Redes',
    'Design Patterns': 'Padrões de Projeto',
    'Algorithm Complexity and Big O Notation':
      'Complexidade de Algoritmos e Notação Big O',
    'Advanced Data Structures': 'Estruturas de Dados Avançadas',
    'Functional Programming': 'Programação Funcional',
    'Compiler Theory': 'Teoria de Compiladores',
    'Parallel Computing': 'Computação Paralela',
  };
  return mapTranslation[item] || item;
}

// // Exemplo de uso da função
// const conceitosEmPortugues = translateConcepts(concepts);
// console.log(conceitosEmPortugues);
