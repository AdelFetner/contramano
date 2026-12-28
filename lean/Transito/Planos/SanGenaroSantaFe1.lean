import Transito.Mapa
import Transito.Casos.SanGenaroSantaFe1
/-! San Genaro, Santa Fe. Generado por generar_leyes.py. No editar a mano. -/
namespace Transito.Planos.SanGenaroSantaFe1

/-- Los tramos de la trampa, en decimetros desde su centro. -/
def zona : List Tramo := [⟨326, 399, 190, -226⟩, ⟨190, -226, 107, -604⟩, ⟨190, -226, -374, -104⟩, ⟨326, 399, -249, 535⟩]

/-- Las calles a menos de 200 m que no se unen con ninguna calle de la trampa. -/
def otras : List Tramo := [⟨1947, 1594, 1811, 912⟩, ⟨1811, 912, 1837, 864⟩, ⟨1837, 864, 2578, 683⟩, ⟨1552, 3045, 1269, 1732⟩, ⟨-569, 2144, -289, 3441⟩]

/-- Ninguna pasa a menos de 40 metros: no hay una salida que el plano se haya olvidado de unir. -/
theorem aislada : Aislada 400 zona otras := aislada_de_chequeo (by decide +kernel)

end Transito.Planos.SanGenaroSantaFe1
