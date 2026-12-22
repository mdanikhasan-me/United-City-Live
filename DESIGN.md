# United City controls

## Map and driving

Keep the central road clear. On phones, the minimap sits above the right thumb, with pause and the rear mirror on the opposite side. The steering bar accepts a continuous drag. The tall accelerator, short brake and skid control have independent touch targets. Releasing or cancelling a touch or rotating the phone clears the corresponding input.

The two map sticks move independently. The destination list hides the sticks on touch devices. A search for Madani Day returns the same lens and position used in the original campus still at a 2:1 viewport.

## Screens and motion

Use scenes captured inside the game for the opening screen and both selections. The evening shot of Madani Avenue carries the title. The two vehicles and two gates each have a full-size view. Keep the rider's helmet, both wheels and the gate lettering clear of the controls.

Use Montserrat for the menus and model names. Keep Permanent Marker for the wordmark and Barlow Condensed for the KTM instrument display. Embed all three for offline play. Keep the model name, both vehicle choices and both gates on single lines. The credits belong in the controls guide.

Hover, tap, keyboard focus or a swipe changes the preview. Continue and Drive confirm the current preview. Enter confirms the focused choice. Back and Escape return from the gate list to the selected vehicle. Closing the garage returns to the map. Reduced motion skips the crossfade.

## Review

After a build, run `npm run test:views` to check the camera, canal, tree instances, steering, rotation and return in WebGL 2 and 1. Run `node tests/pads.cjs` for simultaneous presses, cancel and reset. Check the hosted and standalone builds and both direct entries, `?ride=car` and `?ride=bike`.
