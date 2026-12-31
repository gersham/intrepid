"""SC-07 energy, reactant and reaction-mass ledger for the fitted register.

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
POWER = SHIP['systems']['power']
JUMP = SHIP['systems']['jump']
C = 299792458.
BUS = POWER['plants'] * POWER['maxGWEach'] * 1.e9
TORCH_DRAW = REF['drawGW'] * 1.e9
JET_INPUT = TORCH_DRAW * REF['jetEfficiency']
# Only the torch circuit sees the plasma field. Plants supply the measured
# draw and any concurrent services, up to the installed electrical limit.
JET_POWER = JET_INPUT * REF['thrustGain']
# Remainders cannot annihilate without a matching mass of the other feed.
CAPACITY = min(POWER['antimatterKg'], POWER['matterKg'])
PEAK = SHIP['systems']['peakAllocation']
assert TORCH_DRAW + (PEAK['defenceGW']+PEAK['servicesGW'])*1.e9 == BUS


def reactant_kg(seconds, watts, reserve=0.):
    """Load of EACH reactant. The target reserve is a fraction of the load."""
    if not (0 <= seconds < math.inf and 0 <= watts <= BUS and 0 <= reserve < 1):
        raise ValueError('Invalid duration, bus power or reactant reserve')
    return watts * seconds / (2 * C**2 * POWER['conversion'] * (1 - reserve))


def jump(days=30., reserve=0., services_gw=0.):
    """Light-years covered and kilograms to load per reactant."""
    if services_gw < 0:
        raise ValueError('Service power cannot be negative')
    load = reactant_kg(days * 86400., (JUMP['drawGW'] + services_gw) * 1.e9, reserve)
    return days * JUMP['ratingC'] / 365.25, load


def jump_range(reserve=0., services_gw=0., used_kg=0.):
    available = remaining_feed(reserve, used_kg)
    daily = jump(1., services_gw=services_gw)[1]
    days = available/daily
    return days, days*JUMP['ratingC']/365.25


def remaining_feed(reserve, used_kg):
    if not (0 <= reserve <= 1 and 0 <= used_kg <= CAPACITY):
        raise ValueError('Invalid reserve or prior consumption')
    return max(0., CAPACITY*(1-reserve)-used_kg)


def leg(distance_km, seconds, coast=0.):
    """Equal accelerating and braking arcs separated by a constant-speed coast."""
    if not (distance_km > 0 and 0 <= coast < seconds):
        raise ValueError('Invalid leg')
    firing = (seconds - coast) / 2
    return distance_km * 1000 / (firing * (firing + coast)), 2 * firing


@dataclass(frozen=True)
class Load:
    propellant: float
    other: float = 0.

    @property
    def initial(self):
        return DRY + self.other + self.propellant

    def acceleration(self):
        return min(MAX_FORCE/self.initial, LIMIT)/G

    def remaining(self, acceleration, seconds):
        """Reaction mass remaining after a constant-acceleration mission leg."""
        if not (0 < acceleration <= self.acceleration() * G and 0 <= seconds < math.inf):
            raise ValueError('Requested acceleration or time outside the load envelope')
        final = 1 / (1/self.initial + acceleration**2 * seconds / (2*JET_POWER))
        if self.initial-final > self.propellant+.00001:
            raise ValueError('Insufficient reaction mass for this leg')
        return max(0.,final-DRY-self.other)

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


    def endurance(self, command_g, reserve=0., *, used_kg=0., feed_reserve=None, services_gw=0., balance=False):
        """Seconds attainable and torch watts using both inventories.

        A constant torch draw fraction k multiplies the reaction-mass
        limit by k at fixed thrust. Services stay constant. The optional
        balanced point solves k*(k + service fraction) = energy/stock.
        """
        if not 0 <= services_gw <= (BUS-TORCH_DRAW)/1e9:
            raise ValueError('Auxiliary loads exceed the remaining bus capacity')
        stock = sum(self.burn(command_g, reserve))
        available = remaining_feed(reserve if feed_reserve is None else feed_reserve, used_kg)
        if not available or not stock:
            return 0., 0.
        seconds = available/reactant_kg(1., TORCH_DRAW)
        aux = services_gw*1e9/TORCH_DRAW
        k = min(1., math.sqrt(seconds/stock + (aux/2)**2) - aux/2) if balance else 1.
        return min(k*stock, seconds/(k+aux)), TORCH_DRAW*k


def loads():
    cells = register()['cells']
    stock = [c for c in cells if c['kind']=='combined']
    crew = math.fsum(c['massKg'] for c in cells if c['kind']=='fresh')
    fuel = math.fsum(c['massKg'] for c in stock)
    illustrative = contents(math.fsum(c['volume'] for c in stock),fraction=1/(1+PACKING))
    return Load(fuel), Load(fuel,crew), Load(illustrative['massKg'])


def report():
    ref,wet,upper=loads()
    print(f"Bus {BUS/1e12:g} TW, torches {TORCH_DRAW/1e9:g} GW, jets {JET_INPUT/1e12:g} TW × {REF['thrustGain']} = {JET_POWER/1e12:g} TW effective.")
    print(f'{MAX_FORCE/1.e6:g} MN combined, {LIMIT/G:g} g limit, {reactant_kg(3600.,BUS)*1000:.3f} g/h each at full bus, {reactant_kg(3600.,TORCH_DRAW)*1000:.3f} g/h each for the torches.')
    print(f"Peak order (GW): {REF['drawGW']} torch / {PEAK['defenceGW']} shields and weapons / {PEAK['servicesGW']} services.")
    ly,used=jump()
    print(f"30 d at {JUMP['ratingC']:,} c · {ly:.2f} ly · {used:.6f} kg consumed per reactant, load {jump(reserve=REF['reserve'])[1]:.6f} kg each with reserve.")
    days=JUMP['nominalDays']
    ly,used=jump(days)
    print(f'{CAPACITY:g} kg each. {days} d · {ly:.2f} ly · {used:.6f} kg each used, {CAPACITY-used:.6f} kg left ({1-used/CAPACITY:.2%}).')
    for reserve in (0.,REF['reserve']):
        duration,ly=jump_range(reserve)
        print(f'{reserve:.0%} feed reserve · {duration:.3f} d · {ly:.2f} ly · {remaining_feed(reserve,0.)/reactant_kg(3600.,BUS):.3f} h at full bus, {remaining_feed(reserve,0.)/reactant_kg(3600.,TORCH_DRAW):.3f} h torches alone.')
    for name,case in [('Reference',ref),('With crew water',wet),('Packing example only',upper)]:
        print(f'{name:22}{case.initial/1000:10,.3f} t at {case.acceleration():.4f} g')
    print(f'Maximum initial flow {MAX_FORCE**2/(2*JET_POWER):,.2f} kg/s.')
    print(f'Reaches {LIMIT/G:g} g at {MAX_FORCE/LIMIT/1000:,.3f} t after {ref.burn(LIMIT/G)[0]:.2f} s.')
    for g in (.5,.75,1,2,10):
        full=sum(ref.burn(g))
        limited=ref.endurance(g)[0]
        order=ref.endurance(g,REF['reserve'])[0]
        best,power=ref.endurance(g,balance=True)
        print(f'{g:6g} g   {full/3600:9.4f} h mass only, {limited/3600:9.4f} h rated torch, {order/3600:9.4f} h to both reserves, {reactant_kg(limited,TORCH_DRAW):.6f} kg each, balanced {best/3600:.4f} h at {power/1e12:.6f} TW')
    print(f'1 g rated torch after {days} days · {ref.endurance(1,used_kg=used)[0]/3600:.3f} h without reserve.')
    for name,distance,time,coast,count in [('Lunar return',384400.,9000.,120.,2),('Mars',138.e6,4*86400.,0.,1)]:
        a,duration=leg(distance,time,coast)
        remaining=ref.remaining(a,duration*count)
        print(f'{name} · {a/G:.4f} g, {remaining/ref.propellant:.2%} left, {reactant_kg(duration*count,TORCH_DRAW)*1000:.2f} g of each reactant.')


if __name__ == '__main__':
    report()
