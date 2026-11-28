# 𓃠 GRAND CAT PAWTO — New Kingdom Edition

A stylized low-poly 3D third-person open-world action game built with **Three.js** and **Vite**, set in **New Kingdom Ancient Egypt (Thebes, 1279 BCE)**.

Play as **Basti**, a sacred temple cat revered by Egyptian citizens, who serve as your chauffeurs in servant-pulled **Royal Nile-Tuks** and **Pharaoh's War Chariots** while you embark on quests to drive every last troublemaking dog pack (and snapping Nile crocodile) out of Egypt.

## Features (First Pass)
- **10-Second Seamless Cinematic Intro**: Sweeps across the Pyramids, Nile River, Obelisk Avenue, Grand Bazaar, and Great Temple Plaza—finishing directly overhead of your cat before smoothly craning into playable third-person gameplay.
- **Stylized Hieroglyphic Low-Poly Art**: Flat-shaded geometry paired with procedural canvas hieroglyphic relief friezes, carved obelisks, painted mudbrick walls, striped bazaar awnings, and a dynamic Golden Hour / High Sun / Amarna Twilight lighting cycle.
- **Ancient Egyptian "Tuk-Tuk" Vehicles**: Commandeer roaming **Royal Nile-Tuk Palanquins** and **Pharaoh's War Chariots** pulled by loyal Egyptian servants—drift, boost, honk the Sacred Sistrum Horn, launch off sandstone stunt ramps, and ram rival dog packs.
- **4 Handcrafted Story Missions**:
  1. **Market Meow-hem** — Clear street dogs from the Grand Bazaar and chase off the Nile dock croc.
  2. **Chariot of the Sun** — Commandeer a Nile-Tuk, race Obelisk Avenue checkpoints, and smash contraband crates.
  3. **Anubis's Kennel Raid** — Storm the walled Sunken Kennel Quarter and defeat corrupt Dog-Keeper Guards, an Alpha Croc, and Boss **Bark-hotep**.
  4. **Pharaoh's Purr-suit** — Multi-district pursuit across Thebes under Anubis Wanted heat.
- **GTA-Style Free Roam Activities**:
  - **2 Free-Roam Arcade Trials**: *Nile Dock Croc-Bop* & *Bazaar Rooftop Parkour*.
  - **Anubis Wanted Heat (5 Eyes)** + **Pay-n-Purr Golden Shrine** to clear heat and heal.
  - **4 Desert Stunt Jumps** with airtime bonus scoring.
  - **20 Golden Scarab Collectibles** hidden across rooftops, pyramid summits, docks, and temples.
  - **36 Smashable Clay Amphorae** dropping Deben gold & healing fish.
  - **Royal Meow Tribute (`Q`)** — Citizens kneel in awe and toss you gold & tilapia.
  - **Royal Bazaar Upgrade Shop (`B`)** — Upgrade Golden Claws, Nine Lives HP, Thoth Speed, and Solar Collar.

## Controls
| Key | Action |
|---|---|
| `W A S D` | Move cat / Steer Nile-Tuk |
| `Mouse` (click canvas) / `Arrows` | Orbit 3rd-person camera |
| `Space` | Jump / Leap from vehicle |
| `Shift` | Sprint / Servant Whip-Boost |
| `LMB` / `J` | 3-Hit Paw Swipe Combo |
| `RMB` / `K` | Bastet Sun-Hiss AoE Blast |
| `E` / `F` | Commandeer Nile-Tuk / Start Mission / Shrine |
| `Q` | Royal Meow (Demand Citizen Tribute) |
| `H` | Sacred Sistrum Horn (in vehicle) |
| `B` | Open Royal Bazaar Upgrade Shop |
| `M` | Toggle Procedural Egyptian Audio |
| `Esc` | Pause Menu |

## Running Locally
```bash
npm install
npm run dev
```

## Building & Deploying to GitHub Pages
A GitHub Actions workflow is included in `.github/workflows/deploy.yml`:
1. Create a new GitHub repository and push this folder to `main`.
2. In your GitHub repo settings, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Every push to `main` automatically builds (`npm run build`) and publishes to GitHub Pages!

## Blender Low-Poly Asset Pipeline (Next Steps)
All characters, animals, and vehicles live in [`src/models/entities.js`](src/models/entities.js) with clean factory functions (`createCatModel`, `createDogModel`, `createCrocodileModel`, `createHumanModel`, `createNileTukModel`). When you model custom flat-shaded low-poly `.glb` meshes in Blender:
1. Export as `.glb` with flat normals (`Shade Flat`) into `public/models/`.
2. Load via Three.js `GLTFLoader` inside `src/models/entities.js` and return `{ root, animate }` to drop straight into the live game!
