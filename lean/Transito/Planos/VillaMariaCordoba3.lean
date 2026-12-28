import Transito.Mapa
import Transito.Casos.VillaMariaCordoba3
/-! Villa María, Córdoba. Generado por generar_leyes.py. No editar a mano. -/
namespace Transito.Planos.VillaMariaCordoba3

/-- Los tramos de la trampa, en decimetros desde su centro. -/
def zona : List Tramo := [⟨0, 0, 0, 0⟩]

/-- Las calles a menos de 200 m que no se unen con ninguna calle de la trampa. -/
def otras : List Tramo := [⟨-396, 2229, 191, 1851⟩, ⟨191, 1851, 265, 1803⟩, ⟨265, 1803, 671, 1548⟩, ⟨671, 1548, 1703, 897⟩, ⟨1062, 533, 668, -124⟩, ⟨668, -124, 156, -991⟩, ⟨1703, 897, 1960, 1091⟩, ⟨2350, 481, 1703, 897⟩, ⟨226, 1720, 265, 1803⟩, ⟨84, 1500, 226, 1720⟩, ⟨870, -1426, 156, -991⟩, ⟨504, -2050, 643, -1816⟩, ⟨643, -1816, 870, -1426⟩, ⟨870, -1426, 1346, -642⟩, ⟨668, -124, 1346, -642⟩, ⟨1346, -642, 1958, -1102⟩, ⟨-2021, 185, -1965, 245⟩, ⟨-1965, 245, -1926, 317⟩, ⟨-1926, 317, -1906, 397⟩, ⟨-1906, 397, -1907, 479⟩, ⟨-1907, 479, -1929, 558⟩, ⟨84, 1500, -59, 1315⟩, ⟨156, -991, -72, -1369⟩, ⟨-72, -1369, -560, -2189⟩, ⟨1269, 2019, 671, 1548⟩]

/-- Ninguna pasa a menos de 40 metros: no hay una salida que el plano se haya olvidado de unir. -/
theorem aislada : Aislada 400 zona otras := aislada_de_chequeo (by decide +kernel)

end Transito.Planos.VillaMariaCordoba3
