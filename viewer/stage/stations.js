import design from '../../ship.json' with { type: 'json' };

// The exported vertices, hinge pivots and light manifest are already in
// world metres. Use the same reference planes for the viewer-only effects.
export { design };
export const rampStation = design.stations.at(-1);
export const rampToe = rampStation + Math.sqrt(design.ramp[1] ** 2 - (design.bayElevation - design.groundElevation) ** 2);
export const nozzleStation = design.engine.throat + design.engine.nozzle;
// Freight doors clear the inboard lip. The outboard edge stays on its spar.
export const nozzleOffset = design.engine.offset + design.engine.exitInset / 2;
export const nozzleWidth = design.engine.exitWidth - design.engine.exitInset;
export const hullCentre = (design.hullHalfWidths.at(-1)[0] - design.bow.projection) / 2;

// Generate decimal literals even for whole-metre stations in GLSL.
export const metres = n => n.toFixed(4);
