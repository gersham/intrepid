import assert from 'node:assert/strict'

// Both the deck plans and the briefing describe these fixed SC-07 systems.
// Check the rules behind the copy, including during a briefing-only build.
export function flightRatings({jump,torch}) {
  assert.equal(jump.ratingC,1000)
  assert.equal(jump.usesFuel,false)
  assert.equal(jump.gravityWellExclusion,true)
  assert.equal(jump.preservesInertialVelocity,true)
  assert.deepEqual(jump.cutoff,{
    metric:'maxExternalRadialTidalGradient',thresholdPerSecondSquared:1e-11,
    inhibitAtOrAbove:true,checks:['entry','path','exit']
  })
  assert.equal(torch.sustainedG,10)
  assert.equal(torch.units,2)
  assert.equal(torch.thrustMNEach,100)
  assert.equal(torch.fullTankEndurance,'Days')
  assert.deepEqual(torch.burnProfile,{
    variableThrust:true,variableExhaustVelocity:true,ratingAppliesTo:'bothTorches',
    ratedMode:'emergency',enduranceMode:'cruise'
  })
  return {jumpRating:jump.ratingC.toLocaleString('en-US'),tidalLimit:'10⁻¹¹ s⁻²'}
}
