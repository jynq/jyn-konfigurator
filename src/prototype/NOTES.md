# Prototype, throwaway

Question: what should the configurator look like so it stops feeling stiff?

Three variants of the main page, switchable via `?variant=` on the existing route:

- `together`: `room` and `studio` combined, asked for after the first round (default)
- `room`: furnished illustrated room, controls in a tabbed dock
- `studio`: rotatable 3D model, one ruler for one dimension at a time
- `sketch`: hand-drawn notebook page, controls sit on the drawing itself

Run `npm run dev` and open `/?variant=room`. `npm run build:prototype` makes a single shareable page in `dist-prototype`.
Never merge this branch: rewrite the winner properly on `main`.
