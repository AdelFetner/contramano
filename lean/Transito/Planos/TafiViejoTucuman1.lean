import Transito.Mapa
import Transito.Casos.TafiViejoTucuman1
/-! Tafí Viejo, Tucumán. Generado por generar_leyes.py. No editar a mano. -/
namespace Transito.Planos.TafiViejoTucuman1

/-- Los tramos de la trampa, en decimetros desde su centro. -/
def zona : List Tramo := [⟨0, 0, 0, 0⟩]

/-- Las calles a menos de 200 m que no se unen con ninguna calle de la trampa. -/
def otras : List Tramo := [⟨-29, 1428, 218, 2674⟩, ⟨-677, -1405, -1745, -1216⟩, ⟨-15, -2460, 129, -1909⟩, ⟨257, -1385, 331, -1057⟩, ⟨331, -1057, 410, -704⟩, ⟨410, -704, 735, 393⟩, ⟨735, 393, 758, 579⟩, ⟨758, 579, 778, 833⟩, ⟨778, 833, 813, 979⟩, ⟨813, 979, 866, 1109⟩, ⟨866, 1109, 1068, 1527⟩, ⟨1068, 1527, 2006, 3985⟩, ⟨403, 1339, -29, 1428⟩, ⟨-29, 1428, -1191, 1669⟩, ⟨331, -1057, 1380, -1322⟩, ⟨1380, -1322, 1218, -1997⟩]

/-- Ninguna pasa a menos de 40 metros: no hay una salida que el plano se haya olvidado de unir. -/
theorem aislada : Aislada 400 zona otras := aislada_de_chequeo (by decide +kernel)

end Transito.Planos.TafiViejoTucuman1
