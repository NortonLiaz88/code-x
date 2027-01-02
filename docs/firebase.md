# Firebase in CodeX

CodeX uses Google Firebase to know when the app breaks, to answer a few
questions about how lessons are used, to send a rare notice, and to show a
line about maintenance without a new version. This page says what is used, what leaves the
phone, the rules, and how to set it up.

CodeX is made for autistic students first, and all of them are adults.
Predictability and privacy come before data:

- **Nothing is sent until the student turns it on.** Every Firebase product is
  off when the app is installed. Three switches in Conta > Configurações turn
  them on, one by one. Each is off by default and belongs to that phone.
- **Off means off.** Turning a switch off stops the product and deletes what
  was on the phone and not sent yet. For usage data it also resets the
  Analytics id, and for notices it deletes the notification token. Signing
  out, deleting the account or an expired session turns all three off.
  Two limits, said plainly:
  - Crash reports: Crashlytics reads its on/off only when the app starts. So
    turning that switch on or off takes full effect when the app is closed and
    opened again; the app finishes the clean-up at that start. The switch's
    text says so.
  - Nothing resets the Firebase installation id, a random code Firebase makes
    the first time a switch is turned on. It stays on the phone until the app
    is uninstalled or its data is cleared, and is not sent while every switch
    is off.
- **Nothing changes on screen because of Firebase while a student uses the
  app.** No pop-up, no sound, no setting that changes in the middle of a
  lesson.
- **A build without a Firebase project works the same.** The switches are not
  shown and nothing is sent: the Firebase libraries are in the app, find no
  project when it starts, and stay idle.

## What is used

| Product | Switch in Conta | What it is for |
| --- | --- | --- |
| Crashlytics | Enviar avisos de falha | Where in the code the app failed |
| Analytics | Enviar dados de uso | A short list of events (below) |
| Cloud Messaging | Receber avisos do CodeX | A rare, silent notification |
| Remote Config | Enviar dados de uso, or Receber avisos do CodeX | The `notice` line on Início, and A/B tests |

Performance Monitoring is not used: Play Console already shows start time and
slow frames for installs from the store, and it would be one more thing to
ask consent for.

Not used either: Firebase Authentication, Firestore, In-App Messaging, Google Ads,
the advertising id. The app removes the advertising permissions that the
Firebase libraries add (`android/app/src/main/AndroidManifest.xml`), and the
CI build fails if the APK asks for one.

## What is sent, and what never is

**Never, by any product:** the student's name, username, email, phone number
or account id; a question, an answer, a message to the tutor or its reply; a
password or a session token. The app sets no user id in Firebase.

**Enviar avisos de falha (Crashlytics).** When the app fails: the name of the
error, the place in the code (file, function, line), the app version, the
phone model, the Android version, free memory and disk, and a random id of
this installation. The message of an error is not sent, because it can hold a
name, a question or an answer. Two exceptions: an error raised by the
JavaScript engine itself (`TypeError`, `ReferenceError`, `RangeError`) keeps
its message, with web addresses, emails, long numbers and quoted text replaced
by `[url]`, `[email]`, `[number]`, `[text]`; and a failed request keeps its
HTTP status (`src/services/monitoring/sanitize.ts`). The app adds no custom
key and no log line.

**Enviar dados de uso (Analytics).** The events in
`src/services/monitoring/events.ts`, and nothing else from the app:

| Event | Values | The question it answers |
| --- | --- | --- |
| `lesson_opened` | kind of lesson, topic, programming language | Which kinds of lesson and which units do students reach? |
| `lesson_finished` | kind of lesson, topic, programming language | Which do they get to the end of? Also the goal of an A/B test. |
| `tutor_conversation_started` | none | Do students use the tutor? |

How a lesson ended (right the first time, answer shown) is not sent: the API
already counts that for every student. Analytics adds its own events (first
open, session start, app update) and, with every event, the app version, the
phone model, the Android version, the language of the phone, the country (from
the IP address), the time zone and a random id of this installation. Automatic screen
reporting is off, and so are the advertising id, the Android id and everything
about ads.

**Receber avisos do CodeX (Cloud Messaging and Remote Config).** A
registration token that Firebase makes for this installation, so a
notification can reach the phone, with the app version and the Android version. Turning the switch off deletes it.

**Remote Config**, for the notice on Início. A fetch tells Firebase that this
installation exists: a random id, the app version, the Android version, the
language of the phone, the country and the time zone. So the app fetches only when "Enviar dados de uso" or
"Receber avisos do CodeX" is on, and both switches say so.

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
  facts, with the day in the text: "O tutor está em manutenção hoje, 12 de
  janeiro, até as 14h." Empty means no line.
