import Transito.Mapa
/-!
# Por qué la trampa de la Comuna 10 no vale

En OpenStreetMap, la calle 679108075 y la 666938078 se cruzan sin compartir ningún punto. En la calle de verdad se pasa de una a la otra.
-/
namespace Transito.Planos.Descartada

def zona : Tramo := ⟨-75, 30, -113, 47⟩
def otra : Tramo := ⟨-76, 88, -128, -35⟩

theorem se_cruzan : SeTocan zona otra := ⟨(3139/5558), (2187/5558), by decide +kernel, by decide +kernel, by decide +kernel, by decide +kernel, by decide +kernel, by decide +kernel⟩

/-- El control nuevo la rechaza: no está aislada ni siquiera a un metro. -/
theorem no_aislada : ¬ Aislada 10 [zona] [otra] := by
  intro h
  have := h zona (by simp) otra (by simp) (3139/5558) (2187/5558) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel)
  exact absurd this (by decide +kernel)

end Transito.Planos.Descartada
