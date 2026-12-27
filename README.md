# KNIT Sultanpur: Campus Open World

Walk, drive and take jobs on the KNIT Sultanpur campus in the browser, in third or first person. Built with three.js.

**Live:** https://abhaysoft-inc.github.io/knit-csa-walkabout/

What's in it:
- KNIT main gate, KNIT Rd and the Main Crossing
- CSA and academic blocks, the inside of the CSA hall (walk in through the front gate), and the main academic building behind them
- Administrative Block, Alumni Park, sports ground and guest house
- Aryabhatta, Bhabha, Gargi, Kalam, Khosla, Maitreyi, Raman, Ramanujan and VS (Vikram Sarabhai) hostels, with the road loop that leads to Gargi
- Jobs that pay: tiffin run, late for class, a lap of the campus, lifts for students
- Money, five cars to buy, traffic, guards who come after you, 20 hidden glasses of chai, a clock with day and night, GPS and a saved game (kept only in your browser)
- Students who roam the campus. You can fight anyone: they fall, others stop to watch and the guards come. Some dodge punches, jump away from cars or outrun you. A pistol, a bat and four other weapons lie round the campus (white signs on the map); people only run from a distance when they see the gun or hear it. If the guards catch you, they keep your weapons. All characters are made up
- Trees and bushes where the satellite view shows them

The buildings were modelled in Blender from Street View and satellite views and exported to `knit-csa.glb`. Sizes, heights and unseen sides are estimates.

## Controls
- **W A S D** walk or drive, **Mouse** look, **Shift** run, **Space** jump, or brake in a car
- **E** start a job, get in or out of a car, snatch one from traffic, call your own
- **M** or **Esc** map and menu: GPS, fast travel, jobs, garage, settings
- **F** garage, **H** horn, **X** sound, **K** quit the job
- **C** third or first person, **Scroll** camera distance
- **Click** or **J** punch, hit or shoot, **Q** take out or hide the weapon, **Z** change it
- **N** switch day and night, **P** graphics: Auto, High, Medium or Potato. Potato is for slow PCs: no shadows, shorter view, simpler light. Auto picks a level and lowers it if the game runs slowly. `?gfx=potato` in the address starts in Potato
- Phones: left pad to walk or drive, drag on the right side to look, buttons for the car and the view

Road layout: © OpenStreetMap contributors (ODbL).

## People and weapons
- People and their movements: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT licence, Copyright (c) Microsoft Corporation. Simplified, with smaller textures
- Pistol (Mateusz Sadek), sledgehammer (Dylan Guzman), crowbar (Alexander Otterbeck) and pipe wrench (Will Evarts): [Poly Haven](https://polyhaven.com), CC0
- [Brick](https://sketchfab.com/3d-models/53cb75998a984454bedfa05fed23020b) by Jane_korbut and [Cricket Bat(Sports)](https://sketchfab.com/3d-models/d2d8e37424cb433a8f16c7f51ac5765f) by Rohit Pawar: Sketchfab, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Simplified and recoloured

## Car models
All five are from Sketchfab under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They were changed for this site: hidden parts removed, some parts simplified, wheels separated, sizes adjusted and colours made changeable.
- [Mazda RX-7 FD](https://sketchfab.com/3d-models/mazda-rx-7-fd-d35ff630df614771b82e7b2f59035b1e) by Lexyc16
- [Jaguar XJ220 1991](https://sketchfab.com/3d-models/jaguar-xj220-1991-d99bb7b0fc0e4e3c9553246679dd067f) by Comrade1280
- [Jeep Rubicon](https://sketchfab.com/3d-models/jeep-rubicon-178f22467bae4c729bdcc15dbc7e445d) by Armawiz
- [Kia Sportage (SL 2011-2014)](https://sketchfab.com/3d-models/kia-sportage-sl-2011-2014-f15205a444fb42f7a2ebf6765a36026a) by farhad.Guli
- [Mercedes S-class](https://sketchfab.com/3d-models/mercedes-s-class-8095e37cc664438d9e0995481280da97) by SipanBareyan

All sounds are generated in the browser. Car names belong to their owners; this student project is not connected to them.

## Files
`index.html` holds the walk itself. `cast.js`, `people.js` and `world.js` add the people, traffic and jobs; `people.bin`, `arms.bin` and `people/` hold the characters and weapons; `hall.js` and `hall.bin` only near the CSA, and each car in `cars/` only when it is needed.
