import Transito.Trampa
/-! Villa María, Córdoba. Centro: -32.42336, -63.23228.
Calles (id de OpenStreetMap): Joaquín Víctor González (105546768); Joaquín Víctor González (1420725012); Walt Disney (105544159)
Generado por generar_lean.py. No editar a mano. -/
namespace Transito.Casos.VillaMariaCordoba3

def carriles : List Carril := [
  ⟨1215435344, 1215435250, 105544159, 1, true, 159, 159⟩,
  ⟨1215435250, 1215435344, 105544159, 1, false, 339, 339⟩,
  ⟨1215449089, 1215435250, 105546768, 4, true, 30, 30⟩,
  ⟨1215435250, 1215449089, 105546768, 4, false, 210, 210⟩,
  ⟨1215449093, 1215435250, 1420725012, 5, true, 213, 213⟩,
  ⟨1215435250, 1215449093, 1420725012, 5, false, 33, 33⟩]

def zona : List Nat := [1215435250]

def red : Red := ⟨carriles, [], [], [], []⟩

theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)

theorem esTrampaEnCualquierRed (R : Red) (contiene : ∀ c ∈ carriles, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ carriles) : Trampa R zona :=
  trampa_global R contiene completa (by decide +kernel) (by decide +kernel)

end Transito.Casos.VillaMariaCordoba3
