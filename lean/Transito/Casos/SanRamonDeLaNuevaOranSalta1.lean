import Transito.Trampa
/-! San Ramón de la Nueva Orán, Salta. Centro: -23.13763, -64.30095.
Calles (id de OpenStreetMap): Alvarado (510001909); sin nombre (1456035428); sin nombre (1456035427); sin nombre (587979657); sin nombre (587979658); sin nombre (544603479)
Generado por generar_lean.py. No editar a mano. -/
namespace Transito.Casos.SanRamonDeLaNuevaOranSalta1

def carriles : List Carril := [
  ⟨11268475967, 5616391553, 510001909, 3, true, 101, 101⟩,
  ⟨5616391553, 11268475967, 510001909, 3, false, 281, 281⟩,
  ⟨5616391553, 4991085220, 510001909, 4, true, 101, 72⟩,
  ⟨4991085220, 5616391553, 510001909, 4, false, 252, 281⟩,
  ⟨7289499973, 5616391554, 544603479, 8, true, 103, 95⟩,
  ⟨5616391554, 7289499973, 544603479, 8, false, 275, 283⟩,
  ⟨5616391553, 5616391554, 587979657, 9, true, 12, 12⟩,
  ⟨5616391554, 5616391553, 587979657, 9, false, 192, 192⟩,
  ⟨4991085220, 5616391555, 587979658, 10, true, 38, 14⟩,
  ⟨5616391555, 4991085220, 587979658, 10, true, 194, 218⟩,
  ⟨5616391554, 5616391555, 1456035427, 11, true, 98, 132⟩,
  ⟨5616391555, 5616391554, 1456035427, 11, false, 312, 278⟩,
  ⟨5616391554, 9575880228, 1456035428, 12, true, 13, 13⟩,
  ⟨9575880228, 5616391554, 1456035428, 12, true, 193, 193⟩]

def zona : List Nat := [4991085220, 5616391553, 5616391554, 5616391555, 9575880228]

def red : Red := ⟨carriles, [], [], [], []⟩

theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)

theorem esTrampaEnCualquierRed (R : Red) (contiene : ∀ c ∈ carriles, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ carriles) : Trampa R zona :=
  trampa_global R contiene completa (by decide +kernel) (by decide +kernel)

end Transito.Casos.SanRamonDeLaNuevaOranSalta1
