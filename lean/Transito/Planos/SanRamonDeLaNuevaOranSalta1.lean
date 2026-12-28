import Transito.Mapa
import Transito.Casos.SanRamonDeLaNuevaOranSalta1
/-! San Ramón de la Nueva Orán, Salta. Generado por generar_leyes.py. No editar a mano. -/
namespace Transito.Planos.SanRamonDeLaNuevaOranSalta1

/-- Los tramos de la trampa, en decimetros desde su centro. -/
def zona : List Tramo := [⟨-625, -423, 571, -652⟩, ⟨571, -652, 634, -633⟩, ⟨-625, -423, -462, 317⟩, ⟨634, -633, 671, -585⟩, ⟨671, -585, 830, 66⟩, ⟨-462, 317, 158, 226⟩, ⟨158, 226, 784, 107⟩, ⟨784, 107, 830, 66⟩, ⟨-462, 317, -377, 673⟩]

/-- Las calles a menos de 200 m que no se unen con ninguna calle de la trampa. -/
def otras : List Tramo := [⟨-1971, 1290, -3513, 1586⟩, ⟨-1534, 2720, 1265, 2178⟩, ⟨-3095, 2261, -1549, 1913⟩]

/-- Ninguna pasa a menos de 40 metros: no hay una salida que el plano se haya olvidado de unir. -/
theorem aislada : Aislada 400 zona otras := aislada_de_chequeo (by decide +kernel)

end Transito.Planos.SanRamonDeLaNuevaOranSalta1
