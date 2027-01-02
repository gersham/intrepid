// Positions are percentages of the longitudinal camera frame, bow to the left.
export const inspectionStations = tail => [
  {label:'Boarding', title:'A lift through the keel', x:6.6, y:70, photo:'descent', drawing:'lift', camera:'boarding',
   text:'The forward airlock travels 4.68 m between the crew deck and the ground. The car picks up the armoured shoe on its descent, then extends a small tread for the last step onto the apron.'},
  {label:'Medical', title:'A short transfer from the lift', x:12.2, y:46, photo:'medical', drawing:'clinic', camera:'med',
   text:'Turn to port at the top of the lift. The autodoctor parks its scan arch and twin instruments at the head of the cradle, leaving the aisle side free for a stretcher. The sample lab is directly across the passage.'},
  {label:'Quarters', title:'Three cabins and a spare', x:26, y:48, photo:'guestnight', drawing:'quarters-night', camera:'guest?bunks=1',
   text:'The captain and two crew each have a cabin with a wet room. Across the passage, the port office converts to sleeping quarters for two visitors. The desk stays put when the bunks swing down. Guests use the shared head beside the junction.'},
  {label:'Bridge', title:'Command below the armour', x:41, y:48, photo:'deck', drawing:'bridge', camera:'command', primary:true,
   text:'A 6.72 m display wraps around helm and operations. Their footwells sit 18 cm below the centre aisle, giving the captain a clear view from the raised seat aft. A hatch in the aisle leads down to a six-seat escape pod.'},
  {label:'Machinery', title:'A passage between the plants', x:57.5, y:47, photo:'grating', drawing:'machinery', camera:'grating',
   text:'Follow the grating between the two power plants to the jump drive. All three units run from keel to roof. On the weather deck, the incline begins just forward of the jump hatch, passes both reactor hatches and ends level with Bay A.'},
  {label:'Gear', title:'A foothold on broken rock', x:66.6, y:75, photo:'strut-fault', drawing:'gear', camera:'gearrock',
   text:'Each main shoe distributes the load through fifteen articulated blocks. The forward shoe has sixteen. A rocker follows the grade, and each block takes up a smaller change in height beneath it.'},
  {label:'Vehicle bay', title:'A direct route to the ground', x:78, y:62, photo:'hold', drawing:'vehicle-bay', camera:'hold?env=berth',
   text:'Take either stair down to the carrier. The Mule-IV rides to port, the Aegis-Wall to starboard, with a trail bike ahead of each. Both step straight through the columns. Four containers ride aft of them. Exchange both saddles for eight TEU alongside the carrier, or leave the vehicles ashore for 24 TEU.'},
  {label:'Tail', title:'Storage above the ramp', x:89.5, y:35, photo:'tailcut', drawing:'tankage', camera:'tailtanks',
   text:`The ramp swings down beneath a fixed overhang. Its trusses carry ${tail.count} tanks with a combined internal volume of ${tail.cells.reduce((v,c)=>v+c.volume,0).toFixed(3)} m³. The freight hoists run below them.`}
]
