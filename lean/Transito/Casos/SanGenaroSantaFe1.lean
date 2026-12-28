import Transito.Trampa
/-! San Genaro, Santa Fe. Centro: -32.37048, -61.33961.
Calles (id de OpenStreetMap): Santa Fe (136077638); sin nombre (890884219); sin nombre (890884218)
Generado por generar_lean.py. No editar a mano. -/
namespace Transito.Casos.SanGenaroSantaFe1

def carriles : List Carril := [
  ⟨1493254914, 8280060874, 136077638, 8, true, 203, 192⟩,
  ⟨8280060874, 1493254914, 136077638, 8, false, 12, 23⟩,
  ⟨8280060874, 8280060872, 136077638, 9, true, 192, 192⟩,
  ⟨8280060872, 8280060874, 136077638, 9, false, 12, 12⟩,
  ⟨8280060872, 8280060871, 136077638, 10, true, 192, 192⟩,
  ⟨8280060871, 8280060872, 136077638, 10, false, 12, 12⟩,
  ⟨8280060872, 8280060873, 890884218, 11, true, 282, 282⟩,
  ⟨8280060873, 8280060872, 890884218, 11, true, 102, 102⟩,
  ⟨8280060874, 8280060875, 890884219, 12, true, 283, 283⟩,
  ⟨8280060875, 8280060874, 890884219, 12, true, 103, 103⟩]

def zona : List Nat := [8280060871, 8280060872, 8280060873, 8280060874, 8280060875]

def red : Red := ⟨carriles, [], [], [], []⟩

theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)

theorem esTrampaEnCualquierRed (R : Red) (contiene : ∀ c ∈ carriles, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ carriles) : Trampa R zona :=
  trampa_global R contiene completa (by decide +kernel) (by decide +kernel)

end Transito.Casos.SanGenaroSantaFe1
