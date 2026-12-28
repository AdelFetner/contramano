import Transito.Trampa
import Transito.Casos.SanRamonDeLaNuevaOranSalta1
/-! Controles sobre el caso de Orán: qué pasa si Alvarado fuera doble mano. -/
namespace Transito.Controles
open Casos.SanRamonDeLaNuevaOranSalta1

/-- El tramo de Alvarado por el que se entra al barrio. -/
def entrada : Carril := ⟨11268475967, 5616391553, 510001909, 3, true, 101, 101⟩
/-- El mismo tramo hacia afuera: hoy es contramano. -/
def salidaHoy : Carril := ⟨5616391553, 11268475967, 510001909, 3, false, 281, 281⟩
def salidaArreglada : Carril := { salidaHoy with aFavor := true }

/-- La misma red con Alvarado doble mano. -/
def redArreglada : Red :=
  { red with carriles := carriles.map fun c => if c = salidaHoy then salidaArreglada else c }

theorem entrada_en_red : entrada ∈ red.carriles := by decide +kernel
theorem salida_hoy_es_contramano : salidaHoy ∈ red.carriles ∧ salidaHoy.aFavor = false := by decide +kernel

/-- Quien entra por Alvarado se queda en el barrio, en cualquier jurisdiccion. -/
theorem entras_y_no_salis (j : Jurisdiccion) (b : Carril) (h : Alcanza j red entrada b) : b.hasta ∈ zona :=
  esTrampa.noSeSale j entrada b (by decide +kernel) h

/-- Control negativo: el chequeo rechaza la red arreglada. -/
theorem el_chequeo_rechaza : cerrada redArreglada.carriles zona = false := by decide +kernel

/-- Con una sola calle doble mano deja de ser trampa. -/
theorem una_calle_lo_arregla : ¬ Trampa redArreglada zona := by
  intro t
  have p : PasoLegal .nacion redArreglada entrada salidaArreglada :=
    ⟨by decide +kernel, by decide +kernel, rfl, by decide +kernel, fun _ => Or.inl trivial,
     fun h => absurd (by unfold esVuelta; decide +kernel) h⟩
  exact absurd (t.noSeSale .nacion entrada salidaArreglada (by decide +kernel) (.sigue .aca p)) (by decide +kernel)

end Transito.Controles
