# Design rules for NIBIRU Crews

Taken from nibiru.net (event pages and their CSS, read 2026-12-12) and the NIBIRU app mock in `public/app/`.
Crews should look like a part of the NIBIRU app, not a separate product.

## Brand
- Black background (`#000`), cards `#111`, one accent: NIBIRU pink. Site tokens: `--primary #ffa0d1`,
  `--primary-text #ffa4d7`, `--border #ff93d9`; ours is `--color-pink #f2a7d8` (close enough, keep one pink).
- Pink means "something you can do". Don't add other accent colours for actions (see the colour roles in `globals.css`).
- Secondary text is white at 60% (`#fff9` on the site).
- Shapes: pill buttons (`999px`), large rounded cards (`24px` on the site).
- Type: the site uses Space Grotesk and Helvetica Now Display; the app (and Crews) uses Roboto. Keep Roboto in Crews
  so it matches the app it would live in.

## Festivals
- Each festival has its own key visual and wordmark: GALAXIA (sky blue, clouds, pink locks), NEBULA X (blue sky,
  white wordmark), K-POP DAYS (black, glowing pink), STARDUST (orange sunset, neon outline), RETROGRADE (80s chrome
  and purple), BEACH, PLEASE! (black, acid green triangle, white brush lettering).
- Use the official wordmark when you show a festival. Never redraw or restyle it, never recolour it. Tiles in
  `public/app/assets/festivals/` are cut from the nibiru.net banners (Beach, Please! from its poster), without dates, so any edition can use them.
- Festival names are written as NIBIRU writes them: "Galaxia Festival 2027", "K-Pop Days 2027", "STARDUST 2027",
  "RETROGRADE 2027", "NEBULA X", "Beach, Please!".
- NIBIRU's own shows (Center Stage, Beer Garden) use the NIBIRU wordmark (black on the site pink). Festival tiles
  never show artist photos and never an invented logo.
- Festival tiles: square, two per row, the official banner's wordmark centred on its own backdrop colour (no blur,
  no stretched art), year in a small pill
  bottom-left, ticket and pick count on top. Tapping a tile shows only that festival (banner + artists) with
  "Toate festivalurile" to go back. Festivals you hold a ticket for come first.

## Screens
- One main action per screen; the rest are small links.
- Show choices as pictures first (festival tiles, artist photos), text second.
- Fold long lists: one open section at a time; open the one that matters to this fan (ticket, suggestions).
- Short copy, Romanian, second person ("Alege", "Ai bilet"). One sentence per message.
