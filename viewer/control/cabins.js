import ship from '../../ship.json' with { type: 'json' };

// Keep the two washroom views aligned with their narrow thresholds.
const { capt, guest, crew, crew2, wc } = ship.accommodation;
const view = (id, title, eye, target, fov, note) =>
  ({ id, title, group: 'Crew deck', mode: 'walk', eye, target, fov, note });

export const cabinPresets = [
  view('captain', 'Captain’s quarters', [-1.47, 1.49, capt.door + .47], [-4.11, 1.01, capt.door + .81], 66,
    'The captain’s sitting nook faces the door. A bookshelf separates it from the berth, with a writing desk aft.'),
  view('guest', 'Office / guest', [-1.82, 1.5, guest.door + .07], [-5.24, 1.1, guest.door - .68], 67,
    'Press U to lower both guest bunks from the outer wall. Guests use the shared shower and toilet across the spine.'),
  view('crew', 'Crew 01', [1.48, 1.5, crew.door + .27], [4.33, 1.06, crew.door - .33], 68,
    'The forward starboard cabin has a single berth. Turn toward the bow to enter its ensuite.'),
  view('crew2', 'Crew 02', [1.48, 1.5, crew2.door + .3], [4.82, 1.06, crew2.door - .31], 66,
    'The hull widens toward the second cabin, leaving room for a reading chair and a desk across from the berth.'),
  view('wash', 'Shared head', [.85, 1.48, wc.door], [2.92, 1.08, wc.door], 72,
    'The shared shower and toilet open onto the spine just before the cross passage.'),
  view('shower', 'Cabin ensuite', [1.77, 1.45, crew.ensuite[3] - .14], [1.62, 1.06, crew.fore + .38], 73,
    'The three crew cabins each have a shower and toilet. This one opens into Crew 01 on the starboard side.')
];
