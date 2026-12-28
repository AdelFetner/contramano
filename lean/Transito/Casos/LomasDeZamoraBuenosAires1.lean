import Transito.Trampa
/-! Lomas de Zamora, Buenos Aires. Centro: -34.69164, -58.44656.
Calles (id de OpenStreetMap): Misiones (114009779)
Generado por generar_lean.py. No editar a mano. -/
namespace Transito.Casos.LomasDeZamoraBuenosAires1

def carriles : List Carril := [
  ⟨1292093564, 1292093681, 114009779, 1, true, 241, 241⟩,
  ⟨1292093681, 1292093564, 114009779, 1, false, 61, 61⟩]

def zona : List Nat := [1292093681]

def red : Red := ⟨carriles, [], [], [], []⟩

theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)

theorem esTrampaEnCualquierRed (R : Red) (contiene : ∀ c ∈ carriles, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ carriles) : Trampa R zona :=
  trampa_global R contiene completa (by decide +kernel) (by decide +kernel)

end Transito.Casos.LomasDeZamoraBuenosAires1
