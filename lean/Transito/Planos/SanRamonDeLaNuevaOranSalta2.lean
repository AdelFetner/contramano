import Transito.Mapa
import Transito.Casos.SanRamonDeLaNuevaOranSalta2
/-! San Ramón de la Nueva Orán, Salta. Generado por generar_leyes.py. No editar a mano. -/
namespace Transito.Planos.SanRamonDeLaNuevaOranSalta2

/-- Los tramos de la trampa, en decimetros desde su centro. -/
def zona : List Tramo := [⟨-85, 627, 237, 475⟩, ⟨237, 475, 287, 440⟩, ⟨287, 440, 331, 368⟩, ⟨331, 368, 221, -143⟩, ⟨221, -143, -3, -601⟩, ⟨-3, -601, -246, -995⟩]

/-- Las calles a menos de 200 m que no se unen con ninguna calle de la trampa. -/
def otras : List Tramo := []

/-- Ninguna pasa a menos de 40 metros: no hay una salida que el plano se haya olvidado de unir. -/
theorem aislada : Aislada 400 zona otras := aislada_de_chequeo (by decide +kernel)

end Transito.Planos.SanRamonDeLaNuevaOranSalta2
