# Course map: beginner Python

**Status: units 1 to 3 approved.** Vitor, who teaches computer science, approved their 11 objectives on 2026-12-31, and decided the order, `while` and the size of the pilot. The objectives of units 4 to 7 still need his approval before lessons are written for them ([how lessons are made](README.md)).

The student has never programmed. At the end, they can read a short program with variables, decisions and loops, say what it shows, and complete or put in order the code of one like it.

## Shape of a unit

Each unit repeats the same steps, so the student always knows what comes next. A small unit can skip one.

1. **Explain:** a solved example, in short steps, with the value of each variable after each line ([#141](https://github.com/NortonLiaz88/code-x/issues/141))
2. **Predict:** "What does this code show?"
3. **Investigate:** a question about the idea, with real mistakes as options
4. **Complete:** fill in one line
5. **Order:** put the lines in order ([#128](https://github.com/NortonLiaz88/code-x/issues/128))
6. **Look back:** an objective of this unit in a program that also uses an earlier unit

Every objective gets at least two lessons of different kinds, because one question with four options can be right by luck. With 23 objectives, that is at least 46 lessons.

## Units and objectives

*Curriculum* is the topic in CS2023, Software Development Fundamentals, unit A, numbered as on [its web page](https://csed.acm.org/?p=1374). *TP* is a chapter of Think Python 3e. *IME* is a chapter of the IME-USP edition of Como Pensar como um Cientista da Computação.

| | The student can | Curriculum | Reading |
| --- | --- | --- | --- |
| **1. Show something on the screen** (pilot) | | | |
| S1 | Say what a program with two or three `print` lines shows, in order | A.4, A.10 | TP 2 |
| S2 | Complete a `print` that shows a text | A.4 | TP 2 |
| S3 | Say what `print` shows with two values separated by a comma | A.4 | TP 2 |
| **2. Values and operations** (pilot) | | | |
| O1 | Tell a text, a whole number and a decimal number apart, and name them as Python does: `str`, `int`, `float` | A.1 | TP 1 |
| O2 | Work out what an operation shows, such as `2 + 3 * 4`, or `6 / 2`, which shows `3.0` | A.1 | TP 1 |
| O3 | Say what `+` does with two numbers and with two texts | A.1 | TP 1 |
| O4 | Say that Python stops with an error when an operation gets the wrong kind of value, and find the reason in the last line of the message | A.9 | TP 1 |
| **3. Variables** (pilot) | | | |
| V1 | Say which value a variable holds after each line | A.1, A.10 | TP 2 |
| V2 | Say what happens to `y` when `x` changes after `y = x` | A.1 | TP 2 |
| V3 | Follow a variable that changes from its own value, as in `x = x + 1` | A.1 | TP 7 |
| V4 | Choose a name that Python accepts | A.1 | TP 2 |
| **4. Read what a person types** | | | |
| I1 | Say that `input` always gives a text | A.4 | TP 5 |
| I2 | Turn that text into a number with `int` or `float` before a sum | A.1, A.4 | TP 1, 5 |
| **5. Decide** | | | |
| D1 | Say whether a comparison is `True` or `False`, and tell `==` from `=` | A.1, A.2 | TP 5 |
| D2 | Say which lines belong to an `if` by their indentation, and what runs after it | A.2, A.10 | TP 5 |
| D3 | Follow `if`, `elif` and `else` | A.2 | TP 5 |
| D4 | Join or turn around conditions with `and`, `or` and `not` | A.2 | TP 5 |
| **6. Repeat a known number of times** | | | |
| F1 | Say which values the variable takes in `for i in range(3)` | A.2 | TP 3 |
| F2 | Follow a total that grows inside a loop | A.2, A.10 | TP 7 |
| F3 | Tell the lines that repeat from the ones that run once, after the loop, by their indentation | A.2 | TP 3 |
| F4 | Follow a loop with an `if` inside it | A.2, A.10 | TP 7 |
| **7. Repeat until something changes** | | | |
| W1 | Say when a `while` stops | A.2 | IME, *Mais sobre iteração* |
| W2 | Find why a `while` never stops | A.2, A.9 | IME, *Mais sobre iteração* |

**Lessons use only what this table teaches**, and in this order. That leaves out f-strings, `str()`, `//`, `%`, `+=` and `range` with two numbers, unless an objective is added for them.

Functions, lists, text in depth, dictionaries and finding errors in longer programs go to the intermediate course. Its map comes after the pilot.

## Mistakes each unit must deal with

These become the wrong options. *PM* is Progmiscon and *USP* is the catalogue from IME-USP, both in the [sources](README.md#sources). *Vitor* is the project's teacher, from his own classes.

| Unit | Mistake | Source | Kind of lesson |
| --- | --- | --- | --- |
| 1 | `print` followed by `=` | USP `P_OF5` | Complete |
| 1 | Writing a text in `print` without quotes | Vitor, in his classes | Investigate, complete |
| 2 | Thinking that `+` can join a text and a number | PM `PlusConcatenatesNumbers` (a draft entry there) | Investigate |
| 2 | Using the wrong operator | USP `P_AE2` | Predict, complete |
| 3 | Thinking that a variable keeps the operation, and not its result | PM `VariablesHoldExpressions` | Predict |
| 3 | Using a word that Python reserves, such as `class`, as a name | PM `NoReservedWords`, USP `P_V2` | Investigate |
| 3, 5 | Mixing up `=` and `==` | PM `AssignCompares` | Investigate, complete |
| 4 | Forgetting to turn the text into a number | USP `P_V5` | Predict, complete |
| 4 | Turning it into a number in the wrong way | USP `P_V4` | Complete |
| 4 | Writing `input` without parentheses | USP `P_IF4` | Complete |
| 5 | Thinking that an `if` repeats while its condition is true | PM `IfIsLoop` | Predict |
| 5 | Treating `if`/`else` like two separate `if`s | PM `ConditionalIsSequence` | Predict |
| 5 | Thinking that a condition must be compared with `True` | PM `ComparisonWithBoolLiteral` | Explain only: the code still works |
| 5 | Forgetting the `:` | USP `P_SS1` | Complete |
| 6 | Thinking that `range(3)` counts from 1 to 3 | None yet. Vitor didn't pick it among the mistakes he sees, so use it only if a study shows it | Predict |
| 6 | Putting a line inside the loop that belongs after it | USP `P_RS1`, to confirm | Predict, order |
| 7 | Forgetting to change the variable of the condition | Vitor, in his classes | Investigate |

## Where the first 10 drafts fit

They stay as drafts, and are written again or withdrawn when their unit is made.

| Draft | Objective | What to fix |
| --- | --- | --- |
| Complete o código para mostrar "Olá" na tela | S2 | `len` and `echo` are neither taught nor known mistakes |
| Qual destes é um tipo de dado para números inteiros? | O1 | Uses `bool` and `list`, which come later |
| O que este código mostra na tela? (`x * 3`) | O2 | Uses a variable, which comes later. No test runs its program |
| O que este programa mostra depois que x muda? | V2 | Two of the wrong options have no source |
| O que este programa mostra com dois textos e o sinal +? | O3 | Uses variables, which come later: `print("2" + "3")` is enough |
| O que este programa mostra quando a nota é 7? | D2 | The wrong options have no source |
| Complete o laço para repetir 3 vezes | F1 | It asks for a line, not for the values. No test runs its program |
| O que este laço mostra na tela? | F1 | The wrong options have no source |
| O que este programa mostra com um print dentro da função? | Intermediate | |
| O que este programa mostra depois do append? | Intermediate | |

## Decided by the teacher

Vitor, on 2026-12-31:

1. **Order:** decisions and loops come before functions, which stay in the intermediate course. Think Python teaches functions first.
2. **`while`** stays here, after `for`.
3. **First store version:** units 1 to 3.
4. **Objectives:** the 11 of units 1 to 3, approved as they are.
5. **Mistakes he sees in class:** a text without quotes in `print`, and a `while` that never changes its variable. He didn't pick two others he was asked about: `range(3)` counting 1, 2, 3, and `print(x)` showing the letter x.

## Still to answer

1. Are the objectives of units 4 to 7 right?
2. What must a student of a first course know that this map doesn't have?
3. Which other mistakes do students make in units 1 to 3?
