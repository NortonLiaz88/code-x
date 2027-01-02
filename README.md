# CodeX app

React Native app (Android and iOS) for CodeX, a calm, accessible way to learn programming, made for autistic students first and open to anyone ([SBIE 2024 paper](https://doi.org/10.5753/sbie.2024.242533)). It talks to [code-x-node-api](https://github.com/NortonLiaz88/code-x-node-api), which runs the whole backend locally with `docker compose up` (see its README).

The app ships in four MVPs: the tutor first, then lessons, a study schedule and a store. See [docs/mvps.md](docs/mvps.md), and [docs/lessons](docs/lessons/README.md) for what the lessons are based on.

Crash reports, usage data and notices go through Google Firebase, each off until the student turns it on. The app builds and runs the same without a Firebase project: see [docs/firebase.md](docs/firebase.md) for what is sent, the rules and the setup.

## Setup

Follow the [React Native environment setup](https://reactnative.dev/docs/set-up-your-environment) for Android and/or iOS. The app is on React Native 0.89, which needs Node 22.13 or newer, JDK 17 and, for Android, SDK Platform 37, Build-Tools 37.0.0 and NDK 28.2.13676358. Then, with Yarn 1:

```bash
yarn install
cp .env.example .env          # set API_URL, see below
cd ios && bundle install && bundle exec pod install && cd ..   # iOS only
```

## Pointing the app at an API

The app reads `API_URL` at build time through `react-native-dotenv`. For the local stack:

| Where the app runs | `API_URL` |
| --- | --- |
| Android emulator | `http://10.0.2.2:8000` |
| iOS simulator | `http://localhost:8000` |
| A phone on your Wi-Fi | `http://<your computer's LAN IP>:8000` |

### Build profiles

| Profile | File | How it's picked |
| --- | --- | --- |
| development | `.env.development` | debug builds (`yarn android`, `yarn ios`) |
| staging | `.env.staging` | `APP_ENV=staging yarn start --reset-cache`, then build |
| production | `.env.production` | release builds |

Each profile falls back to `.env`. Values are inlined into the bundle, so restart Metro with `yarn start --reset-cache` after changing them. None of these files are committed.

On Android this is for the staging build; beta and prod have the address fixed.

### The three builds (Android)

| | staging | beta | prod |
| --- | --- | --- | --- |
| For | development and tests | testers, by APK | students, through Google Play |
| Application id | `com.river.codex.staging` | `com.river.codex.beta` | `com.river.codex` |
| Name on the phone | CodeXLogi Staging | CodeXLogi Testes | CodeXLogi |
| API | any: `API_URL`, or `-PapiUrl` | production | production |
| Plain HTTP, test login | yes | no | no |
| Signed with | the debug key | the upload key | the upload key |
| Links from the reset email and the social sign-in | `codex-staging://` | `codex://` | `codex://` |
| Notification topic | `news-staging` | `news` | `news` |

They install side by side. **Beta and prod are used with real accounts and real data.** Google Play's test tracks use prod: Play knows an app by its id.

`yarn android` runs staging. Only staging has a debug build. `-PapiUrl=http://192.168.0.10:8000` writes the address into a staging build and wins over `.env`. The production address is in `android/app/build.gradle`; a beta or prod build stops if it is given another one, or if a test login is in the `.env` files it reads.

The page that ends a Google, GitHub or Facebook sign-in opens `codex://`, so that sign-in comes back to beta and prod, not yet to staging.

The reset email opens `codex://` unless the API is told otherwise: to test the link in staging, set `RESET_PASSWORD_URL=codex-staging://reset-password` in the `.env` of your local code-x-node-api.

## Run

```bash
yarn start      # Metro, in its own terminal
yarn android    # or: yarn ios
```

## Text and translations

Every text the MVP 1 screens, the learning path, the lesson screens, the lesson result and the progress in Account show lives in `src/i18n/pt-BR.ts`. Components call `t('group.key')` (from `react-i18next`'s `useTranslation()` or from `src/i18n`), and an unknown key fails `yarn typecheck`. `yarn lint` flags text written straight into the JSX of those screens; the list is at the top of `.eslintrc.js`, and a rebuilt screen is added to it. Adding English means adding an `en` file with the same keys and picking it from the device language in `src/i18n/index.ts`.

## Checks

```bash
yarn lint
yarn test
```

CI (`.github/workflows/ci.yml`) runs lint and tests, builds the Android beta APK for testers (below) on every pull request and push to `main`, and uploads it as the `codex-android-beta` workflow artifact. iOS is not built in CI for now.

## Reviewing a change

Four Claude Code agents in [`.claude/agents`](.claude/agents) check a change before Vitor does. None of them writes the change it reviews, and none of them commits.

| Agent | What it looks for |
| --- | --- |
| `code-reviewer` | Bugs, more than was asked, and the project's own rules |
| `test-reviewer` | Runs what CI runs, then breaks the code on purpose to see whether a test notices |
| `business-rules-reviewer` | What the docs, the privacy text and the site promise, against what the app and the API do |
| `security-reviewer` | Ways to read, change or lose what CodeX protects |

In Claude Code, from this folder: "review the branch `feat/x` with the four agents". They also work on [code-x-node-api](https://github.com/NortonLiaz88/code-x-node-api) and [code-x-ai](https://github.com/NortonLiaz88/code-x-ai) when those are cloned next to this one.

Whoever wrote the change confirms each finding in the code, fixes it, and says in the pull request what was checked. The repositories are public, so a weakness goes to Vitor and never in an issue or a pull request. Only Vitor merges.

## Bug reports from testers

In the app, "Relatar um problema" sends a report to whoever runs CodeX (`POST /problem-reports`): it is in Conta, in the header of every lesson (the flag), and under the message of a lesson, a path or a list of courses that didn't load. The student chooses what happened, may write up to 1000 characters, and the screen lists what goes with it (the screen, the lesson, the versions of the app and of Android, the phone's model) before anything is sent. What was chosen and written stays in memory until it is sent, and is forgotten on sign-out. Nothing about it goes to Firebase. The code is in `src/modules/ProblemReport`; the app's version comes from the native module `AppInfo`.

Ask testers for a screen recording of the bug, then run [tools/bug-frames](tools/bug-frames/README.md) on it to get the key frames and a timeline that flags blank, stuck and frozen screens.

## Staging build for a phone (Android)

`stagingRelease` bundles the JS, so it runs without Metro. CI builds it for every pull request. To try the app on a phone against the local stack:

1. In [code-x-node-api](https://github.com/NortonLiaz88/code-x-node-api), set `API_BIND=0.0.0.0` in `.env` (otherwise the API only answers on your computer) and start the backend with `docker compose up`. Keep the computer and the phones on the same Wi-Fi.
2. Find your computer's LAN IP (for example `192.168.0.10`) and check `http://<LAN IP>:8000` opens in the phone's browser.
3. In GitHub, open Actions > CI > Run workflow and set `api_url` to `http://<LAN IP>:8000`. Or set the `API_URL` repository variable to make it the default.
4. Download the `codex-android-staging` artifact from the run, unzip it and install `app-staging-release.apk`.

To build it yourself instead: `cd android && ./gradlew assembleStagingRelease -PapiUrl=http://<LAN IP>:8000`. The APK lands in `android/app/build/outputs/apk/staging/release/`.

## Beta build (Android)

The **Beta build** workflow makes the APK for testers, against the production API. It only runs by hand:

1. Set the four `ANDROID_UPLOAD_*` secrets: `ANDROID_UPLOAD_KEYSTORE_BASE64` (the keystore file, base64), `ANDROID_UPLOAD_STORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS` and `ANDROID_UPLOAD_KEY_PASSWORD`. To build locally, put the `MYAPP_UPLOAD_*` properties in `~/.gradle/gradle.properties`, never in this repository.
2. Open Actions > Beta build > Run workflow and set `version_name`.
3. Download the `codex-beta-<version>-<run>` artifact, unzip it and share `app-beta-release.apk`. Testers allow installs from unknown sources when Android asks.

## Play release (Android)

The **Play release** workflow builds the signed App Bundle (`.aab`) that goes to Google Play. It only runs by hand:

1. Set the four `ANDROID_UPLOAD_*` secrets above. The workflow stops if they are missing, because Play only accepts bundles signed with the upload key. Keep a backup of the keystore and its passwords outside GitHub: losing them means asking Google to reset the upload key. To make a new key and set the four secrets, run `tools/release/new_upload_key.sh`, then send the certificate it writes to Google (Play Console > App signing > Request upload key reset).
2. Open Actions > Play release > Run workflow and set `version_name` to the version users see (for example `1.0.0`).
3. Download the `codex-play-release-<version>-<run>` artifact and upload `app-prod-release.aab` in the Play Console, starting with the internal testing track.

The version code is the workflow's run number plus 100 (Play already has a version 1, from 2024), so it grows with every run as Play requires.
