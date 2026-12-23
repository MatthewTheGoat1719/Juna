# Juna

Een persoonlijke assistent: taken, agenda, notities, lijstjes, gewoontes, geld, mensen, dagboek en een focustimer.

Juna draait binnen Claude. Praten, agenda en mail gaan daar via je eigen Claude-account en je gegevens staan bij dat account. In deze map staat alleen de app zelf, zonder gegevens of sleutels.

## Voor wie eraan werkt

- `index.html` is de hele app.
- `los/` maakt er desgewenst ook een losse app van, buiten Claude: gegevens op het apparaat zelf, een eigen sleutel van Anthropic en een eigen Google-koppeling. Die staat niet online.
- `npm ci` en `npm run bouw` maken de losse app in `uit/`. Online zetten gaat met de hand, zie `.github/workflows/pages.yml`.
- `npm test` bouwt en draait alle tests, met nagemaakte diensten. Daarvoor is ook Playwright met Chromium nodig.
