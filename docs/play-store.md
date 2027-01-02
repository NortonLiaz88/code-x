# Google Play

What Google Play asks for before CodeX can be published, what is ready, and the texts to paste. It follows [#31](https://github.com/NortonLiaz88/code-x/issues/31). Vitor owns the Play Console account, so only he sends it.

## The order

1. **The account is verified** by Google. It was waiting on 2026-12-31.
2. **The API is on its server**, with `https://`: the addresses below need it. It runs at home, behind a Cloudflare Tunnel ([how](https://github.com/NortonLiaz88/code-x-node-api#deploy)).
3. **Internal testing:** run Actions > Play release and upload the `.aab` ([README](https://github.com/NortonLiaz88/code-x#play-release-android)).
4. **Closed testing.** A personal account created after 13 November 2023 needs at least 12 testers who stay in the test for 14 days in a row before it can ask to publish ([Google's rule](https://support.google.com/googleplay/android-developer/answer/14151465)). An organization's account doesn't. The people on the beta list of the site can be these testers.
5. **Ask for production access**, and publish.

Testers here are people who use the app. They don't approve lessons: a teacher does ([how lessons are made](lessons/README.md)).

## The listing, in Portuguese

**Name** (30 characters at most)

> CodeXLogi

**Short description** (80 at most)

> Aprenda Python no seu ritmo, com lições curtas e um tutor calmo.

**Full description**

> CodeXLogi é um aplicativo calmo e acessível para aprender a programar. Ele foi feito primeiro para estudantes autistas e é aberto a quem quiser aprender.
>
> COMO FUNCIONA
> • Lições curtas de Python, uma de cada vez, em um percurso que mostra o que vem depois.
> • Primeiro uma explicação com exemplo. Depois, exercícios curtos.
> • Se a resposta não estiver certa, o app explica por quê. Depois de três tentativas, você pode ver a resposta.
> • O Logi, um tutor com inteligência artificial, ajuda com dúvidas, erros e exercícios. Ele pode errar, e cada resposta tem um botão para reportar.
>
> CALMO DE PROPÓSITO
> • Sem cronômetro. Errar não tira pontos.
> • O app conta os dias em que você estudou e não cobra dias seguidos.
> • Sons, vibração e animações têm cada um a sua chave.
> • Frases curtas e diretas.
>
> ACESSÍVEL
> • Nomes para o leitor de tela TalkBack.
> • Letra no tamanho que você escolheu no celular.
> • Tudo funciona com toques: nada precisa ser arrastado.
>
> SEUS DADOS
> • Você pode baixar seus dados e apagar sua conta quando quiser, no próprio app.
> • Sem anúncios. Não vendemos seus dados.
>
> O CodeXLogi é de código aberto e nasceu de uma pesquisa apresentada no SBIE 2024.

Before publishing, check each line against the build that goes to the store. "Lições" is true only when the lessons are official.

**Pictures:** [`docs/store`](https://github.com/NortonLiaz88/code-x/tree/main/docs/store) has the icon (512 x 512), the banner (1024 x 500) and five phone screens. `python3 tools/icons/make_store_images.py` draws them again from Logi and the screens in `docs/assets`. Check the screens against the build that goes to the store.

**Category:** Education. **Ads:** no. **Price:** free.

## Addresses

| What Play asks | Address |
| --- | --- |
| Privacy policy | `https://api-codex.coffelabs.com.br/privacy` |
| Delete an account without the app | `https://api-codex.coffelabs.com.br/delete-account` |
| Contact email | `codextutor.app@gmail.com` |

## Data safety form

Read from the code on 2026-12-31. Look at it again whenever the app starts to keep something new.

| Question | Answer |
| --- | --- |
| Is data encrypted on its way? | Yes. A store build refuses an API without `https://` |
| Can people ask to delete their data? | Yes, in the app (Conta) and on the page above |
| Is data sold, or used for ads? | No |

| Type of data | Kept? | Required? | Why |
| --- | --- | --- | --- |
| Email address | Yes | Yes | The account |
| Phone number | Yes | No | The account |
| User ID (the username) | Yes | Yes | The account |
| User ID (the number Google, GitHub or Facebook gives the person) | Only when the student enters with one of them | No | To know the account the next time |
| Other content: questions to the tutor, and why the student wants to learn | Yes | Yes for the questions | How the app works |
| App interactions: answers to lessons, progress, study days | Yes | Yes | How the app works, and better lessons |
| Other content: a problem report ("Relatar um problema"): what happened, from a list, and a text if the student writes one | Only when the student sends one | No | To fix problems |
| Diagnostics with a problem report: the screen, the lesson, the app's version, the Android version and the phone's model | Only when the student sends one; the screen lists them first | No | To fix problems |
| Crash logs and diagnostics | Only with Firebase, and only if the student turns it on | No | To fix problems |
| Location, contacts, photos, microphone, health, payments | No | | |

**Is it shared?** No. What a student writes to the tutor goes to a language model on the project's own computer. Cloudflare carries the app's requests and Gmail sends the emails: they work for CodeX, and Google's form doesn't count that as sharing. The privacy policy names both. If a company runs the model one day, Google's form doesn't count a service provider as sharing, but the privacy policy must name the company first.

## The other forms

- **AI-generated content:** the tutor writes with AI, and every answer has a report button, which Google asks for. An admin reads the reports with `GET /admin/tutor-reports`.
- **Content rating:** an educational app where a person talks only to an AI. There is no chat between people and nothing to buy with money.
- **Access for the reviewers:** Google needs a test account to go past the sign-in. Make a plain student account on the production server just for them, with a password: the reviewers can't use someone's Google, GitHub or Facebook.

## Decided on 2026-12-31

- **CodeX is for people of 18 or over.** In "Target audience and content" choose **18 and over** only. The sign-up asks the student to confirm it. School students are left out of the first version.
- **The contact email** is `codextutor.app@gmail.com`, for the store, the privacy policy and the deletion page.
- **The tutor's model runs on the project's own server.** If that changes, the privacy policy changes first.

## Vitor decides

1. **The name.** Vitor chose CodeXLogi on 2027-01-01, because OpenAI has a product called Codex, also about programming with AI. The new name joins the app with Logi, the tutor, and recalls "lógica". It still contains "Codex", and Logitech uses "Logi" for its apps, so Google or either company may still object. Ask a person who knows trademarks before the listing is public.
