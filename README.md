# Juna

Een persoonlijke assistent: taken, agenda, notities, lijstjes, gewoontes, geld, mensen, dagboek en een focustimer.

**De app:** https://matthewthegoat1719.github.io/Juna/

## Goed om te weten

- Wat je invoert, staat alleen in je eigen browser op je eigen apparaat. In deze map op GitHub staat alleen de app zelf.
- Er is geen kopie op internet. Bewaar daarom af en toe een back-up via Instellingen.
- Praten met Claude kan met een eigen sleutel van Anthropic. Agenda en mail lezen kan met een eigen Google-koppeling. De app legt uit hoe. Sleutels blijven op je apparaat en horen nooit in deze map.

## Voor wie eraan werkt

- `index.html` is de hele app. Hij werkt ook binnen claude.ai.
- `los/` bevat wat de losse app extra nodig heeft: opslag, Claude, Google, stem en het openen zonder internet.
- `npm ci` en `npm run bouw` maken de losse app in `uit/`. Bij elke wijziging op `main` doet GitHub dat zelf en zet het resultaat online.
- `npm test` bouwt en draait alle tests, met nagemaakte diensten. Daarvoor is ook Playwright met Chromium nodig.
