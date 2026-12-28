import Transito.Trampa
/-! San Ramón de la Nueva Orán, Salta. Centro: -23.12897, -64.29881.
Calles (id de OpenStreetMap): Natalio Roldan (386541947); sin nombre (1039983580); sin nombre (655988799)
Generado por generar_lean.py. No editar a mano. -/
namespace Transito.Casos.SanRamonDeLaNuevaOranSalta2

def carriles : List Carril := [
  ⟨6145521651, 6145521652, 386541947, 35, true, 102, 115⟩,
  ⟨6145521652, 6145521651, 386541947, 35, false, 295, 282⟩,
  ⟨6145521652, 9575880522, 386541947, 36, true, 115, 149⟩,
  ⟨9575880522, 6145521652, 386541947, 36, false, 329, 295⟩,
  ⟨6145521649, 6145521652, 655988799, 39, true, 37, 37⟩,
  ⟨6145521652, 6145521649, 655988799, 39, false, 217, 217⟩,
  ⟨9575880522, 9575880525, 1039983580, 40, true, 192, 212⟩,
  ⟨9575880525, 9575880522, 1039983580, 40, true, 32, 12⟩]

def zona : List Nat := [6145521652, 9575880522, 9575880525]

def red : Red := ⟨carriles, [], [], [], []⟩

theorem esTrampa : Trampa red zona :=
  trampa_de_chequeo (by decide +kernel) (by decide +kernel)

theorem esTrampaEnCualquierRed (R : Red) (contiene : ∀ c ∈ carriles, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ carriles) : Trampa R zona :=
  trampa_global R contiene completa (by decide +kernel) (by decide +kernel)

end Transito.Casos.SanRamonDeLaNuevaOranSalta2
