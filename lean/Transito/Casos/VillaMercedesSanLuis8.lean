import Transito.Trampa
/-! Villa Mercedes, San Luis. Centro: -33.68952, -65.43906.
Calles (id de OpenStreetMap): Edison (748906448); Granaderos Puntanos (178662573)
Generado por generar_lean.py. No editar a mano. -/
namespace Transito.Casos.VillaMercedesSanLuis8

def carriles : List Carril := [
  ⟨5727398606, 1890119332, 178662573, 1, true, 12, 15⟩,
  ⟨1890119332, 5727398606, 178662573, 1, false, 195, 192⟩,
  ⟨1881046637, 1890119332, 748906448, 2, true, 285, 288⟩,
  ⟨1890119332, 1881046637, 748906448, 2, false, 108, 105⟩]

def zona : List Nat := [1890119332]

def red : Red := ⟨carriles, [], [], [], []⟩

theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)

theorem esTrampaEnCualquierRed (R : Red) (contiene : ∀ c ∈ carriles, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ carriles) : Trampa R zona :=
  trampa_global R contiene completa (by decide +kernel) (by decide +kernel)

end Transito.Casos.VillaMercedesSanLuis8
