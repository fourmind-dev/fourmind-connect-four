# FourMind — Connect Four AI

FourMind is a modern Connect Four web application created for the 2nd round of inFactorial Incubator.

## Product idea

FourMind is not just a basic Connect Four clone. It helps users train strategic thinking through AI gameplay, hints, match history, statistics and post-game analysis.

## Features

- 7x6 Connect Four board
- Correct piece dropping mechanics
- Player vs Player mode
- Player vs AI mode
- 3 AI difficulty levels:
  - Easy: random moves
  - Medium: blocks immediate threats and takes winning moves
  - Hard: minimax-based strategy
- Win detection:
  - horizontal
  - vertical
  - diagonal
- Draw detection
- Best move hint
- AI Coach after the match
- Match history saved in localStorage
- Player statistics
- Dark / light theme
- Responsive design for mobile and desktop

## Tech stack

- React
- Vite
- JavaScript
- CSS
- localStorage
- lucide-react

## How to run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Why this project is valuable

Classic Connect Four apps usually only allow two players to make moves. FourMind adds learning and retention features: hints, AI opponent, statistics and coaching after the game. This makes the product more useful for people who want to improve their strategic thinking.
