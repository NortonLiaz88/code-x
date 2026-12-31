# How CodeX lessons are made

This page says what the lessons are based on, how a lesson becomes official, and the plan to get there. The [course map](python-beginner.md) says what the beginner Python course teaches, and the [review form](review-form.md) (in Portuguese) is what each reviewer fills in.

**Where we are on 2026-12-31: CodeX has no official lessons.** Every lesson in the API is a draft written with AI. Its record says what it is based on and which of its mistakes still have no source, and tests run its programs. Vitor, the project's teacher, approved the objectives of units 1 to 3 on 2026-12-31, and their lessons are the first he reviews. The 49 older lessons of the app's `activity.json` were never used here, and were removed: in 18 of them the right answer wasn't among the options.

## The rule

A lesson is official only when all of this is true:

1. A teacher of introductory programming who didn't write it approved it, in the exact version that students get.
2. Every choice in it comes from a source, or from the experience of the teacher who reviewed it, and says which.

Autistic students are who we write for first. Their reviews, and those of people who know autism in higher education, are welcome at any time and are kept in the lesson's record. Until 2026-12-31 the rule waited for them. The project has one person working on it now, and a rule that depends on people we haven't found would keep the lessons from everyone, autistic students included. Until those reviews exist, we say that they don't.

## What the lessons are based on

| Question | Where the answer comes from |
| --- | --- |
| What should be taught? | Curricula: CS2023 [1] and the SBC's Referenciais de Formação [2] |
| In which order, and explained how? | Textbooks used in first courses: Think Python [3] and the IME-USP edition of Como Pensar como um Cientista da Computação [4] |
| Where do students go wrong? | Two Brazilian catalogues of mistakes from first courses [5] [6], an international inventory [7] and a literature review [8] |
| How do people learn it? | Research on teaching programming, below |
| Is it true? | Python itself: a test runs the program |

No single source is enough. For example, Think Python 3e has no `while` loop, so that unit follows the IME-USP book.

**We write our own text, code and questions.** The books give us scope, order and a second opinion. Think Python's text and its quizzes for teachers are under CC BY-NC-SA 4.0 (its code is under MIT), and the IME-USP edition is under the GNU Free Documentation License, so copying or adapting them brings conditions. If we ever want to, we decide that first, in an issue.

## What the research says, and what we do with it

Most of these studies were not made with autistic university students. A good result in a school is a reason to try something, not proof that it works here. That is why the last column exists.

