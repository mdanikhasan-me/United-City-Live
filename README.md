<div align="center">

# United City Live

An interactive 3D world of United City and the UIU campus in Dhaka that runs right in your browser.

<p>
  <img src="https://img.shields.io/badge/Playable-In_Browser-2563EB?style=flat-square&labelColor=1E293B" alt="Playable in browser" />
  <img src="https://img.shields.io/badge/Vehicles-Porsche_911_%26_KTM_1290-EA7600?style=flat-square&labelColor=1E293B" alt="Porsche 911 Turbo and KTM 1290 Super Duke R" />
  <img src="https://img.shields.io/badge/Places-95_Viewpoints-16A34A?style=flat-square&labelColor=1E293B" alt="95 Viewpoints" />
  <img src="https://img.shields.io/badge/Lighting-Day_%26_Night-6366F1?style=flat-square&labelColor=1E293B" alt="Day and Night lighting" />
</p>

<p>
  <img src="previews/hero-united-city.jpg" alt="Daytime view of Masjid Al Mustafa, United International University, and Madani Avenue in United City Live" width="100%" />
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

United City Live turns the UIU campus and the streets around it into a 3D world you can walk, fly, and drive through straight in your browser. Look around campus from street level, jump up to the rooftops, watch Dhaka traffic roll down Madani Avenue, or take a Porsche 911 Turbo and a KTM 1290 Super Duke R out on the road.

Everything works on both desktop and mobile. Switch between bright afternoon skies and lit night streets anytime, turn on Lively mode to fill the roads with local traffic and campus life, or press `H` to hide the interface for clean screenshots.

## Drive through Dhaka

Click **Drive** to choose between the **1975 Porsche 911 Turbo** and the **KTM 1290 Super Duke R**. Pick **Bitumin Gate** on Madani Avenue or **L Block Gate** on 300 Feet Road, then weave through moving Dhaka traffic with engine sound, working headlights, and a live radar map.

<p align="center">
  <img src="previews/showroom.png" alt="Vehicle selection garage showing the Porsche 911 Turbo and KTM 1290 Super Duke R" width="100%" />
</p>

The **Porsche 911 Turbo** comes with a wide rear body, glowing taillights, turbo and gear shift audio, and an analog rev meter. Turn night mode on mid drive to light up Madani Avenue with headlight beams and glowing streetlamps.

<p align="center">
  <img src="previews/porsche-day.png" alt="Driving the Porsche 911 Turbo down Madani Avenue in daylight" width="49%" />
  <img src="previews/porsche-night.png" alt="Driving the Porsche 911 Turbo on Madani Avenue at night" width="49%" />
</p>

The **KTM 1290 Super Duke R** comes with a Dhaka Metro plate, a cyan rev gauge, and a cockpit camera (`V`) that puts you right behind the handlebars with a live digital dash.

<p align="center">
  <img src="previews/ktm-chase.png" alt="Riding the KTM 1290 Super Duke R down Madani Avenue in chase view" width="49%" />
  <img src="previews/ktm-cockpit.png" alt="First person cockpit view on the KTM 1290 Super Duke R" width="49%" />
</p>

## Explore the campus and streets

There are 95 mapped spots across the area. Walk through the UIU corridors and stair courts, visit Masjid Al Mustafa and United Medical College Hospital, check out Courtside and the karting track, or follow the canal trail where students sit around playing guitars.

Turn on **Lively** mode (`L`) to fill the roads with CNGs, cycle rickshaws, city buses, campus shuttles, pickups, and motorbikes. Press `N` for night mode to see the red UIU sign, building windows, minaret rings, and streetlamps light up after dark.

<p align="center">
  <img src="previews/madani-avenue.png" alt="Madani Avenue street view with CNG, rickshaw, motorbike, and curved streetlamps" width="49%" />
  <img src="previews/campus-night.png" alt="UIU campus and Masjid Al Mustafa lit up at night" width="49%" />
</p>

<p align="center">
  <img src="previews/canal-singalong.png" alt="Students gathered with guitars along the canal path" width="49%" />
  <img src="previews/uiu-road.png" alt="Brick paved UIU Road lined with palms and hedges leading toward campus" width="49%" />
</p>

## Controls

On desktop, use `WASD` to walk, `F` to fly, `E` and `Q` to move up or down, `/` to search all 95 places, `L` for Lively traffic, `N` for day and night, and `H` to hide the interface.

While driving, use `WASD` or the arrow keys to steer and accelerate, `Space` for the handbrake, `B` for the horn, `C` to look behind you, `V` on the KTM for cockpit view, `R` to reset, and `Esc` to pause or exit. On phones and tablets, touch joysticks, a steering wheel, and pedals appear automatically.

## Technical notes

Built with Three.js and plain JavaScript into a static web build with custom volumetric clouds, day and night lighting, and Dhaka traffic simulation.

Run locally with Node and Python using `npm install`, `npm run build`, and `npm run preview`, then open `http://127.0.0.1:8631/`. Credits for 3D models, sound samples, and OpenStreetMap data are in [CREDITS.md](CREDITS.md), and the standalone Blender building files are free in [UIU 3D Packs](https://github.com/mdanikhasan-me/UIU-3D-Packs).

<p align="center">
  Made by <a href="https://mdanikhasan.com">MD Anik Hasan</a>
</p>
