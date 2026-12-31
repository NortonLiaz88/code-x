import {describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {
  fetchLesson,
  revealAnswer,
  sendAnswer,
} from '../src/modules/Activity/service/lesson-service';
import {
  buildWordBank,
  joinWords,
  wordsForAnswer,
} from '../src/modules/Activity/utils/word-bank';
import {
  answerAsCode,
  parseLessonCode,
  splitAtGaps,
} from '../src/modules/Activity/utils/lesson-code';
import {
  lessonAgent,
  shownAnswerFeedback,
  wrongAnswerFeedback,
} from '../src/modules/Activity/utils/wrong-answer';
import {choiceOptions} from '../src/modules/Activity/components/ChoiceList';
import {
  spokenOutput,
  spokenWord,
} from '../src/modules/Activity/utils/spoken-code';

// The four code completion lessons of the API today, then longer ones: an
// answer with repeated words, with a line break, and with a space before it.
const completion: {
  id: string;
  code: string;
  answer: string;
  alternatives: Record<string, string>;
}[] = [
  {
    id: 'py-S2-4',
    code: '```python\nprint(____)\n```',
    answer: '"Tchau"',
    alternatives: {a: 'Tchau', b: '"Tchau"', c: '"Tchau', d: '(Tchau)'},
  },
  {
    id: 'py-O2-5',
    code: '```python\nprint(6 ____ 2)\n```',
    answer: '*',
    alternatives: {a: '+', b: '*', c: '/', d: '-'},
  },
  {
    id: 'py-V4-3',
    code: '```python\n____ = 4.5\n```',
    answer: 'valor_total',
    alternatives: {a: 'valor-total', b: 'valor_total', c: '2valor', d: 'class'},
  },
  {
    id: 'py-F1-2',
    code: '```python\nfor i in ____(3):\n    print(i)\n```',
    answer: 'range',
    alternatives: {a: 'list', b: 'range', c: 'loop', d: 'repeat'},
  },
  {
    id: 'repeated-words',
    code: '```\nhora = 10\nif ----:\n  print("Bom dia!")\n```',
    answer: 'hora >= 6 and hora < 12',
    alternatives: {
      a: 'hora > 6 and hora <= 12',
      b: 'hora >= 6 and hora < 12',
      c: 'hora == 6 or hora == 12',
      d: 'hora < 6 or hora > 12',
    },
  },
  {
    id: 'line-break',
    code: '```\ndef soma(a, b):\n  ----\n```\n',
    answer: 'total = a + b\nreturn total',
    alternatives: {
      a: 'total = a + b\nreturn total',
      b: 'total = a - b\nreturn total',
      c: 'return a',
      d: 'print(a + b)',
    },
  },
  {
    id: 'space-before',
    code: '```\nnome = ----\nprint(nome)\n```',
    answer: " input('Seu nome: ')",
    alternatives: {
      a: " print('Seu nome: ')",
      b: " input('Seu nome: ')",
      c: " input('Nome')",
      d: ' nome',
    },
  },
];

const texts = (alternatives: Record<string, string>, seed = 'lesson') =>
  buildWordBank(alternatives, seed).map(word => word.text);
const wordsOf = (snippet: string) => snippet.split(/\s+/).filter(Boolean);
// How the API compares a code completion answer.
const graded = (text: string) => text.replace(/\s+/g, '');

describe('word bank', () => {
  it('keeps a word as many times as one alternative needs it', () => {
    const bank = texts({
      a: 'hora >= 6 and hora < 12',
      b: 'hora > 12',
      c: 'frutas + frutas',
      d: 'hora',
    });
    const count = (word: string) => bank.filter(text => text === word).length;
    expect(count('hora')).toBe(2);
    expect(count('frutas')).toBe(2);
    expect(count('12')).toBe(1);
    expect(bank).toHaveLength(11);
  });

  it('has no empty word when an alternative starts with a space or has line breaks', () => {
    expect(texts({a: ' tokens = []', b: 'x\n  y'}).sort()).toEqual(
      ['=', '[]', 'tokens', 'x', 'y'].sort(),
    );
  });

  it('gives each word its own id, also when two words are equal', () => {
    const bank = buildWordBank({a: 'a + a'}, 'lesson');
    expect(bank.map(word => word.id)).toEqual([0, 1, 2]);
  });

  it('mixes the words the same way every time for the same lesson', () => {
    const alternatives = {a: 'return a + b', b: 'print ( a - b )', c: 'a * b'};
    expect(texts(alternatives, 'one')).toEqual(texts(alternatives, 'one'));
    expect(texts(alternatives, 'one')).not.toEqual(texts(alternatives, 'two'));
    expect(texts(alternatives, 'one')).not.toEqual(
      Object.values(alternatives).flatMap(wordsOf).filter(unique),
    );
  });

  it('joins the placed words into what the API grades', () => {
    const bank = buildWordBank({a: 'return a + b'}, 'lesson');
    const inOrder = wordsOf('return a + b').map(
      text => bank.find(word => word.text === text)!,
    );
    expect(joinWords(inOrder)).toBe('return a + b');
    expect(graded(joinWords(inOrder))).toBe(graded('return a + b'));
  });

  it.each(completion)('can build every alternative of $id', lesson => {
    const bank = texts(lesson.alternatives, lesson.id);
    Object.values(lesson.alternatives).forEach(alternative => {
      const left = [...bank];
      wordsOf(alternative).forEach(word => {
        const at = left.indexOf(word);
        expect(at).toBeGreaterThanOrEqual(0);
        left.splice(at, 1);
      });
    });
  });
});

describe('the words of a shown answer', () => {
  const built = (alternatives: Record<string, string>, answer: string) => {
    const bank = buildWordBank(alternatives, 'lesson');
    const ids = wordsForAnswer(bank, answer);
    return (
      ids && {
        ids,
        text: joinWords(ids.map(id => bank.find(word => word.id === id)!)),
      }
    );
  };

  it('uses each copy of a repeated word once', () => {
    const answer = built(
      {a: 'hora >= 6 and hora < 12', b: 'hora > 12'},
      'hora >= 6 and hora < 12',
    )!;
    expect(answer.text).toBe('hora >= 6 and hora < 12');
    expect(new Set(answer.ids).size).toBe(7);
  });

  it('has none when the bank has too few copies or lacks a word', () => {
    expect(built({a: 'a + b'}, 'a + a')).toBeNull();
    expect(built({a: 'a + b'}, 'a - b')).toBeNull();
    expect(built({a: 'a + b'}, '  ')).toBeNull();
  });

  it('builds an answer written without spaces, as the API grades it', () => {
    expect(built({a: 'x = 10', b: 'x <= 1'}, 'x<=10')?.text).toBe('x <= 10');
    expect(built({a: 'x = 10'}, 'x==10')).toBeNull();
  });

  it.each(completion)('builds the answer of $id from its words', lesson => {
    const answer = built(lesson.alternatives, lesson.answer)!;
    expect(new Set(answer.ids).size).toBe(answer.ids.length);
    expect(graded(answer.text)).toBe(graded(lesson.answer));
  });

  it('takes a fenced answer out of its fence to write it out', () => {
    expect(answerAsCode('```\nreturn self\n```')).toBe('return self');
    expect(answerAsCode(' return self ')).toBe('return self');
  });
});

function unique(word: string, index: number, all: string[]) {
  return all.indexOf(word) === index;
}

describe('lesson code', () => {
  it('takes the code out of its fence, with the language', () => {
    expect(parseLessonCode('```python\n____("Olá")\n```')).toEqual({
      code: '____("Olá")',
      language: 'python',
    });
    expect(parseLessonCode('```\nx = 1\n  y = 2\n```\n')).toEqual({
      code: 'x = 1\n  y = 2',
      language: undefined,
    });
  });

  it('takes code written without a fence as it is', () => {
    expect(parseLessonCode('x = ----')).toEqual({code: 'x = ----'});
  });

  it('has no code for a lesson without one', () => {
    expect(parseLessonCode(undefined)).toBeNull();
    expect(parseLessonCode('  ')).toBeNull();
  });

  it('cuts the code at each gap, dashes or underscores', () => {
    expect(splitAtGaps('soma = ----\nprint(soma)')).toEqual([
      'soma = ',
      '\nprint(soma)',
    ]);
    expect(splitAtGaps('futures._____(_____) as e')).toEqual([
      'futures.',
      '(',
      ') as e',
    ]);
    expect(splitAtGaps('class ---:')).toEqual(['class ', ':']);
    // Dunder names and short runs are code, not gaps.
    expect(splitAtGaps('def __init__(self): x -= 1')).toHaveLength(1);
  });

  it.each(completion)('reads the code of $id, with its gap', lesson => {
    const parsed = parseLessonCode(lesson.code);
    expect(parsed?.code).toBeTruthy();
    expect(parsed?.code).not.toContain('```');
    expect(splitAtGaps(parsed!.code)).toHaveLength(2);
  });
});

describe('lesson pieces', () => {
  it('lists the options in letter order, without empty ones', () => {
    expect(choiceOptions({b: '6', a: '5', c: ' ', d: 'x * 3'})).toEqual([
      {key: 'a', text: '5'},
      {key: 'b', text: '6'},
      {key: 'd', text: 'x * 3'},
    ]);
    expect(choiceOptions(undefined)).toEqual([]);
  });

  it('says symbols by name and other words as they are', () => {
    expect(spokenWord('<')).toBe('menor que');
    expect(spokenWord('==')).toBe('igual igual');
    expect(spokenWord('hora_atual')).toBe('hora_atual');
    expect(spokenWord('range(n):')).toBe('range(n):');
  });

  it('says what follows a wrong answer, without the right one', () => {
    const feedback = wrongAnswerFeedback({
      _id: '1',
      question: 'Q',
      tip: ' Olhe a linha 2. ',
    });
    expect(feedback).toEqual({
      title: 'Ainda não está certo.',
      body: 'Você pode mudar sua resposta e enviar de novo. Tentar de novo não tira pontos.',
      hint: 'Dica: Olhe a linha 2.',
      explanation: undefined,
      canSeeAnswer: false,
    });
    expect(wrongAnswerFeedback({_id: '1', question: 'Q'}).hint).toBeUndefined();
  });

  it("adds the agent's explanation and the way to the answer when the API sends them", () => {
    const lesson = {_id: '1', question: 'Q', topic: 'Data Structures'};
    expect(
      wrongAnswerFeedback(lesson, {
        explanation: ' Uma pilha. ',
        canSeeAnswer: true,
      }),
    ).toMatchObject({
      explanation: {
        agent: 'data_structures',
        agentName: 'Estruturas de dados',
        text: 'Uma pilha.',
      },
      canSeeAnswer: true,
    });
    expect(
      wrongAnswerFeedback(lesson, {explanation: '  ', canSeeAnswer: false}),
    ).toMatchObject({explanation: undefined, canSeeAnswer: false});
    expect(shownAnswerFeedback()).toEqual({
      title: 'Esta é a resposta certa.',
      body: 'Leia com calma e toque em Continuar.',
    });
  });

  it('gives each topic its agent, and Fundamentals to the rest', () => {
    expect(lessonAgent('Arrays and Lists')).toBe('data_structures');
    expect(lessonAgent('Data Structures')).toBe('data_structures');
    expect(lessonAgent('Advanced Data Structures')).toBe('data_structures');
    expect(lessonAgent('Algorithm Complexity and Big O Notation')).toBe(
      'algorithms',
    );
    expect(lessonAgent('Recursion')).toBe('recursion_dp');
    expect(lessonAgent('Memory Management')).toBe('fundamentals');
    expect(lessonAgent('constructor')).toBe('fundamentals');
    expect(lessonAgent()).toBe('fundamentals');
  });
});

describe('lesson service', () => {
  it('asks for the lesson by course name in lower case, safe for a URL', async () => {
    const get = jest
      .spyOn(api, 'get')
      .mockResolvedValue({data: {_id: 'abc', question: 'Q'}});
    await fetchLesson('CSharp', 'abc');
    expect(get).toHaveBeenLastCalledWith('/activities/csharp/abc');
    await fetchLesson('C#', 'a/b');
    expect(get).toHaveBeenLastCalledWith('/activities/c%23/a%2Fb');
    get.mockRestore();
  });

  it('refuses a lesson answer that is not a lesson', async () => {
    const get = jest.spyOn(api, 'get').mockResolvedValue({data: ''});
    await expect(fetchLesson('Python', 'abc')).rejects.toThrow();
    get.mockRestore();
  });

  it('sends the answer as the API expects and drops the right answer', async () => {
    const post = jest.spyOn(api, 'post').mockResolvedValue({
      data: {id: 1, correct: false, correctAnswer: '6', progress: {}},
    });
    const result = await sendAnswer('Python', 'abc', '5');
    expect(post).toHaveBeenCalledWith('/user-activities', {
      courseName: 'python',
      activityId: 'abc',
      response: '5',
    });
    expect(result).toEqual({id: 1, correct: false, progress: {}});
    post.mockRestore();
  });

  it('keeps what the API says about help after a wrong answer', async () => {
    const data = {
      id: 1,
      correct: false,
      wrongAnswers: 3,
      canSeeAnswer: true,
      explanation: 'Olhe a linha 2.',
    };
    const post = jest.spyOn(api, 'post').mockResolvedValue({data});
    expect(await sendAnswer('Python', 'abc', '5')).toEqual(data);
    post.mockRestore();
  });

  it('asks for the right answer of a lesson, and refuses a reply without one', async () => {
    const post = jest.spyOn(api, 'post').mockResolvedValue({
      data: {activityId: 'abc', correctAnswer: '6', revealed: true},
    });
    expect(await revealAnswer('Python', 'abc')).toBe('6');
    expect(post).toHaveBeenCalledWith('/user-activities/answer', {
      courseName: 'python',
      activityId: 'abc',
    });
    post.mockResolvedValue({data: {activityId: 'abc', revealed: true}});
    await expect(revealAnswer('Python', 'abc')).rejects.toThrow();
    post.mockResolvedValue({data: {correctAnswer: ' '}});
    await expect(revealAnswer('Python', 'abc')).rejects.toThrow();
    post.mockRestore();
  });

  it('treats an answer without a grade as a failed send', async () => {
    const post = jest.spyOn(api, 'post').mockResolvedValue({data: {}});
    await expect(sendAnswer('Python', 'abc', '5')).rejects.toThrow();
    post.mockRestore();
  });
});

describe('what a program prints, for a screen reader', () => {
  it('says each line in order', () => {
    expect(spokenOutput('passou\nfim')).toBe('passou, depois fim');
    expect(spokenOutput('0\n1\n2')).toBe('0, depois 1, depois 2');
  });

  it('tells a list from a number, and says symbols and empty lines', () => {
    expect(spokenOutput('3')).toBe('3');
    expect(spokenOutput('[3]')).toBe('abre colchete 3 fecha colchete');
    expect(spokenOutput('2 + 3')).toBe('2 mais 3');
    expect(spokenOutput('oi\n\nfim')).toBe(
      'oi, depois uma linha vazia, depois fim',
    );
  });
});
