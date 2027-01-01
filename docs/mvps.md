# CodeX MVPs

CodeX ships in four MVPs. MVP 1 is a tutor the student can talk to. The next ones add lessons, a study schedule and a store. The issues linked here hold the details and the current status; this page explains what each MVP is for and what it includes.

| MVP | The student can | State on 2026-12-31 |
| --- | --- | --- |
| [MVP 1](#mvp-1-tutor-and-account) | Ask the tutor and manage the account | Built, device checks open |
| [Launch](#launch) | Install the app from the store | In progress |
| [MVP 2](#mvp-2-learning-path) | Follow a path of lessons and see progress | Built, lessons waiting for the teacher's review |
| [MVP 3](#mvp-3-study-schedule) | Plan study days and get reminders | Hidden, needs rework |
| [MVP 4](#mvp-4-store-and-personalization) | Trade diamonds for fonts, wallpapers and sounds | Hidden, mostly to build |

Before MVP 1 came M0, which made the three repositories safe and reproducible: secrets out of git, one command for the local stack, tests and CI.

## How the app shows each MVP

`src/config/sections.ts` says which MVP each section belongs to, and the app shows sections up to `APP_MVP` (default 2, which every build without it has, the store's included). To open the later screens while working on them, set it in `.env` and restart Metro with `yarn start --reset-cache`:

```bash
APP_MVP=3   # the study schedule; 4 adds the store
```

Until an MVP is finished, its screens are not fit for testers. When it is, raise `DEFAULT_MVP` in the same file.

## Rules every MVP follows

**Who it is for** (decided on 2026-12-31): autistic students first, and anyone who wants to learn programming. Accessibility is what CodeX is known for, so these rules are never traded for a feature. Testers asked for some of them, such as shorter answers and no typing animation ([SBIE 2024 paper](https://doi.org/10.5753/sbie.2024.242533)).

We say only what the app does. The first version was tested with autistic students. Today's hasn't been, and no autism specialist has reviewed it, so no text may suggest that.

- Text is short, literal and in Portuguese, from `src/i18n/pt-BR.ts`.
- Motion takes 150 to 250 ms with no bounce, and Reduce motion makes it instant.
- Sounds, vibration and animations each have their own switch.
- State never shows by colour alone, text passes 4.5:1 contrast, and icons that carry meaning pass 3:1.
- Every control has a name for TalkBack and at least 48 dp to touch.
- Text grows with the phone's font, up to 200 %, and what doesn't fit scrolls or wraps.
- What changes by itself is said aloud once, and a screen that opens sends TalkBack to its title.
- Errors are said to the student, with a way to try again. A message stays long enough to be read slowly.

`__tests__/accessibility-screens.test.tsx` draws every screen of MVP 1 and MVP 2 at 100 % and 200 % font and checks these rules; a new screen or state goes in its list. `accessibility-contrast.test.ts` has the colours and `accessibility-spoken.test.tsx` what is said. They don't replace TalkBack on a phone.

## MVP 1: tutor and account

**Goal:** a student signs up and gets help from the tutor at their own pace.

- **Sign-up and session:** five short steps, password reset by email, and a session kept in secure storage. On Android, also with Google, GitHub or Facebook: the app shows the ones the API has keys for.
- **Tutor:** four subject agents (fundamentals, data structures, algorithms, recursion and dynamic programming) and five things to do: understand a concept, understand code, fix an error, plan an exercise, practise. Answers arrive one sentence at a time, with quick replies.
- **Hints before answers:** when fixing an error or planning, the tutor goes from a question to the full solution in four levels.
- **Conversations:** history with previews, questions kept while offline, and a button to report an answer.
- **Account:** profile, password, email (changed in two steps, with a code the API sends to the current email), and switches for sounds, vibration and animations.
- **Privacy (LGPD):** consent at sign-up, data export and account deletion.

**Still open:** the review on a phone ([#123](https://github.com/NortonLiaz88/code-x/issues/123)), which now has every item of the two older ones.

## Launch

**Goal:** people outside the team install CodeX and use it against the production server.

| Work | Issue |
| --- | --- |
| New Architecture, then React Native 0.89 | [#121](https://github.com/NortonLiaz88/code-x/issues/121), [#122](https://github.com/NortonLiaz88/code-x/issues/122) |
| Device review | [#123](https://github.com/NortonLiaz88/code-x/issues/123) |
| Google Play closed testing: [what Play asks for](play-store.md) | [#31](https://github.com/NortonLiaz88/code-x/issues/31) |
| iOS build and TestFlight | [#32](https://github.com/NortonLiaz88/code-x/issues/32) |
| The API at home, behind a Cloudflare Tunnel, with email through Gmail | [API #107](https://github.com/NortonLiaz88/code-x-node-api/pull/107) |
| Google, GitHub and Facebook sign-in on Android: make the three provider apps and try each on a phone | The API's README has the steps |
| Backups and uptime alerts on the server | [API #47](https://github.com/NortonLiaz88/code-x-node-api/issues/47) |
| Android 17 (API 37), before August 2027 | [#124](https://github.com/NortonLiaz88/code-x/issues/124) |

**Decided on 2026-12-31:** production runs on the project's own machine, with the tutor's model on its GPU, so a hosted model ([Tutor #14](https://github.com/NortonLiaz88/code-x-ai/issues/14)) isn't needed for the launch.

**Decided on 2026-12-31:** the first store version has MVP 1 and MVP 2, because the lessons give the app its structure. It doesn't wait for MVP 3 or 4. The lessons come from the API, so new units reach students without a new version in the store.

## MVP 2: learning path

**Goal:** a student learns through short lessons, in order, and sees what they have done.

- A path of lessons in sections by topic, each one done, current or locked
- A course for each language and level, which the student can change at any time
- Four kinds of lesson: what does this code show, multiple choice, code completion and code ordering
- Short explanations to read before the questions
- Diamonds and XP, earned once per lesson
- Progress and statistics in Account

The path, changing course, the four kinds of lesson, the explanations, the result and the progress in Account are built, with the API rules behind them. Still to do: the official lessons. The whole flow was tested on a phone on 2026-12-30 (Android 17, [report](https://github.com/NortonLiaz88/code-x/pull/148#issuecomment-8241534796)); TalkBack and how the vibrations feel still need a person.

| Work | Issue |
| --- | --- |
| Grading and unlocking | [API #63](https://github.com/NortonLiaz88/code-x-node-api/issues/63) |
| Progress, study days and diamonds | [API #64](https://github.com/NortonLiaz88/code-x-node-api/issues/64) |
| Course by language and level, lesson order | [API #65](https://github.com/NortonLiaz88/code-x-node-api/issues/65) |
| Remove the 49 old lessons | [API #66](https://github.com/NortonLiaz88/code-x-node-api/issues/66) |
| Lesson record and review status | [API #77](https://github.com/NortonLiaz88/code-x-node-api/issues/77) |
| Course map approved by a teacher | [API #78](https://github.com/NortonLiaz88/code-x-node-api/issues/78) |
| Official lessons: pilot, then the other units | [API #79](https://github.com/NortonLiaz88/code-x-node-api/issues/79), [API #80](https://github.com/NortonLiaz88/code-x-node-api/issues/80) |
| Learn from answers | [API #81](https://github.com/NortonLiaz88/code-x-node-api/issues/81) |
| Lesson screens | [#125](https://github.com/NortonLiaz88/code-x/issues/125) |
| Learning path screen | [#126](https://github.com/NortonLiaz88/code-x/issues/126) |
| Result and progress | [#127](https://github.com/NortonLiaz88/code-x/issues/127) |
| Code ordering | [#128](https://github.com/NortonLiaz88/code-x/issues/128) |
| Explain first: a short explanation before the questions | [#141](https://github.com/NortonLiaz88/code-x/issues/141) |
| What does this code show? | [#142](https://github.com/NortonLiaz88/code-x/issues/142) |

**Lesson content:** every lesson in the API is a draft, and none has been reviewed yet. [How CodeX lessons are made](lessons/README.md) has the sources, the steps from draft to official and the plan; the [course map](lessons/python-beginner.md) says what the beginner Python course teaches.

**Learning path** ([#126](https://github.com/NortonLiaz88/code-x/issues/126)): the Início tab is the student's course as a list of lessons, numbered through the whole course and grouped by topic, with how many are finished and the student's diamonds. Each lesson says its state in words and has its own shape: done, the current one with its "Começar a lição" button, open, or locked with the lesson that opens it. A finished lesson can be done again. The screen opens with the current lesson in view and moves only when another lesson becomes the current one; nothing on it is animated. When every lesson is finished, a short card says so in the place of the current lesson. That lives in `src/modules/Home`, and the rule for states and sections in `src/modules/Home/utils/path.ts`.

**Courses:** a course is a language at a level. "Trocar de curso" lists the four languages of sign-up and three levels, says which have lessons, and makes the chosen course the active one; the API keeps the progress of each. A course with no lessons yet says so and sends the student to the tutor. Which courses have lessons is the API's to say; today only Python has them.

**Lesson screens** ([#125](https://github.com/NortonLiaz88/code-x/issues/125)): multiple choice and code completion are rebuilt. In code completion the student taps words to put them in the answer and taps them again to take them out; nothing is dragged. A kind of lesson the app doesn't know, or a lesson whose content it can't show, opens a notice with the way back. That notice and a lesson that fails to load show a resting Logi in soft greys above the words.

**Code ordering** ([#128](https://github.com/NortonLiaz88/code-x/issues/128)): the lines of a program come out of order, each with its number, its indentation and two buttons, up and down; nothing is dragged. A row belongs to its place: on a move two rows trade their code, so the button under the finger stays where it was. The line that moved is marked with a border, a ground and the words "Linha movida", TalkBack hears "Linha movida para a posição 2 de 4." and its focus follows the line. "Voltar à ordem inicial" undoes every move. The app sends the lines as they came, indentation included, in the student's order. When a line doesn't fit beside the buttons (a 320 dp screen, a large font) the buttons of every row go under its code, which wraps instead of being cut. A shown answer puts the lines in the right order and locks them. That lives in `src/modules/Activity/components/LineOrder` and `utils/code-ordering.ts`.

**Explain first** ([#141](https://github.com/NortonLiaz88/code-x/issues/141)): an explanation is a lesson on the path, of the kind "Explicação", with two to four steps and nothing to answer. A step says where it is in words ("Passo 1 de 3", over a thin bar) and has a title, one or two sentences, and sometimes an example of code, what the program shows and the values the code leaves. "Voltar um passo" and "Continuar" move one step at the student's pace; there is no timer and nothing moves by itself. On the last step, "Ir às perguntas" tells the API the explanation was read and puts the lesson after it in its place; after the last lesson of a course the button says "Voltar para as lições". Reading earns no diamonds or XP, so there is no result screen, and it counts as a study day. If the request fails the student stays on the step, reads why and tries again. That lives in `src/modules/Activity/pages/ExplanationPage`.

**Drafts** (for the closed test): the API says of each lesson whether a teacher has reviewed it. While a course has a draft, the path says so once, in one line above the lessons, and every lesson that is a draft has "Rascunho" in an outlined box beside its topic, which TalkBack reads with the header. An official lesson, and an API that sends no status, show nothing. A step of an explanation whose program stops with an error shows Python's message in a box of its own, "O programa para com este erro", which wraps. When the course is finished, the path and the last result say that writing whole programs is the next step, on a computer and with a teacher, and that the tutor can help to plan them ([what lessons don't do](lessons/README.md)).

**After a wrong answer** (decided on 2026-12-30) the app says it isn't right yet, shows the lesson's hint when the API sends one, and keeps what the student chose so they can change it and send again. Then:

- The agent of the lesson's topic explains why that choice is wrong, when the lesson has an explanation for it.
- After three wrong answers to a lesson, the student can ask for the right answer with "Ver a resposta certa". The API counts the tries and sends the answer only when asked; the app shows it in the lesson's own controls.
- A lesson whose answer was shown earns no diamonds or XP, then or later, but opens the next lesson. Continue goes back to the path, not to the result.

That rule lives in `src/modules/Activity/utils/wrong-answer.ts`.

**Result** ([#127](https://github.com/NortonLiaz88/code-x/issues/127)): after a right answer the app says the lesson is finished, what it earned (diamonds and XP, as numbers that don't count up) and that today counts as a study day, with the days this month and in total. A lesson done again, or one whose answer had been shown, earns nothing and says why in one line. "Ir para a lição 9" opens the path's current lesson, which the app works out from the course in memory while it loads the course again; after the last lesson the screen says the course is finished. Either button takes the result out of the stack, so Back never returns to it. That lives in `src/modules/Result`.

**Progress in Account** ([#127](https://github.com/NortonLiaz88/code-x/issues/127)): with MVP 2, Conta shows "Curso" (language, level and lessons finished, which opens the Início tab) and "Progresso" (study days this month and in total, diamonds and XP), between the profile card and the settings. Both load again each time the tab comes into view. A new student sees zeros in words; while a number is loading, or when it fails to load, the app says so instead of showing a zero. MVP 1 shows Conta without them.

**What does this code show?** ([#142](https://github.com/NortonLiaz88/code-x/issues/142)) is a multiple choice lesson whose options are small screens with what the program could print. The API marks it with `options_are_output`; it is graded and explained like the others, and the API's tests run each program to check its answer.

**Sounds and vibration in a lesson:** a right answer, a wrong answer, a shown answer and a finished lesson each have their own soft sound and light vibration. Choosing an option or moving a word or a line only vibrates, lightly, because one answer can take many taps. Both follow their switches in Account.

**Done when** a new student signs up, answers lessons right and wrong, closes the app and finds the same progress, and the first three units of the beginner course are official.

**Decided:** the rule above for a wrong answer, and study days instead of a streak: the app counts the days the student studied.

**Decided:** only Python has lessons in MVP 2. The other languages can be chosen, say their lessons aren't ready yet, and send the student to the tutor.

## MVP 3: study schedule

**Goal:** a student plans when to study and is reminded, without pressure.

- A schedule with days, time of day and goal
- A calendar of planned and studied days, with little text, as testers asked
- Reminders on the chosen days only, scheduled on the phone

| Work | Issue |
| --- | --- |
| Create and read a schedule | [API #67](https://github.com/NortonLiaz88/code-x-node-api/issues/67) |
| Calendar in the right day and year | [API #68](https://github.com/NortonLiaz88/code-x-node-api/issues/68) |
| Schedule form | [#129](https://github.com/NortonLiaz88/code-x/issues/129) |
| Schedule screen | [#130](https://github.com/NortonLiaz88/code-x/issues/130) |
| Reminders | [#131](https://github.com/NortonLiaz88/code-x/issues/131) |

It depends on MVP 2 for the count of study days ([API #64](https://github.com/NortonLiaz88/code-x-node-api/issues/64)).

**Done when** a student creates a schedule, gets a reminder with the app closed, and sees that day marked after studying.

## MVP 4: store and personalization

**Goal:** a student makes the app their own with what they earned.

- Fonts, wallpapers and sounds, bought with diamonds
- The item in use changes the whole app and stays after a restart
- The student's own photo as wallpaper, unlocked by progress

| Work | Issue |
| --- | --- |
| Purchase rules | [API #69](https://github.com/NortonLiaz88/code-x-node-api/issues/69) |
| Apply fonts, wallpapers and sounds | [#132](https://github.com/NortonLiaz88/code-x/issues/132) |
| Store screen | [#133](https://github.com/NortonLiaz88/code-x/issues/133) |
| Wallpaper from the gallery | [#134](https://github.com/NortonLiaz88/code-x/issues/134) |

It depends on MVP 2 for the diamond balance ([API #64](https://github.com/NortonLiaz88/code-x-node-api/issues/64)).

**Done when** a student earns diamonds, buys an item and uses it, and the text stays readable.

## Not planned yet

The paper also describes a review section, with different ways to go over the content, and programming news. Neither has a defined scope.

Ideas that need to mature before they get a milestone:

- [#144](https://github.com/NortonLiaz88/code-x/issues/144): a newsletter to read and save, whose best texts become lessons (the paper's programming news)
- [#145](https://github.com/NortonLiaz88/code-x/issues/145): free libraries, as reading for students and as sources for the tutor
- [#146](https://github.com/NortonLiaz88/code-x/issues/146): algorithms and data structures shown step by step, also in augmented and virtual reality. It is the first to plan when the MVPs are done
