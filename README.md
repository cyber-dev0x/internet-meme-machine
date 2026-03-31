# Internet Meme Machine

“The internet doesn’t share memes. It produces them.”

An experimental single-page web system that simulates meme genesis, mutation, spread, and viral convergence.

## Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Framer Motion
- d3-force

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Production

```bash
npm run build
npm run start
```

## Deploy

Designed for Vercel deployment.

## Interactions

- Enter a signal and run the machine
- Hover nodes to preview each meme state
- Click nodes to force additional mutation branches
- Watch stage progression from Genesis → Mutation → Spread → Final Form
