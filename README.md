# Werewolf Assistant

A phone-friendly assistant for moderating Werewolf games.

- Track players, roles, notes and who is alive
- Follow a step-by-step night wizard, with a history of every night
- Build a deck by player count, difficulty and advantage, then deal it to players
- Show players a QR code that explains every card in the deck

## Development

```
npm install
npx playwright install chromium
npm run dev
```

Run every check with `npm run check`, and mutation tests with `npm run test:mutation`.
See [CLAUDE.md](CLAUDE.md) for the architecture, conventions and deployment steps.
