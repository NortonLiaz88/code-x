# Firebase in CodeX

CodeX uses Google Firebase to know when the app breaks, to answer a few
questions about how lessons are used, to send a rare notice, and to change a
setting without a new version. This page says what is used, what leaves the
phone, the rules, and how to set it up.

CodeX is made for autistic students first, and some students may be minors.
So predictability and privacy come before data:

- **Nothing is sent until the student turns it on.** Every Firebase product is
  off when the app is installed. Three switches in Conta > Configurações turn
  them on, one by one. Each is off by default and belongs to that phone.
- **Off means off.** Turning a switch off stops the product, deletes what was
  on the phone and not sent yet, and resets its id. Signing out, deleting the
  account or an expired session turns all three off.
- **Nothing changes on screen because of Firebase while a student uses the
  app.** No pop-up, no sound, no setting that changes in the middle of a
  lesson.
- **A build without a Firebase project works the same.** The switches are not
  shown and no Firebase code runs.

## What is used

| Product | Switch in Conta | What it is for |
| --- | --- | --- |
| Crashlytics | Enviar avisos de falha | Where in the code the app failed |
| Analytics | Enviar dados de uso | A short list of events (below) |
| Performance Monitoring | Enviar dados de uso | How long the app takes to start and how smoothly it draws |
| Cloud Messaging | Receber avisos do CodeX | A rare, silent notification |
| Remote Config | Enviar dados de uso, or Receber avisos do CodeX | The `notice` line on Início, and A/B tests |

Not used: Firebase Authentication, Firestore, In-App Messaging, Google Ads,
the advertising id. The app removes the advertising permissions that the
Firebase libraries add (`android/app/src/main/AndroidManifest.xml`), and the
CI build fails if the APK asks for one.

## What is sent, and what never is

**Never, by any product:** the student's name, username, email, phone number
or account id; a question, an answer, a message to the tutor or its reply; a
password or a session token. The app sets no user id in Firebase.

**Enviar avisos de falha (Crashlytics).** When the app fails: the kind of
error, the place in the code (file, function, line), the app version, the
phone model, the Android version, free memory and disk, and a random id of
this installation that Crashlytics makes. The message of an error is cleaned
first (`src/services/monitoring/sanitize.ts`): web addresses, emails, tokens,
long numbers and quoted text are replaced by `[url]`, `[email]`, `[token]`,
`[number]`, `[text]`. A failed request keeps only its HTTP status. The app
adds no custom key and no log line.

**Enviar dados de uso (Analytics and Performance).** The events in
`src/services/monitoring/events.ts`, and nothing else from the app:

| Event | Values | The question it answers |
| --- | --- | --- |
| `lesson_opened` | kind of lesson, topic | Which kinds of lesson and which units do students reach? |
| `lesson_finished` | kind of lesson, topic, outcome (`first_try`, `later_try`, `answer_shown`, `read`) | Which lessons are too hard? |
| `tutor_conversation_started` | none | Do students use the tutor? |

