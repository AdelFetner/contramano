import Transito.Trampa
/-! Villa de Merlo, San Luis. Centro: -32.34203, -65.00868.
Calles (id de OpenStreetMap): Pedernera (186088550)
Generado por generar_lean.py. No editar a mano. -/
namespace Transito.Casos.VillaDeMerloSanLuis1

def carriles : List Carril := [
  ⟨1085991468, 1967929673, 186088550, 3, true, 7, 7⟩,
  ⟨1967929673, 1085991468, 186088550, 3, false, 187, 187⟩]

def zona : List Nat := [1967929673]

def red : Red := ⟨carriles, [], [], [], []⟩

theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)

theorem esTrampaEnCualquierRed (R : Red) (contiene : ∀ c ∈ carriles, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ carriles) : Trampa R zona :=
  trampa_global R contiene completa (by decide +kernel) (by decide +kernel)

end Transito.Casos.VillaDeMerloSanLuis1
