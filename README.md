# Madhur Rishi Sikarwar

**Information Science student at R.V. College of Engineering, Bengaluru (class of 2028). Software developer.**

[Portfolio](https://portfolio-three-flame-55.vercel.app/) ·
[LinkedIn](https://www.linkedin.com/in/madhur-sikarwar-025b87342/) ·
[GitHub](https://github.com/MadhurSikarwar) ·
[Email](mailto:madhur.sikarwar3095@gmail.com)

I think of a program as a way to take a real problem and make it smaller. So far that has meant a mesh
network that keeps rescuers talking when the phone towers fall, files locked against quantum attacks, a
FinBERT model reading the Indian markets, and a practice studio for Indian classical musicians. I like the
low end, where radios and memory live, as much as the web end, where people actually use the thing.

I learn fastest by building. **I'm looking for internships and good projects to join.** Based in Bengaluru,
open to remote work.

## Projects

| Project | What it does | Built with | Links |
| --- | --- | --- | --- |
| **ResQMesh** | A self-healing mesh network and rescue-routing dashboard for disasters where phone networks are down. ESP32 nodes route around failures within one update cycle; the dashboard plans rescue routes with Dijkstra, Bellman-Ford, Prim and branch-and-bound TSP. | ESP32, ESP-NOW, C++, Flask, MQTT, React, TypeScript, NetworkX | [Code](https://github.com/MadhurSikarwar/ResQMesh) |
| **LatticeLock** | Files protected with post-quantum cryptography, with every access decision recorded so anyone can verify it later. Built for Yugaantar DevForge. | Python, post-quantum crypto, SQLite | [Code](https://github.com/MadhurSikarwar/latticelock) |
| **fIndia AI** | A market intelligence terminal for Indian stocks that scores news headlines with a 3-class FinBERT model (97.5% on a hand-written Indian headline set, against 70% for the earlier binary model). Watchlists, JWT sign-in, a chatbot and 39 regression tests. | Python, FinBERT, FastAPI, React, MongoDB | [Code](https://github.com/MadhurSikarwar/fIndia-AI) · [Live](https://findia-ai.vercel.app) |
| **Swaralaya** | A practice studio and AI accompaniment lab for Indian classical musicians: real-time audio DSP in the browser, a C++20 Drogon microservice, and Demucs source separation. | C++20, Drogon, Web Audio API, Next.js, Demucs, Docker | [Code](https://github.com/MadhurSikarwar/Swarlaya-Music) · [Live](https://swarlaya-music.vercel.app) |
| **Kraken: Dead Signal** | A top-down survival horror game in a flooded research facility, where every hack makes noise that draws a cybernetic octopus closer. | TypeScript, Phaser 3, Vite | [Code](https://github.com/MadhurSikarwar/PromptArcade) · [Play](https://prompt-arcade-gilt.vercel.app) |

## Hackathons

- **Hack4Soc** (organised by Qualcomm): Top 10 nationally.
- **BIT N BUILD** (Google Developer Groups): Rank 5 in Karnataka.
- **Yugaantar DevForge** (Scaler School of Technology): Top 2 in Track 4 with LatticeLock, post-quantum file protection with verifiable access decisions.
- **Suraksha Hackathon:** [Suraksha Intelligence](https://github.com/MadhurSikarwar/Suraksha-Hackathon), checks property title deeds for fraud with a multi-modal AI pipeline (OpenCV, LayoutLM) behind a React and FastAPI app.
- **SustainX:** [TideLine](https://github.com/MadhurSikarwar/SustainX-Hackathon), scores coastal pollution hotspots from 0 to 100 using sewage load, population, debris history, citizen reports and satellite turbidity, for UN SDG 14.
- **Hacknite:** [a cheating detection system](https://github.com/MadhurSikarwar/Emotion-Tracking-Hacknite-Hackathon-) built around two trackers, one reading emotion from the face and one following eye movement.

## Skills

- **Languages:** C, C++, Python, TypeScript, JavaScript
- **Frameworks:** React, Next.js, FastAPI, Flask, Drogon
- **Machine learning:** FinBERT, Demucs
- **Hardware and messaging:** ESP32, ESP-NOW, MQTT
- **Data and tools:** SQLite, MongoDB, Docker, Git, Phaser 3

---

## This repository

The source of my portfolio site: plain HTML, CSS and JavaScript, no build step. It has two themes, a Red
Dead Redemption 2 inspired frontier and a Ghost of Tsushima inspired island (`?theme=ghost`), each with
day and night. Every section has a real place behind it on one fixed backdrop that crossfades as you scroll,
with its own daylight and moonlit picture, and WebGL fog, wind-blown embers or leaves, fireflies and
synthesised ambient sound over it. Switching theme carries the old world off behind a ragged edge of wind
or dust (a View Transition) and names the new place on arrival, as the games do.

The opening scene has depth: each hero photograph has a depth map (made locally with Depth Anything V2),
and a small WebGL shader lets near things slide over far ones as the mouse moves, the phone tilts or the page
scrolls. At night the mouse carries a lantern over the scenery, and the fog, embers and leaves move out of
its way. A first visit opens with the name over the place for a moment (it never waits for an answer), and
with sound on (the speaker in the header), opening a project, crossing worlds or sending a message each
has its own synthesised sound.

To share the Tsushima theme, link to `/tsushima/`: it carries the island's link preview and goes straight on
to `?theme=ghost`.

Run it locally with `python -m http.server 8000`.

| Where | What it holds |
| --- | --- |
| `js/data/` | Projects, news, map landmarks and skills: edit these to change what the site says |
| `css/themes/ghost.css` | Everything that makes the Tsushima theme |
| `tools/` | Pillow scripts that rebuild the photographs, textures and project screenshots; `day_for_night.py` turns a daylight shot to moonlight, `wipes.py` draws the theme-switch edges, `depth_maps.py` makes the hero depth maps |

<sub>Frontier scenery: Red Dead Redemption 2 screenshots © Rockstar Games. Photographs of the American West:
Wikimedia Commons (`assets/img/frontier/CREDITS.md`). Tsushima scenery: Ghost of Tsushima screenshots
© Sony Interactive Entertainment, developed by Sucker Punch Productions. Paper, wood and leather textures:
`assets/img/textures/CREDITS.md`. Project screenshots: `assets/img/projects/CREDITS.md`. Fonts: Oswald,
Libre Caslon Text, Shippori Mincho and Yuji Syuku (SIL Open Font License, `assets/fonts/OFL.txt`). Fan work
for non-commercial use, not affiliated with Rockstar Games, Sony Interactive Entertainment or Sucker Punch
Productions.</sub>
