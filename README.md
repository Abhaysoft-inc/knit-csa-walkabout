# KNIT CSA Walkabout

Walk or drive around part of the KNIT Sultanpur campus in the browser, in third or first person. Built with three.js.

**Live:** https://abhaysoft-inc.github.io/knit-csa-walkabout/

What's in it:
- KNIT main gate, KNIT Rd and the Effulgence Chauraha crossroads
- CSA and academic blocks, the inside of the CSA hall (walk in through the front gate), and the main academic building behind them
- Administrative Block, Alumni Park, sports ground and guest house
- Aryabhatta, Bhabha, Gargi, Kalam, Khosla, Maitreyi, Raman, Ramanujan and VS (Vikram Sarabhai) hostels, with the road loop that leads to Gargi
- Students who roam the campus, and a mission: smash HOD's parked car without getting caught (all characters are made up)
- Trees and bushes where the satellite view shows them

The buildings were modelled in Blender from Street View and satellite views and exported to `knit-csa.glb`. Sizes, heights and unseen sides are estimates.

## Controls
- **W A S D** walk, **Mouse** look, **Shift** run, **Space** jump
- **E** call the car, get in, get out. Drive with W A S D, brake with Space
- **F** garage: pick one of five cars and its colour. **H** horn, **X** sound on / off
- **C** third / first person, **Scroll** camera distance
- **T** or the Mission button: start the mission. **Click** or **J** hit, **Q** hide or take out the weapon, **Z** change weapon
- **0 to 9** and the menu at the top right: jump to a place
- **N** day / night, **M** minimap
- **P** or the Graphics button: Auto, High, Medium or Potato. Potato is for slow PCs: no shadows, shorter view, simpler light. Auto picks a level and lowers it if the game runs slowly. `?gfx=potato` in the address starts in Potato
- Phones: left pad to walk or drive, drag on the right side to look, buttons for the car and the view

Road layout: © OpenStreetMap contributors (ODbL).

## Car models
All five are from Sketchfab under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They were changed for this site: hidden parts removed, some parts simplified, wheels separated, sizes adjusted and colours made changeable.
- [Mazda RX-7 FD](https://sketchfab.com/3d-models/mazda-rx-7-fd-d35ff630df614771b82e7b2f59035b1e) by Lexyc16
- [Jaguar XJ220 1991](https://sketchfab.com/3d-models/jaguar-xj220-1991-d99bb7b0fc0e4e3c9553246679dd067f) by Comrade1280
- [Jeep Rubicon](https://sketchfab.com/3d-models/jeep-rubicon-178f22467bae4c729bdcc15dbc7e445d) by Armawiz
- [Kia Sportage (SL 2011-2014)](https://sketchfab.com/3d-models/kia-sportage-sl-2011-2014-f15205a444fb42f7a2ebf6765a36026a) by farhad.Guli
- [Mercedes S-class](https://sketchfab.com/3d-models/mercedes-s-class-8095e37cc664438d9e0995481280da97) by SipanBareyan

All sounds are generated in the browser. Car names belong to their owners; this student project is not connected to them.

## Files
`index.html` holds the walk itself. `people.js` loads after the walk starts, `hall.js` and `hall.bin` only near the CSA, `mission.js` only when the mission is started, and each car in `cars/` only when it is needed.
