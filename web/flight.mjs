import assert from 'node:assert/strict'

// Both the deck plans and the briefing describe these fixed SC-07 systems.
// Check the rules behind the copy, including during a briefing-only build.
export function flightRatings({jump,torch,power,peakAllocation}) {
  assert.equal(jump.ratingC,450)
  assert.equal(jump.usesFuel,false) // No dedicated fuel is fed to the jump drive
  assert.equal(jump.usesTorchPropellant,false)
  assert.equal(jump.drawGW,100)
  assert.equal(jump.nominalDays,90)
  assert.deepEqual(power,{plants:2,maxGWEach:450,conversion:.99999999,fuel:'Synthetic diamond',rodKgEach:5.2})
  assert.equal(torch.powerPlantType,'Field-induced matter conversion')
  const daily=jump.drawGW*1e9*86400/(power.conversion*299792458**2)
  const supply=power.rodKgEach*power.plants
  assert.ok(Math.abs(supply-jump.nominalDays*daily-1.74803308)<1e-7)
  assert.ok(torch.reference.drawGW+peakAllocation.servicesGW<=power.maxGWEach)
  assert.equal(power.plants*power.maxGWEach,torch.reference.plantsTW*1000)
  assert.equal(torch.reference.jetEfficiency,.8)
  assert.equal(torch.reference.thrustGain,100)
  assert.equal(torch.reference.drawGW,360)
  assert.equal(torch.reference.drawGW*torch.reference.jetEfficiency*torch.reference.thrustGain,28_800)
  assert.equal(power.plants*power.maxGWEach-torch.reference.drawGW,540)
  assert.equal(peakAllocation.defenceGW+peakAllocation.servicesGW,540)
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
