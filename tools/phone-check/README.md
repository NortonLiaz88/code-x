# Phone check

Tries the sign-in with Google and GitHub on an Android phone connected by USB, with the app installed. It needs Python 3.9 or newer and adb, and nothing else.

```sh
python3 tools/phone-check/social_login.py            # alone, about a minute and a half
python3 tools/phone-check/social_login.py --guided   # with a person
```

Unlock the phone first, and open Chrome on it once: a browser that was never opened shows its welcome before any page.

| Case | Who | What it checks |
| --- | --- | --- |
| `buttons` | alone | The app shows the providers the API has, and no other |
| `forged` | alone | A link with a made-up code signs nobody in |
| `broken` | alone | A link that arrived cut is explained in Portuguese |
| `cancelled`, `failed` | alone | The app says why and goes back to the login |
| `opens` | alone | Each button opens its provider's page, and a made-up code is refused while that sign-in is under way |
| `cancel` | guided | Leaving the provider's page leaves the login ready |
| `create` | guided | A new account, without a password, reaches the path |
| `again` | guided | The same button signs in again, with no new sign-up |
| `link` | guided | An account with a password asks for it once, and refuses a wrong one |

`--only forged,opens` runs some of them, `--provider github` one provider, and `--package com.river.codex.beta` another app.

- **The guided cases make real accounts** on the production API. Delete them after, in the app: Conta > Apagar minha conta.
- The person signs in at the provider, types passwords and accepts the policy. The script asks for no password, takes no screenshot of the browser and reads only its address bar.
- The report, and a screenshot of each screen that failed, go to `~/codex-phone-check`. A screenshot can show the email of the account: don't put it in an issue.
- With two CodeXLogi apps on the phone that open `codex://` links (beta and the one from Play), Android may ask which one to open.
