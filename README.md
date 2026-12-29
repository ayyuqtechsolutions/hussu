This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Stage 5: Project Universe

- Projects live in `src/config/projects.ts` (the only place to add, edit or remove one).
- Words, camera and transition timings: `src/config/universe.ts`.
- Scene code: `src/components/universe/`. The way out of the bedroom is `BedroomContinue`; the camera pull-back is `BedroomDeparture`.

## Visual upgrade: landing, bedroom arrival, cursor

### Landing
- The original colourful landing page (Stage 5), unchanged, plus a 3D pop-out portrait.
- Pop-out: `public/images/portrait-cutout.png` is the same photo with only its background made transparent. `PortraitFrame.tsx` layers it in front of the framed photo; styles are under "Portrait: 3D pop-out" in `src/styles/entrance.css`. Set `siteConfig.entrance.portrait.cutout` to `""` for the flat photo.

### Bedroom arrival
- Timings and strengths: `src/config/bedroomEntrance.ts`.
- `src/components/bedroom/entrance/WholeRoom.tsx` wraps the complete GLB in ONE pivot group. That group is the only thing the sequence animates; nothing inside the model is moved, re-parented or edited.
- Sequence: `BedroomEntrance.tsx`. Smoke, dust, halo and floor ring: `EntranceEffects.tsx`. Screen flash and shockwave: `BedroomEntryOverlay.tsx`.
- The full sequence plays once per visit; returning from the universe, or with reduced motion, the room settles in quietly (`src/lib/bedroom/entranceMemory.ts`).
- Introduction box (replaces the floating screen): `src/components/bedroom/environment/SmokyIntroBox.tsx`, styles in `src/styles/bedroom-entrance.css`, words in `bedroomEnvironment.intro` (`src/config/bedroomEnvironment.ts`).

### Cursor
- One global component: `src/components/ui/CustomCursor.tsx` (mounted in `src/app/layout.tsx`).
- Trail renderer: `src/components/ui/cursor/CursorTrail.ts`. Colours and trail length: `src/config/cursor.ts`. Styles: `src/styles/cursor.css`.
- Anything clickable opens the ring automatically. For a custom element, add `data-cursor="interactive"`.

### Run on Windows
```powershell
cd portfolio
npm install
npm run dev
# open http://localhost:3000

# production check
npm run build
npm start
```

## Stage 8: contact book

- Words and links: `src/config/contact.ts`. **To do:** `LINKEDIN_PROFILE_URL` is empty; paste the full profile address there and the LinkedIn line becomes a link.
- Phases of the book: `CONTACT_SCROLL`. Its scroll distance: `JOURNEY.contact` in `src/config/journey.ts`.
- Book: `src/components/universe/contact/` (pose, page geometry, materials, handwriting) and `src/lib/universe/bookShape.ts` (how pages bend). It is drawn in the universe's own canvas.

## Stage 9: one continuous scroll

- The site is one vertical scroll: landing, bedroom, universe, contact. Where each part starts and how much scrolling it gets: `src/config/journey.ts`.
- `src/lib/journey/journey.ts` is the only scroll listener. It gives every section its progress; sections stay mounted, stacked on a sticky stage (`ExperienceShell.tsx`).
- The landing exit, the pull-away from the room, the universe's arrival and the book are moved by the scroll, both ways. The bedroom blast plays in real time when the visitor first arrives.
- Gestures over the room: `src/hooks/useRoomGestures.ts` and `src/styles/journey.css`.

## Stage 10: the mascot

One mascot on one transparent layer (`src/components/mascot/MascotLayer.tsx`) travels through all four sections. Positions, sizes, timings and gaze limits are in `src/config/mascot.ts`.

- `public/models/mascot/mascot.glb`: the file the website uses. `assets/mascot/mascot-original.glb`: the original, untouched.
- The original had no skeleton. `assets/mascot/rig-mascot.mjs` added one (including a bone for each eyeball), reduced the triangles from about 130k to 68k and compressed the file. Shape, materials and textures were kept.
- Behaviour: `src/lib/mascot/mascot.ts`. Poses: `pose.ts`. Joint solving: `rig.ts`. Places on screen: `stations.ts`. Props and wardrobe clothes: `props.ts`.
- Furniture hides him correctly through an invisible depth copy (`occluder.ts`).
- The PC close-up is seen from his side so the book and screenplay show. To go back to the old angle, set `azimuth` to `-68` under `pc` in `src/config/bedroomObjects.ts`.
- "Contact me" is `CONTACT_COPY.heading` in `src/config/contact.ts`.

### Scroll settling

Stop scrolling once a move is well under way (50 to 75%, depending on the section) and the page glides on to the next section by itself, in both directions. Settings: `settle` in `src/config/journey.ts` (`onwards` and `backwards` are the points where it takes over; higher `onwards` = later).

### Room activities

Six objects can be clicked: PC desk, study table, creative desk, wardrobe, wall clock and bed (`src/config/bedroomObjects.ts`: texts and camera angles). Where the mascot sits, lies and writes is under `room`, `seats` and `pages` in `src/config/mascot.ts`. The wall clock (`src/components/bedroom/RoomClock.tsx`) and its panel (`LiveTime.tsx`) show the visitor's own device time.
