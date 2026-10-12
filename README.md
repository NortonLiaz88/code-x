# CodeX app

React Native app (Android and iOS) for CodeX, a mobile learning environment that helps autistic university students learn programming ([SBIE 2024 paper](https://doi.org/10.5753/sbie.2024.242533)). It talks to [code-x-node-api](https://github.com/NortonLiaz88/code-x-node-api), which runs the whole backend locally with `docker compose up` (see its README).

## Setup

Follow the [React Native environment setup](https://reactnative.dev/docs/set-up-your-environment) for Android and/or iOS, then:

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

## Run

```bash
yarn start      # Metro, in its own terminal
yarn android    # or: yarn ios
```

## Text and translations

Every text the MVP 1 screens show lives in `src/i18n/pt-BR.ts`. Components call `t('group.key')` (from `react-i18next`'s `useTranslation()` or from `src/i18n`), and an unknown key fails `yarn typecheck`. `yarn lint` flags text written straight into the JSX of MVP 1 screens. Adding English means adding an `en` file with the same keys and picking it from the device language in `src/i18n/index.ts`.

## Checks

```bash
yarn lint
yarn test
```

CI (`.github/workflows/ci.yml`) runs lint and tests, builds an Android debug APK on every pull request, and uploads it as a workflow artifact. iOS is not built in CI for now. Set the `API_URL` repository variable to change the URL baked into those builds.
