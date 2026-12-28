# Myo

Myo is a recovery coach for training, sleep, and readiness. The live app is https://www.myohealth.live/app.

This branch’s baseline is a snapshot of the files production served on 28 Dec 2026. See `SNAPSHOT.md` for what was copied and what could not be recovered.

## Run it

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/app`. The waitlist is at `/`.

The page the browser runs is `app.html`. Files under `src/` are also served. Several of those source files do not match the scripts inlined in `app.html`; change `app.html` when the running app must change.

## Checks

```bash
npm run lint
npm test
```

Estimates are not medical advice.