| Idea | What we do in CodeX | How sure we are |
| --- | --- | --- |
| **Read before you write.** A theory proposes teaching four skills one after the other: follow code, write syntax, recognise common patterns, and write with them [9] | Every unit starts with reading code | An exploratory study by the theory's authors |
| **Predict first.** It is the first step of PRIMM: predict, run, investigate, modify, make [10] | "What does this code show?". It is the only step of PRIMM we use as it is: students don't run, change or make programs in CodeX | Good results in schools. One of the studies had about 500 students aged 11 to 14 |
| **Start from a solved example** [11] | "Explain first" ([#141](https://github.com/NortonLiaz88/code-x/issues/141)) opens each unit | There are enough studies in programming for a review. We read only its summary |
| **Show what the computer does, line by line** (the notional machine) | "Explain first" shows the value of each variable after each line | A long-standing idea in computing education. Source still to read |
| **One new idea at a time** (cognitive load) | A lesson has one objective and uses nothing the path hasn't taught | A useful guide. A 2022 review found that computing education papers mostly mention the theory in passing [12], so we don't use it as proof |
| **Order code before writing it** (Parsons problems) [13] | Code ordering ([#128](https://github.com/NortonLiaz88/code-x/issues/128)) | Studies found learning similar to writing the same code, in less time, as summed up in [14]. We haven't read them |
| **Wrong options are real mistakes.** In a concept inventory, each wrong option stands for one misconception [5] | Every wrong option names the mistake behind it, and the explanation answers that mistake | Some mistakes were seen in code from students taking the course again [6]; others are hypotheses [5]. That our explanations help is still to be shown |
| **Come back to it later** (retrieval and spaced practice) | The last step of a unit also uses an earlier one | Well known in the psychology of learning. Source still to read |
| **Predictable and explicit** [15], and **Universal Design for Learning**, which an autistic research team suggests [16] | See [Written for autistic students first](#written-for-autistic-students-first). We don't yet offer more than one way to do a lesson, which Universal Design for Learning asks for | Guidance, not trials |

**What CodeX lessons don't do:** nobody writes a whole program in them. Students still need a computer and a teacher for that. The app must say so.

## Written for autistic students first

What helps them helps anyone who is starting out, so every lesson follows these rules, and the teacher checks them in the review form. Autistic students differ from one another: these are defaults, and what can be a setting should be one.

- The question says what to do and what to look at.
- Every lesson of the same kind has the same shape.
- One question, one task.
- Literal words. No idioms, irony, trick questions or "all of the above".
- The same word for the same thing in every lesson. We say *texto*, and show its Python name, `str`, when the path teaches it.
- Examples about concrete things, such as numbers, grades and lists of objects, so the only thing to work out is the code.
- A wrong answer gets a reason, not a judgement. There is no timer.
- Nothing depends on a colour or a sound.

The first two come from [15]. The others are our own choices and the [rules of the app](../mvps.md#rules-every-mvp-follows), and reviewers can change them.

## The record of a lesson

Each lesson keeps its reasons next to its content, so a test can check them and a reviewer can read them.

```ts
{
  // What the student sees
  question: 'O que este programa mostra depois que x muda?',
  code: 'x = 5\ny = x\nx = 8\nprint(y)',
  answer: '5',
  alternatives: { a: '5', b: '8', c: 'x', d: '13' },
  explanations: { /* one for each wrong option */ },

  // Why it is like this
  record: {
    id: 'py-V2-1',
    objective: 'V2',                 // from the course map
    step: 'predict',                 // explain, predict, investigate, complete, order, look-back
    curriculum: ['CS2023 SDF-A.1'],
    reading: ['Think Python 3e, ch. 2'],
    mistakes: {
      b: 'progmiscon:VariablesHoldExpressions',
      c: 'unconfirmed',              // we think so; a teacher has to confirm or replace it
      d: 'unconfirmed',
    },
    writtenBy: 'AI draft',
    reviews: [],                     // role, name, date, version and the filled form
    status: 'draft',                 // draft, reviewed, official, withdrawn
    version: 1,
  },
}
```

## From draft to official

| Step | Who | What has to be true |
| --- | --- | --- |
| 1. Objective | Teacher and team | It is in the course map that a teacher approved |
| 2. Draft | Team, with AI | It has a full record and follows this page |
| 3. Checks | Tests | The program prints the answer, or stops with the error the lesson is about. A completed or ordered program runs. Exactly one option is right. Every wrong option has an explanation and a mistake. Nothing is used before it is taught |
| 4. Review | A teacher of introductory programming who didn't write it | They fill in the [review form](review-form.md), content and clarity. Any "no" sends the lesson back to step 2 |
| 5. Official | The approval of the rule | A test refuses `official` without the teacher's approval for this version, and a source or a teacher's name for every mistake |
| At any time | Autistic students, and people who know autism in higher education | What they say goes into the record, and a problem they find sends the lesson back to step 2 |

Changing the question, the code, an option or an explanation makes a new version, which starts again at step 3.

**What AI does here:** it writes drafts and looks for gaps. It never approves. A study of 651 questions about Python written by GPT-4 found them clear and close to their objectives [18]. Another found that judging the quality of such questions is still hard for the best models [19]. So people judge.

**Before any study with students** (a trial we would write about) we ask the university whether it needs approval from its ethics committee (CEP). Students choose freely to take part, know what it is for, and can stop at any time. Nothing we keep links an answer to a diagnosis.

## After a lesson is official

For each lesson we want to know how many students get it right the first time, which wrong options they choose, and how many ask to see the answer.

- A wrong option nobody chooses is probably not a real mistake. A teacher decides whether to replace it.
- A wrong option chosen as often as the right one means that the lesson, or the one before it, isn't clear.

The API keeps which option each answer was, never what was typed, and the privacy text says so ([API #81](https://github.com/NortonLiaz88/code-x-node-api/issues/81)). An admin sees the totals of each lesson with `GET /admin/lesson-answers`, never one student, and only when at least 5 answered.

## The plan

| Phase | Result | Who | Issue |
| --- | --- | --- | --- |
| 1. People | The project's owner, Vitor, teaches computer science and reviews the lessons | Vitor | [API #78](https://github.com/NortonLiaz88/code-x-node-api/issues/78) |
| 2. Course map | The [beginner Python map](python-beginner.md) is corrected and approved before any lesson is written | Vitor, as the teacher | [API #78](https://github.com/NortonLiaz88/code-x-node-api/issues/78) |
| 3. Lesson record | The API has the record and its tests, and every lesson of today is marked `draft` | Team | [API #77](https://github.com/NortonLiaz88/code-x-node-api/issues/77) |
| 4. Pilot | Units 1 to 3 go through all the steps: the smallest part a real beginner can try from the start | Vitor and team | [API #79](https://github.com/NortonLiaz88/code-x-node-api/issues/79) |
| 5. What the pilot taught us | This page, the form and the map are corrected | Vitor and team | [API #79](https://github.com/NortonLiaz88/code-x-node-api/issues/79) |
| 6. The rest of the course | The other units, one at a time, in the order of the map | Vitor and team | [API #80](https://github.com/NortonLiaz88/code-x-node-api/issues/80) |
| 7. Learning from answers | Totals per lesson, looked at with a teacher every semester | Team and teacher | [API #81](https://github.com/NortonLiaz88/code-x-node-api/issues/81) |

The learning path ([MVP 2](../mvps.md#mvp-2-learning-path)) is part of the first store version. It opens with the pilot, units 1 to 3, once they are official. The other units come as they are approved: lessons come from the API, so they need no new version in the store. While a course has no official lessons, the app says that they aren't ready yet and offers the tutor.

### Open decisions

1. **How do we hear autistic students without holding the launch?** Proposed: a "Relatar um problema" button in every lesson, as the tutor's answers already have, open to anyone. When the project has more people, reviews by autistic students and by specialists, and a second teacher.
2. **How do we thank reviewers?** Proposed: their names in the lessons and on this page, if they want, and payment if the project gets funding.
3. **What do people get before a lesson is official?** Proposed: testers of the closed test on Google Play get the drafts, marked as drafts. Everyone else gets only official lessons.
4. **Which textbook do the reviewing teachers use?** Proposed: add it to the course map next to the other two.
5. **Can other teachers reuse our lessons?** Proposed: yes, under an open licence, decided before the first one is official.

## Sources

"Read" says how far we went on 2026-12-30. A source we read only in summary can't support a stronger claim than the ones above until someone reads it whole.

| | Source | Read |
| --- | --- | --- |
| 1 | ACM, IEEE-CS, AAAI. *Computer Science Curricula 2023* (CS2023). [10.1145/3664191](https://doi.org/10.1145/3664191). Topics of [Software Development Fundamentals](https://csed.acm.org/?p=1374) | The list of topics on that page. Check its labels against the final report before citing them in a paper |
| 2 | Zorzo et al. *Referenciais de Formação para os Cursos de Graduação em Computação*. SBC, 2017. [PDF](https://books-sol.sbc.org.br/index.php/sbc/catalog/download/134/586/904?inline=1). It follows the national guidelines, Resolução CNE/CES 5/2016 | Contents only. To read before phase 2 |
| 3 | Downey. *Think Python*, 3rd ed. O'Reilly, 2024. [Online](https://allendowney.github.io/ThinkPython/). In Portuguese: *Pense em Python*, Novatec | Contents, licence and terms of the quizzes |
| 4 | Miller and Ranum. *Como Pensar como um Cientista da Computação*, interactive edition, translated at IME-USP by Morimoto, Pina Jr. and Soares. [Online](https://panda.ime.usp.br/pensepy/static/pensepy) | Contents |
| 5 | Gama et al. *An Antipattern Documentation about Misconceptions related to CS1 Introductory Programming Courses in Python*. Unicamp, 2018. [10.20396/revpibic262018559](https://doi.org/10.20396/revpibic262018559). 28 hypotheses, from 204 exams and 3 teachers | The two-page paper. The list of 28 still has to be found |
| 6 | Bosse et al. *Catalogs of C and Python Antipatterns by CS1 Students*. IME-USP, 2021. [arXiv 2104.12542](https://arxiv.org/abs/2104.12542). 980 submissions in Python, from students taking the course again | Method, and the mistakes found only in Python. The ones shared with C still have to be read |
| 7 | Chiodini et al. *A Curated Inventory of Programming Language Misconceptions*. ITiCSE 2021. [Paper](https://luce.si.usi.ch/assets/publications/chiodiniCuratedInventoryProgramming2021.pdf), [progmiscon.org](https://progmiscon.org) | Summary, and the names and descriptions of its 32 Python entries |
| 8 | Qian and Lehman. *Students' Misconceptions and Other Difficulties in Introductory Programming: A Literature Review*. ACM TOCE, 2017. [10.1145/3077618](https://doi.org/10.1145/3077618) | Summary |
| 9 | Xie et al. *A theory of instruction for introductory programming skills*. Computer Science Education, 2019. [10.1080/08993408.2019.1565235](https://doi.org/10.1080/08993408.2019.1565235) | Summary |
| 10 | Sentance, Waite and Kallia. *Teaching computer programming with PRIMM: a sociocultural perspective*. Computer Science Education, 2019. [10.1080/08993408.2019.1608781](https://doi.org/10.1080/08993408.2019.1608781). And *Teachers' Experiences of using PRIMM to Teach Programming in School*. SIGCSE 2019. [10.1145/3287324.3287477](https://doi.org/10.1145/3287324.3287477) | Summaries |
| 11 | Muldner, Jennings and Chiarelli. *A Review of Worked Examples in Programming Activities*. ACM TOCE, 2022. [10.1145/3560266](https://doi.org/10.1145/3560266) | Summary |
| 12 | Duran, Zavgorodniaia and Sorva. *Cognitive Load Theory in Computing Education Research: A Review*. ACM TOCE, 2022. [10.1145/3483843](https://doi.org/10.1145/3483843) | Summary |
| 13 | Ericson et al. *Parsons Problems and Beyond: Systematic Literature Review and Empirical Study Designs*. ITiCSE 2022 working group. [10.1145/3571785.3574127](https://doi.org/10.1145/3571785.3574127) | Summary |
| 14 | *Understanding the Effects of Using Parsons Problems to Scaffold Code Writing for Students with Varying CS Self-Efficacy Levels*. 2023. [arXiv 2311.18115](https://arxiv.org/abs/2311.18115) | The part that sums up earlier studies |
| 15 | Vrije Universiteit Amsterdam. [How to support students with autism](https://vu.nl/en/employee/didactics/how-to-support-autistic-students) | Part of the page |
| 16 | Weiting Tan et al. *"It's a symbolic violence": Autistic people's experiences of discrimination at universities in Australia*. 2023. [PDF](https://discovery.ucl.ac.uk/10185198/1/weiting-tan-et-al-2023-it-s-a-symbolic-violence-autistic-people-s-experiences-of-discrimination-at-universities-in.pdf) | Summary |
| 17 | Norton, Honda, Pessoa and Pires. *CodeX: ambiente virtual de aprendizagem em programação, integrado à LLM, para auxiliar estudantes com TEA*. SBIE 2024. [10.5753/sbie.2024.242533](https://doi.org/10.5753/sbie.2024.242533). The first version of CodeX, tried with seven university students | Summary, for this page |
| 18 | Doughty et al. *A Comparative Study of AI-Generated (GPT-4) and Human-crafted MCQs in Programming Education*. ACE 2024. [10.1145/3636243.3636256](https://doi.org/10.1145/3636243.3636256) | Summary |
| 19 | *A Benchmark for Testing the Capabilities of LLMs in Assessing the Quality of Multiple-choice Questions*. SIGCSE Virtual 2024. [Page, with its authors](https://sigcsevirtual2024.acm.org/details/sigcse-virtual-2024-participation/36/A-Benchmark-for-Testing-the-Capabilities-of-LLMs-in-Assessing-the-Quality-of-Multiple) | Summary |

**To read next**, named from memory and not checked yet:

- Notional machine: Sorva, *Notional machines and introductory programming education*, 2013.
- From reading to writing: Lopez, Whalley, Robbins and Lister, *Relationships between reading, tracing and writing skills in introductory programming*, 2008.
- Coming back to it later: Roediger and Karpicke, *Test-enhanced learning*, 2006; Dunlosky et al., *Improving students' learning with effective learning techniques*, 2013.
