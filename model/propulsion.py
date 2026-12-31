"""Ideal, power-limited torch performance for the current fitted register.

Run "python3 model/propulsion.py" to reproduce FLIGHT.md. Masses are kg,
power is W and thrust is N throughout. No assumptions about safe landing mass.
"""
from dataclasses import dataclass
import math
from stations import SHIP
from tankage import register, contents, PACKING

G = 9.80665
TORCH = SHIP['systems']['torch']
REF = TORCH['reference']
DRY = REF['dryTonnes'] * 1000.
MAX_FORCE = TORCH['thrustMNEach'] * TORCH['units'] * 1.e6
LIMIT = TORCH['sustainedG'] * G
JET_POWER = REF['plantsTW'] * 1.e12 * REF['jetEfficiency']


@dataclass(frozen=True)
class Load:
    propellant: float
    other: float = 0.

    @property
    def initial(self):
        return DRY + self.other + self.propellant

    def acceleration(self):
        return min(MAX_FORCE/self.initial, LIMIT)/G

    def burn(self, command_g, reserve=0.):
        """Seconds at the requested acceleration, limited by both torches.

        Above crossover mass, burn at fixed force (constant mass flow).
        Below crossover, hold acceleration by reducing force as mass falls.
        Reserve is a fraction of propellant only. Neither crew water nor
        payload is consumable here.
        """
        if not (command_g > 0 and 0 <= reserve <= 1 and self.other >= 0 and self.propellant >= 0):
            raise ValueError('Invalid command, load or reserve')
        acceleration = min(command_g*G, LIMIT)
        initial = self.initial
        final = DRY + self.other + reserve*self.propellant
        transition = max(final,min(initial,MAX_FORCE/acceleration))
        constant_force = (initial-transition)*2*JET_POWER/MAX_FORCE**2
        regulated = 2*JET_POWER*(1/final-1/transition)/acceleration**2
        return constant_force,regulated


def loads():
    cells = register()['cells']
    stock = [c for c in cells if c['kind']=='combined']
    crew = math.fsum(c['massKg'] for c in cells if c['kind']=='fresh')
    fuel = math.fsum(c['massKg'] for c in stock)
    illustrative = contents(math.fsum(c['volume'] for c in stock),fraction=1/(1+PACKING))
    return Load(fuel), Load(fuel,crew), Load(illustrative['massKg'])


def report():
    ref,wet,upper=loads()
    print(f'{MAX_FORCE/1.e6:g} MN combined, {LIMIT/G:g} g limit, {JET_POWER/1.e12:g} TW jet power.')
    for name,case in [('Reference',ref),('With crew water',wet),('Packing example only',upper)]:
        print(f'{name:22}{case.initial/1000:10,.3f} t at {case.acceleration():.4f} g')
    print(f'Maximum initial flow {MAX_FORCE**2/(2*JET_POWER):,.2f} kg/s.')
    print(f'Reaches {LIMIT/G:g} g at {MAX_FORCE/LIMIT/1000:,.3f} t after {ref.burn(LIMIT/G)[0]:.2f} s.')
    for g in (.5,.75,1,2,10):
        full=sum(ref.burn(g))
        reserve=sum(ref.burn(g,REF['reserve']))
        print(f'{g:6g} g   {full/3600:9.4f} h to empty   {reserve/3600:9.4f} h with {REF["reserve"]:.0%} in reserve')


if __name__ == '__main__':
    report()
