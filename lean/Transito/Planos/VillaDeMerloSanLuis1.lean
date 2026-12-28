import Transito.Mapa
import Transito.Casos.VillaDeMerloSanLuis1
/-! Villa de Merlo, San Luis. Generado por generar_leyes.py. No editar a mano. -/
namespace Transito.Planos.VillaDeMerloSanLuis1

/-- Los tramos de la trampa, en decimetros desde su centro. -/
def zona : List Tramo := [⟨0, 0, 0, 0⟩]

/-- Las calles a menos de 200 m que no se unen con ninguna calle de la trampa. -/
def otras : List Tramo := [⟨1483, -596, 1382, -1816⟩, ⟨-972, 2760, -941, 1622⟩, ⟨429, 2883, 456, 1544⟩, ⟨761, 1534, 711, 590⟩, ⟨1711, -612, 1748, 103⟩, ⟨1748, 103, 1751, 159⟩, ⟨1751, 159, 1820, 1494⟩, ⟨-941, 1622, -909, 92⟩, ⟨-909, 92, -945, 24⟩, ⟨-945, 24, -1110, -83⟩, ⟨-1110, -83, -1240, -152⟩, ⟨-1240, -152, -1271, -207⟩, ⟨-1271, -207, -1314, -484⟩, ⟨-1314, -484, -1419, -1488⟩, ⟨1820, 1494, 761, 1534⟩, ⟨761, 1534, 456, 1544⟩, ⟨456, 1544, -941, 1622⟩, ⟨-941, 1622, -2036, 1608⟩]

/-- Ninguna pasa a menos de 40 metros: no hay una salida que el plano se haya olvidado de unir. -/
theorem aislada : Aislada 400 zona otras := aislada_de_chequeo (by decide +kernel)

end Transito.Planos.VillaDeMerloSanLuis1