Analytics adds its own events (first open, session start, app update, the
phone model, the Android version, the country from the IP address) and a
random id of this installation. Automatic screen reporting is off, and so are
the advertising id, the Android id and everything about ads. Performance
Monitoring sends how long the app takes to start and how smoothly screens are
drawn. It does not record requests to the CodeX API: its Gradle plugin, which
does that, is left out on purpose, because the address of a request can hold
an id (a tutor conversation's, for example).

**Receber avisos do CodeX (Cloud Messaging).** A registration token that
Firebase makes for this installation, so a notification can reach the phone.
Turning the switch off deletes it.

**Remote Config.** A fetch tells Firebase that this installation exists (a
random id, the app version, the language and the country). So the app fetches
only when "Enviar dados de uso" or "Receber avisos do CodeX" is on.

## Rules

### Usage events

- An event is added only to answer a question of the team, written next to it
  in `events.ts`. If nobody will look at the answer, there is no event.
- No event per screen, and nothing about time: how long a student takes, how
  long they stay, how many days in a row. Their pace is theirs.
- Values are names from the code or the lesson store. Never something a
  student typed.

### Notifications

A notification interrupts. For many autistic students an unexpected one costs
more than it gives. So:

- **Few.** At most one or two a month. If in doubt, don't send.
- **Only news that helps the student**: new lessons, a maintenance window, a
  problem that was fixed.
- **Never about days in a row**, streaks, or what the student "is losing".
- **Never "we miss you"**, never guilt, never urgency, never a question.
- **Never at night**: send between 9:00 and 18:00, São Paulo time, on a
  weekday.
- Short and literal: what happened, and what the student can do, if anything.
- No image, no sound, no custom action. Tapping one opens the app, nothing
  else.

The app's part: one channel, "Avisos do CodeX", with low importance, so a
notice makes no sound, doesn't vibrate and doesn't appear over the screen. A
notice that arrives while the app is open is not shown at all.

### Settings and A/B tests

- A fetched setting is applied **the next time the app starts**, never while
  it is open.
- A setting has its default in the code (`settings.ts`), so the app is the
  same without Firebase.
- `notice` is plain text on one line, at most 140 characters. It is for
  facts: "O tutor está em manutenção até as 14h." Empty means no line.

A/B tests:

- **Never on accessibility**: not on sound, vibration, motion, contrast, text
  size or how much is on screen.
- **Never on what a student may keep or lose**: diamonds, progress, access to
  a lesson, a price.
- **Only for students who turned on "Enviar dados de uso".** A setting used by
  a test is read from Firebase only when that switch is on (add the check
  where the setting is read in `settings.ts`; `notice` is not such a setting).
- **One at a time.**
- **Decided and written down before it starts**: the question, the two
  versions, what will be measured, for how long, and what each result will
  make the team do. Write it in an issue; link it in the test's description.
- Both versions must be good for the student. If one may confuse, it is not a
  test, it is a bug.

## How it is built

- `src/services/monitoring/` is the only code that imports
  `@react-native-firebase/*` (ESLint enforces it). The rest of the app calls
  `reportError`, `trackEvent`, `useSettings`, `useSwitches` and `setSwitch`.
  Each checks first that the build has Firebase and that the switch is on.
- Firebase is in a build only when `android/app/google-services.json` exists.
  The file is not in the repository. Without it the Gradle plugins are not
  applied, the phone has no Firebase app, and the switches are not shown.
- Every collection is off in `AndroidManifest.xml` and in `firebase.json`
  (read by React Native Firebase). `__tests__/firebase-config.test.ts` checks
  both, and `__tests__/monitoring.test.ts` checks each rule on this page.

## Setting it up

The names of the menus in the Firebase console change from time to time;
these steps were not checked against the console when they were written.

### 1. Create the project

1. Open the Firebase console and create a project. Use an account of the
   project, not a personal one.
2. When asked about Google Analytics, turn it **on** (Analytics and A/B tests
   need it) and create a new Analytics account for it. On the "data sharing"
   step, leave every option **off**.
3. Choose Brazil as the Analytics location.

### 2. Add the two Android apps

The app has two application ids, and both must be in the same file:

| Build | Application id |
| --- | --- |
| Play release, and debug | `com.river.codex` |
| Beta, for testers | `com.river.codex.beta` |

1. Project settings > Your apps > Add app > Android, with `com.river.codex`.
   No SHA-1 is needed.
2. Add app again, with `com.river.codex.beta`.
3. Download `google-services.json` **after** adding both. It must list the two
   package names.

### 3. Put the file where builds find it

- **On your computer:** copy it to `android/app/google-services.json`. Git
  ignores it.
- **In GitHub Actions:** Settings > Secrets and variables > Actions > New
  repository secret, named `GOOGLE_SERVICES_JSON_BASE64`, with the output of:

  ```sh
  base64 -w0 android/app/google-services.json
  ```

  `ci.yml` and `release.yml` write the file from it. Without the secret, and
  in a pull request from a fork, they build without Firebase.

The file holds no password: the same values are inside every APK. It stays
out of the repository so that a fork or a developer build doesn't send data
to the project by accident.

### 4. Turn Google's own data sharing off

1. Firebase console > Project settings > Integrations > Google Analytics >
   open the Analytics property.
2. Admin > Account settings > Data sharing settings: every box off.
3. Admin > Data collection: Google signals **off**; "Granular location and
   device data" **off** if you don't need the city or the phone model.
4. Admin > Data retention: **2 months**, the shortest.
5. Don't link Google Ads or BigQuery.
6. Firebase console > Project settings > Data privacy: accept the data
   processing terms and name who answers for the data (LGPD).

### 5. Check that a test crash arrives

1. Install the beta build made by CI with the secret set.
2. Conta > Configurações > turn on "Enviar avisos de falha".
3. Make the app fail. There is no hidden crash button in the app; the simplest
   way is a build from a branch that throws an error when a button is tapped.
4. Open the app again: Crashlytics sends a crash at the next start.
5. Firebase console > Crashlytics, app `com.river.codex.beta`. It can take a
   few minutes the first time.

A JavaScript crash shows positions in the Hermes bundle, such as
`index.android.bundle:1:234567`. To read them, download the
`...-sourcemap` artifact of **the same workflow run** and ask it:

```sh
npx metro-symbolicate index.android.bundle.map < stack.txt
```

For a Play release, download the source map and keep it with the release:
GitHub deletes artifacts after 90 days.

### 6. Send a notification

1. Read the rules above.
2. Firebase console > Messaging > New campaign > Notifications.
3. Title and text, in Portuguese. No image.
4. Target > Topic > `news`. Every phone with "Receber avisos do CodeX" on
   listens to it. To try it on testers only, choose "User segment" and the app
   `com.river.codex.beta` instead.
5. Scheduling: a weekday between 9:00 and 18:00, São Paulo time.
6. Additional options: leave the channel empty (the app uses its quiet one),
   sound off.

### 7. Show a notice on Início

1. Firebase console > Remote Config > Add parameter: `notice`, type String,
   default value empty.
2. To show a line, set its value and publish. To remove it, set it back to
   empty and publish.

A phone fetches at most every 12 hours and applies the value at the next
start, so a notice takes up to a day to appear and to go away. It reaches only
students with one of the two switches on. It is not a way to warn everyone
at once.

### 8. Run an A/B test

1. Write the test down first (rules above) and add the setting to
   `settings.ts`, with its default and the check that "Enviar dados de uso"
   is on. Release that version.
2. Firebase console > A/B Testing > Create experiment > Remote Config.
3. Target the app and the version that has the setting. Start with a small
   share of students.
4. Goal: one of the events above, such as `lesson_finished`.
5. When it ends, write the result in the issue, publish the winner as the
   setting's value, and move the winner into the code as the default in the
   next version.

## What a Firebase project adds to the app

Six libraries (`@react-native-firebase/app`, `crashlytics`, `analytics`,
`perf`, `messaging`, `remote-config`, all at the same version) and the
Firebase Android libraries they need. They are in every build, also one
without a Firebase project, where nothing starts them.
