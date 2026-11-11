# Design: Landing page and séance web app

- Next.js App Router. Server components by default; client components only for the live
  séance fragment, the showcase toggle, copy buttons and the CTA form.
- Art direction dealt by the design skill: "The product performs" (black and crimson,
  Stack Sans). Working product fragments replace screenshots; each is marked `data-ui`.
- 3D: React Three Fiber, orthographic camera at zoom 1 so one world unit is one CSS pixel.
  The planchette is modelled on Kirby's heart-shaped planchette (about 1865) and follows a
  critically damped spring to the selected line.
- API routes run the core engine on the server: `/api/seance`, `/api/files`, `/api/file`,
  `/api/haunted`. Repositories are cloned into `SEANCE_CACHE_DIR`.
