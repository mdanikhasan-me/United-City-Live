<div align="center">

# United City Live

A 1:1 anime style 3D world of United City and the UIU campus in Dhaka, playable right in your browser.

<p>
  <img src="https://img.shields.io/badge/Playable-In_Browser-2563EB?style=flat-square&labelColor=1E293B" alt="Playable in browser" />
  <img src="https://img.shields.io/badge/World-1:1_United_City-16A34A?style=flat-square&labelColor=1E293B" alt="1:1 scale United City Dhaka" />
  <img src="https://img.shields.io/badge/Style-Anime_Low_Poly-EA7600?style=flat-square&labelColor=1E293B" alt="Anime low poly art style" />
  <img src="https://img.shields.io/badge/Traffic-78_Local_Vehicles-6366F1?style=flat-square&labelColor=1E293B" alt="78 Bangladeshi traffic models" />
</p>

<p>
  <img src="previews/hero-united-city.jpg" alt="Daytime anime style view of Masjid Al Mustafa, United International University, and Madani Avenue in United City Live" width="100%" />
</p>

<p>
  <a href="https://mdanikhasan-me.github.io/United-City-Live/">
    <img src="https://img.shields.io/badge/Play_Live-Open_World-14B8A6?style=for-the-badge&logo=googlechrome&logoColor=white&labelColor=1E293B" alt="Play United City Live in browser" />
  </a>
  <a href="https://github.com/mdanikhasan-me/UIU-3D-Packs">
    <img src="https://img.shields.io/badge/Free_3D_Models-UIU_3D_Packs-EA7600?style=for-the-badge&logo=blender&logoColor=white&labelColor=1E293B" alt="Download free Blender models in UIU 3D Packs" />
  </a>
</p>

</div>

United City Live recreates the UIU campus and the surrounding Dhaka neighborhood as a real 1:1 scale 3D world you can walk, fly, and drive through in your browser. The map follows real roads and recognizable landmarks. Building proportions, canal banks, and some access roads are estimated from photographs and maps.

The game uses low-poly models, animated clouds and a day and night cycle. The roads rise over the bridges and slope back down towards the campus.

## Real Dhaka in anime style

Explore 112 saved views across United City, including A.K. Palace, United House and Unimart Metro. Walk through the UIU corridors, stair courts, and rooftops, visit Masjid Al Mustafa and United Medical College Hospital, check out Courtside and the karting track, or follow the canal trail where students sit around playing guitars.

Even the small street details match the real neighborhood, from the curved Madani Avenue lamp posts and brick paved UIU Road to the roadside trees, hedges, and water. Turn on **Lively** mode (`L`) to fill the streets with traffic custom made after real Bangladeshi roads: 78 low poly models covering CNGs, cycle rickshaws, city buses, UIU campus shuttles, local trucks, pickups, vans, cars, and motorbikes. Press `N` for night mode to see the red UIU sign, building windows, minaret rings, and streetlamps light up after dark.

<p align="center">
  <img src="previews/madani-avenue.png" alt="Madani Avenue street view with Bangladeshi CNG, cycle rickshaw, motorbike, and curved streetlamps" width="49%" />
  <img src="previews/campus-night.png" alt="UIU campus and Masjid Al Mustafa lit up at night" width="49%" />
</p>

<p align="center">
  <img src="previews/canal-singalong.png" alt="Students gathered with guitars along the canal path" width="49%" />
  <img src="previews/uiu-road.png" alt="Brick paved UIU Road lined with palms and hedges leading toward campus" width="49%" />
</p>

## Getting around

Search for **Madani Day** to look across the avenue toward UIU, with Masjid Al Mustafa on the right. Press `H` for an unobstructed shot. The same view opens at `?view=madani-day`. Search for **Canal** to see the reflected clouds or **Sunlit trail** to walk through the grove.

Heading east from Bitumin Gate, use the signed U-turn on Madani Avenue, then take the left onto Courtside Road. Follow the two right turns to the circuit. The other entrance opens directly onto the westbound side of the avenue. The access roads and signs are modeled for the game.

At United Medical College Hospital, take the raised drive to the fountain and main entrance. The outer ramps lead to B1. Both the car and bike can cross the lower level and leave by the opposite ramp.

## On the road

When you want to experience the roads, terrain slopes, and Bangladeshi traffic up close, switch into **Drive** mode. Pick between the **1975 Porsche 911 Turbo** and the **KTM 1290 Super Duke R**, start from **Bitumin Gate** on Madani Avenue or **L Block Gate** on 300 Feet Road, and drive with custom vehicle physics, collisions, and engine sound.

<p align="center">
  <img src="previews/porsche-day.png" alt="Front angle of the Porsche 911 Turbo driving past Masjid Al Mustafa alongside local Dhaka traffic" width="49%" />
  <img src="previews/porsche-night.png" alt="Porsche 911 Turbo driving down Madani Avenue at night behind local traffic" width="49%" />
</p>

On the **KTM 1290 Super Duke R**, you ride as a full character with a Dhaka Metro plate and can press `V` anytime to jump behind the handlebars with a working handlebar dash.

<p align="center">
  <img src="previews/ktm-rider.png" alt="Front angle of the rider on the KTM 1290 Super Duke R with UIU and Masjid Al Mustafa behind" width="49%" />
  <img src="previews/ktm-cockpit.png" alt="First person cockpit view on the KTM 1290 Super Duke R passing a CNG toward Masjid Al Mustafa" width="49%" />
</p>

## Controls

In **Drive**, select a vehicle and press **Continue**. Choose a starting point and press **Drive**. Tap a thumbnail, swipe across the scene or use the arrow keys to preview each choice. Enter confirms it and Escape returns to the previous step. Map data and model credits are in **Controls & credits** in the places menu.

On desktop, click the scene once and move the mouse to look around, with no button held. `Esc` gives the cursor back. Use `WASD` to move, the wheel to go slower or faster, `Shift` for a burst of speed, `E` and `Q` to move up or down, `/` to search all 112 views, `L` for Lively traffic, `N` for day and night, and `H` to hide the controls for clean shots.

While driving, use `WASD` or the arrow keys to steer and accelerate, drag the mouse to orbit around your vehicle, press `Space` for the handbrake, `B` for the horn, `C` to look behind you, `V` on the KTM for cockpit view, `R` to reset, and `Esc` to pause or exit. On a phone or tablet, slide the left thumb along the steering bar. The tall pedal accelerates. Hold the shorter pedal to brake and reverse. Hold the mirror to look back. Tap pause to change the KTM camera or reset the ride.

## Technical notes

Built with Three.js and plain JavaScript into a static web build with low poly geometry, custom vehicle physics and building collisions, volumetric clouds, and Bangladeshi traffic simulation tuned for browser performance.

Run locally with Node and Python using `npm install`, `npm run build`, and `npm run preview`, then open `http://127.0.0.1:8631/`. Credits for 3D models, sound samples, and OpenStreetMap data are in [CREDITS.md](CREDITS.md), and the standalone Blender building files are free in [UIU 3D Packs](https://github.com/mdanikhasan-me/UIU-3D-Packs).

<p align="center">
  Made by <a href="https://mdanikhasan.com">MD Anik Hasan</a>
</p>