- `notice_until` says when the notice stops being true, as an ISO date and
  time with its offset (`-03:00` is São Paulo): `2027-01-12T14:00:00-03:00`. A phone shows what it fetched the last
  time it started, which can be days ago; after `notice_until` it shows
  nothing. A notice without it, or with a date the app can't read, is never
  shown.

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
  `reportError`, `trackEvent`, `useNotice`, `useSwitches` and `setSwitch`.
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

The app has three application ids, and all must be in the same file:

| Build | Application id |
| --- | --- |
| Play release | `com.river.codex` |
| Beta, for testers | `com.river.codex.beta` |
| Staging, and development | `com.river.codex.staging` |

1. Project settings > Your apps > Add app > Android, with `com.river.codex`.
   No SHA-1 is needed.
2. Add app again, with `com.river.codex.beta`, and again with
   `com.river.codex.staging`.
3. Download `google-services.json` **after** adding the three. It must list the
   three package names.

### 3. Put the file where builds find it

- **On your computer:** copy it to `android/app/google-services.json`. Git
  ignores it.
- **In GitHub Actions:** Settings > Secrets and variables > Actions > New
  repository secret, named `GOOGLE_SERVICES_JSON_BASE64`, with the output of:

  ```sh
  base64 -w0 android/app/google-services.json
  ```

  `ci.yml`, `beta.yml` and `release.yml` write the file from it. Without the secret, and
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

1. Install the staging build made by CI with the secret set.
2. Conta > Configurações > turn on "Enviar avisos de falha".
3. Make the app fail. There is no hidden crash button in the app; the simplest
   way is a build from a branch that throws an error when a button is tapped.
4. Open the app again: Crashlytics sends a crash at the next start.
5. Firebase console > Crashlytics, app `com.river.codex.staging`. It can take a
   few minutes the first time.

A JavaScript crash shows positions in the Hermes bundle, such as
`Card@1:234567`. To read them, download the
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
   listens to it, beta and Play alike. To try it first, use the topic
   `news-staging`: only the staging build listens to it. For testers only,
   choose "User segment" and the app `com.river.codex.beta`.
5. Scheduling: a weekday between 9:00 and 18:00, São Paulo time.
6. Additional options: leave the channel empty (the app uses its quiet one),
   sound off.

### 7. Show a notice on Início

1. Firebase console > Remote Config > Add two parameters, both of type String
   with an empty default value: `notice` and `notice_until`.
2. To show a line, set `notice` to the text and `notice_until` to when it
   stops being true, such as `2027-01-12T14:00:00-03:00`, and publish. To
   remove it earlier, set `notice` back to empty and publish.

A phone fetches at most every 12 hours and applies the value at the next
start, so a notice takes up to a day to appear, or longer for a student who
doesn't open the app. It goes away at `notice_until` on every phone. It
reaches only students with one of the two switches on. It is not a way to warn
everyone at once: write it some days ahead.

### 8. Run an A/B test

1. Write the test down first (rules above) and add the setting to
   `settings.ts`, with its default and the check that "Enviar dados de uso"
   is on. Release that version.
2. Firebase console > A/B Testing > Create experiment > Remote Config.
3. Target the app and the version that has the setting. Start with a small
   share of students.
4. Goal: `lesson_finished`.
5. When it ends, write the result in the issue, publish the winner as the
   setting's value, and move the winner into the code as the default in the
   next version.

## When Firebase is on, the store's data form changes

CodeX is for adults (decided on 2026-12-31), so the rules of the Brazilian
law for minors (LGPD, article 14) don't apply. Set the
`GOOGLE_SERVICES_JSON_BASE64` secret only after the server has the privacy
policy that describes Firebase.

Before a release built with Firebase goes to Google Play, add these rows to
the Data safety form (Play Console > App content). For each: collected, the
user can choose (optional), not shared with other companies, not tied to the
account.

| Data type in the form | Why |
| --- | --- |
| App activity > App interactions | The usage events |
| App info and performance > Crash logs | Crashlytics |
| App info and performance > Diagnostics | Crashlytics (memory, disk, model) |
| Device or other IDs | The random installation id and the notification token |

The privacy policy served by the API must say the same before that release.

## What a Firebase project adds to the app

Five libraries (`@react-native-firebase/app`, `crashlytics`, `analytics`,
`messaging`, `remote-config`, all at the same version) and the
Firebase Android libraries they need. They are in every build, also one
without a Firebase project, where nothing starts them.
