# Design: Landing page and explain app

- Visual language: chunky colour blocks with thick ink outlines and hard offset shadows.
  Block colours are sampled from the Google Flow clay renders placed inside them.
- Big idea, "Strata": every version of a file is a slab; picking a line slides out the slab
  that wrote it and drops a beam through the newer ones. React Three Fiber, real data.
- Scroll choreography with GSAP ScrollTrigger: pinned three-step card deck, films that tip
  into place, a CSS 3D isometric city of files, parts that assemble from scattered positions.
- Next.js App Router; API routes run the core engine on the server: `/api/repo`, `/api/file`,
  `/api/explain`, `/api/contributors`.
