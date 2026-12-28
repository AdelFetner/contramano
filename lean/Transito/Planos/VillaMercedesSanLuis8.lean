import Transito.Mapa
import Transito.Casos.VillaMercedesSanLuis8
/-! Villa Mercedes, San Luis. Generado por generar_leyes.py. No editar a mano. -/
namespace Transito.Planos.VillaMercedesSanLuis8

/-- Los tramos de la trampa, en decimetros desde su centro. -/
def zona : List Tramo := [⟨0, 0, 0, 0⟩]

/-- Las calles a menos de 200 m que no se unen con ninguna calle de la trampa. -/
def otras : List Tramo := [⟨2076, -545, 1542, -417⟩, ⟨2407, 739, 1379, 993⟩, ⟨1379, 993, 1317, 1008⟩, ⟨1261, -1537, 1325, -1550⟩, ⟨1881, -1116, 1471, -1005⟩, ⟨1471, -1005, 1341, -1487⟩, ⟨687, -1392, 505, -2153⟩, ⟨1108, 233, 1185, 214⟩, ⟨1185, 214, 1821, 63⟩, ⟨1821, 63, 2114, -6⟩, ⟨687, -1392, 755, -1409⟩, ⟨755, -1409, 1261, -1537⟩, ⟨1821, 63, 1826, 116⟩, ⟨1826, 116, 1829, 147⟩, ⟨1829, 147, 1839, 230⟩, ⟨1839, 230, 1832, 286⟩, ⟨1832, 286, 1796, 330⟩, ⟨1796, 330, 1755, 338⟩, ⟨1755, 338, 1716, 313⟩, ⟨1716, 313, 1708, 263⟩, ⟨1708, 263, 1734, 237⟩, ⟨1734, 237, 1774, 197⟩, ⟨1774, 197, 1829, 147⟩]

/-- Ninguna pasa a menos de 40 metros: no hay una salida que el plano se haya olvidado de unir. -/
theorem aislada : Aislada 400 zona otras := aislada_de_chequeo (by decide +kernel)

end Transito.Planos.VillaMercedesSanLuis8
