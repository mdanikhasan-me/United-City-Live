# Credits

The [1975 Porsche 911 (930) Turbo](https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e) by Lionsharp Studios is used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The adapted model has simplified geometry, reworked materials, a custom SAWLPER plate and animated wheels. I removed the front fender antenna. Vehicle design by Porsche AG. The driving display uses Barlow Condensed SemiBold Italic by the Barlow Project Authors under the SIL Open Font License in `assets/Barlow-OFL.txt`.

The Porsche audio mix uses cropped, looped and pitch-adjusted CC0 samples. It combines recordings from several vehicles.

- [Racing car engine loops](https://opengameart.org/content/racing-car-engine-sound-loops) by domasx2, [gravel tires](https://freesound.org/s/251661/) and [wind](https://freesound.org/s/147777/) via the [CC0 asset mirror](https://github.com/yashimosh/border-run/blob/main/CREDITS.md).
- [Porsche 911](https://freesound.org/s/55727/) by mharo, [Porsche idle](https://freesound.org/s/113216/) by victormalloy, [stick shift](https://freesound.org/s/82807/) by Heigh-hoo, [turbo spool and release](https://freesound.org/s/659544/) by EwanPenman11.
- [Tire skid](https://freesound.org/s/271337/) by therisingorder and [impact](https://freesound.org/s/426021/) by HoBoTrails.
- Traffic effects use [car horn](https://freesound.org/s/66586/) by zerolagtime, [short horn](https://freesound.org/s/827215/) by Mihacappy, [honk](https://freesound.org/s/536804/) by egomassive, and [bicycle bell](https://freesound.org/s/81875/) by bsumusictech. These represent local vehicles in the simulation.

## Reference and attribution


The replacement roof in `src/roof.js` follows the two garden decks and service shafts in *United International University Sky View* (4–5 s and 13–14 s). The western solar banks, vent housings and entrance roof use Sabbir Films’ *Pov- UIU is your campus* (2.65–3 s), *UIU United International University* (4.4 s) and the [Centre for Energy Research aerial photograph](https://cer.uiu.ac.bd/about). Times UIU footage (5.4 s and 11.38 s) informed the surface joints, planters and service runs. The footage shows different installations over time. Dimensions, weathering and partially obscured details are visual estimates. The roof uses generated geometry and textures.

The curved lamp arms on Madani Avenue follow a street photograph supplied for this project. The roadside trees, canal gatherings and guitars use original procedural geometry. The student groups are fictional.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). This is an approximate visual reconstruction. The view is unsuitable for navigation, construction or surveying. The source includes the UIU model, AC bus and rickshaw data. Three.js r128 is included under the MIT license. Individual assets retain their original rights and licenses.

The [architect's entrance view](https://cubeinsidebd.com/united-international-university-campus/), [2019 field photo](https://commons.wikimedia.org/wiki/File:UIU_Campus.jpg), [UIU campus page](https://www.uiu.ac.bd/about-uiu/uiu-campus/) and [Courtside description](https://www.united.com.bd/our-concerns/chefs-table-courtside/) supplement the campus footage. The model follows the footage where it differs from the design image. Photos and video are excluded from this source archive.

## Local traffic and vehicles

The lane-change decision in `src/traffic.js` adapts the MOBIL incentive and follower safety calculation from [Ian Hogers’ traffic-microsim](https://github.com/SaintPepsi/traffic-microsim/blob/da22472eba96db1149d880094026cba2dc31f825/index.html). The [MIT license](assets/traffic-MIT.txt) is included in each HTML build. The lane paths, turn constraints, route assignment and rendering system belong to the existing project. I also studied the behavior examples in [Indian Traffic Road Simulator](https://github.com/Vedant2311/Indian-Traffic-Road-Simulator), [mixedTraffic](https://github.com/MTGermany/mixedTraffic) and [SUMO’s sublane model](https://sumo.dlr.de/docs/Simulation/SublaneModel.html).

The new vehicle bodies use the project's mesh and texture helpers. [Coverage of the 2026 BARVIDA show in Dhaka](https://www.thedailystar.net/business/economy/news/used-car-expo-returns-after-decade-seeks-revive-demand-4316671) informed the passenger vehicle selection. I used a mix of compact hybrids, crossovers, people carriers and vans for the game. The proportions reflect the game’s lane and parking limits. Vehicle counts are simulated. The plate numbers are generated for the scene.

Photographs and listings used as shape and finish references include [Axio and Fielder front](https://www.bdstall.com/details/toyota-corolla-axio-fielder-2020-143726/), [Aqua hatchback](https://www.carbarn.com.bd/vehicles/2022-toyota-aqua-6773), [Corolla Cross](https://www.bdstall.com/details/toyota-corolla-cross-1800cc-2022-160291/), [Noah](https://www.fairautomobiles.com.bd/product-view/PRD000000000297/toyota-noah-2022%28s%29), [Hiace](https://www.garirbazar.com/en/ads/ad-toyota-hiace-dhaka-dhaka-5589), [Ace load bed](https://www.garirbazar.com/en/ads/ad-tata-ace-ex2-dhaka-dhaka-74526), [LPT cab](https://www.tatamotors.com.bd/light-commercial-vehicles/lpt-407), [Dhaka CNG](https://thefinancialexpress.com.bd/national/96pc-of-cng-run-3-wheelers-in-capital-ply-on-contract-1520792760), [Battery rickshaws](https://www.tbsnews.net/bangladesh/bangla-tesla-owners-and-their-quest-liberty-labour-864976), [City bus](https://www.ajkerpatrika.com/bangladesh/dhaka/ajppzpg0woebp), [BRTC double decker](https://www.jagonews24.com/national/news/727044), [Campus shuttle](https://www.localguidesconnect.com/t/bdlgs-one-two-third-meet-up-ct19-experience-sharing-meet-up-2019/267321). The two owner-supplied bus references guide the silver and orange shuttles. The side graphics, marks and window treatments were drawn for this project. The owner's street photos guide the maroon Honda CR-V, interlocking paving on UIU Road, palm planting and CNG details. [UIU’s transport notice](https://www.uiu.ac.bd/notice/student-transportation-service-registration-summer-2026/) describes the service. The new geometry is an approximation. No reference photos are embedded in the fleet textures.


## Street and fleet update

The original passenger car references included the [Corolla Axio and Fielder](https://global.toyota/en/album/images/22999517/), [Aqua](https://toyota.jp/pages/contents/manabupark/pdf/stayhome_coloring_66.pdf), [Corolla Cross](https://global.toyota/en/mobility/toyota-brand/toyota-design/corollacross/), [Noah](https://global.toyota/en/detail/430971), Hiace and [Honda CR-V](https://hondanews.com/en-US/releases/2017-honda-cr-v-body-exterior). Names identify the design references. The models are original, simplified geometry for this simulation.

[Dhaka vehicle listings](https://bikroy.com/dhaka/cars/white) and the [Axalta automotive colour report](https://www.axalta.com/content/dam/New%20Axalta%20Corporate%20Website/Public/Documents/US/axalta-global-automotive-color-popularity_2025.pdf) informed the palette. The simulator deliberately gives blue, maroon and other saturated finishes more space. The mix does not estimate market shares.

The 16 street photographs and two coach references remain local. A second review sampled nine local videos, including all four clips identified in the preceding build log. The mosque aerial view and the university field views helped establish the change in surface at Madani Avenue. No personal reference images or video frames are bundled.

The Madani Avenue displays use screenshots of the owner's projects from [Work](https://mdanikhasan.com/work/) and [Lab](https://mdanikhasan.com/lab/). The twelve previews share one bundled texture. The first-floor layout and lift lobbies use [Cubeinside's UIU project](https://cubeinsidebd.com/united-international-university-campus/) and the owner's corrections as visual references. Model distances are approximate.


## Dhaka vehicles and motorcycle preview

Traffic uses 78 models with 150 finishes, including 36 motorcycle models. The player bike and rider are adapted from the owner's KTM and Midnight Rider models. Their meshes are separate from the traffic pack.

The KTM 1290 Super Duke R uses three recordings by Dramatic Cat (© 2021) from the [Sonniss GDC 2021–2023 collection](https://gamesounds.xyz/?dir=Sonniss.com%20-%20GDC%202021-2023%20-%20Game%20Audio%20Bundle/Dramatic%20Cat%20-%20KTM%201290%20Super%20Duke%20R%20-%202016%20V-twin%201301cc). The [Sonniss GDC bundle license](https://gamesounds.xyz/Sonniss.com%20-%20GDC%202021-2023%20-%20Game%20Audio%20Bundle/License.pdf) covers these sounds separately from the CC0 effects.

The exterior takes provide the starter, idle and launch. The onboard engine microphone supplies acceleration, steady throttle and engine braking. RPM is estimated from harmonic spacing. To regenerate the edited bank, run `python scripts/duke-bank.py <folder-with-the-three-original-wavs>` with NumPy and SciPy installed.

## United City landmarks and drive selection

The exterior studies use the owner's street and aerial references, [United House](https://www.tbsnews.net/features/habitat/united-house-living-and-working-inside-nature-421238) and [Chef’s Table Courtside](https://unitedrealestatebd.com/project/chefs-table-courtside/). The building heights, setbacks, channel widths and kart entrance alignment are estimates.

The loading screen, garage and starting point scenes were rendered in this game. The menus use Montserrat and the title uses Permanent Marker. The KTM display uses Barlow Condensed. The transparent vehicle previews were rendered from the same Porsche and KTM models used in the game. Their license texts are included in the standalone page and in the assets folder.
