import Transito.Trampa
/-! Tafí Viejo, Tucumán. Centro: -26.72634, -65.25124.
Calles (id de OpenStreetMap): Cochabamba (106970328)
Generado por generar_lean.py. No editar a mano. -/
namespace Transito.Casos.TafiViejoTucuman1

def carriles : List Carril := [
  ⟨1229980686, 1229980694, 106970328, 11, true, 102, 105⟩,
  ⟨1229980694, 1229980686, 106970328, 11, false, 285, 282⟩]

def zona : List Nat := [1229980694]

def red : Red := ⟨carriles, [], [], [], []⟩

theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)

theorem esTrampaEnCualquierRed (R : Red) (contiene : ∀ c ∈ carriles, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ carriles) : Trampa R zona :=
  trampa_global R contiene completa (by decide +kernel) (by decide +kernel)

end Transito.Casos.TafiViejoTucuman1
