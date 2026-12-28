import Transito.Ley
/-!
# A pie

Ley 24.449, art. 38 a: en zona urbana el peatón va por la vereda, cruza por la senda peatonal de las intersecciones y,
«excepcionalmente por la calzada, rodeando el vehículo, los ocupantes del asiento trasero, sólo para el ascenso-descenso».
La ley 8560 de Córdoba, art. 39 a, dice lo mismo. Nadie se acordó del que maneja.
-/
namespace Transito

/-! ## Bajarse del auto -/

inductive Asiento | conductor | acompanante | atras
  deriving DecidableEq, Repr

/-- De qué lado se baja, con el auto estacionado contra el cordón derecho. -/
inductive Puerta | calle | vereda
  deriving DecidableEq, Repr

inductive Suelo | vereda | senda | alLadoDelAuto | calzada
  deriving DecidableEq, Repr

/-- Dónde puede pisar cada uno al bajarse. Art. 38 a, puntos 1, 2 y 3. -/
def puedePisar : Asiento → Suelo → Bool
  | _, .vereda | _, .senda => true
  | .atras, .alLadoDelAuto => true
  | _, _ => false

def alBajar : Puerta → Suelo
  | .calle => .alLadoDelAuto
  | .vereda => .vereda

/-- El que maneja no puede bajarse por su puerta. -/
theorem conductor_por_su_puerta : puedePisar .conductor (alBajar .calle) = false := rfl

/-- Adelante hay una sola manera legal de bajarse: por el lado de la vereda. -/
theorem adelante_solo_por_la_vereda (a : Asiento) (ha : a ≠ .atras) (p : Puerta) :
    puedePisar a (alBajar p) = true ↔ p = .vereda := by
  cases a <;> cases p <;> simp_all [puedePisar, alBajar]

/-- Control: el de atrás sí puede bajarse por cualquiera de los dos lados. -/
theorem atras_por_donde_quiera (p : Puerta) : puedePisar .atras (alBajar p) = true := by cases p <;> rfl

/-! ## Cruzar enfrente -/

/-- Ir por la vereda desde `x` hasta el cruce `c`, y volver por la de enfrente hasta quedar justo del otro lado. En decímetros. -/
def vuelta (x c : Int) : Nat := (x - c).natAbs + (c - x).natAbs

/-- En una cuadra sin cruces entre las puntas, solo se puede bajar a la calzada en `0` o en `largo`. -/
def CruceLegal (largo : Nat) (c : Int) : Prop := c = 0 ∨ c = largo

/-- Desde la mitad de la cuadra, cruzar enfrente cuesta caminar la cuadra entera, elijas la punta que elijas. -/
theorem desde_la_mitad (m : Nat) (c : Int) (h : CruceLegal (2 * m) c) : vuelta m c = 2 * m := by
  unfold vuelta; rcases h with h | h <;> subst h <;> omega

/-- Una cuadra larga: hay un punto desde donde cruzar enfrente obliga a caminar por lo menos `metros`. -/
def CuadraEterna (metros largo : Nat) : Prop := ∃ x : Int, 0 ≤ x ∧ x ≤ largo ∧ ∀ c, CruceLegal largo c → metros * 10 ≤ vuelta x c

theorem eterna_de_chequeo {ls : List (Nat × Nat)} (h : ls.all (fun l => decide (l.2 % 2 = 0) && decide (3000 ≤ l.2)) = true) :
    ∀ l ∈ ls, CuadraEterna 300 l.2 := by
  intro l hl
  have h := List.all_eq_true.mp h l hl
  simp only [Bool.and_eq_true, decide_eq_true_eq] at h
  refine ⟨(l.2 / 2 : Nat), by omega, by omega, fun c hc => ?_⟩
  unfold vuelta; rcases hc with hc | hc <;> subst hc <;> omega

/-- Control: en una cuadra común, de 100 metros, no pasa. -/
theorem cuadra_comun_no : ¬ CuadraEterna 300 1000 := by
  intro ⟨x, h0, h1, h⟩
  have a := h 0 (Or.inl rfl)
  unfold vuelta at a; omega

/-! ## Frenar en la puerta -/

/-- Art. 49 b 3: ni estacionar ni detenerse «en los diez metros anteriores y posteriores a la parada». En centímetros. -/
def SePuedeFrenar (parada x : Int) : Prop := 1000 < (x - parada).natAbs

/-- Escuelas con la parada en la puerta: frenar justo ahí está prohibido. El dato es la distancia, a lo largo de la calle, en centímetros. -/
theorem no_frenes_de_chequeo {ls : List (Nat × Nat)} (h : ls.all (fun l => decide (l.2 ≤ 1000)) = true) :
    ∀ l ∈ ls, ¬ SePuedeFrenar l.2 0 := by
  intro l hl
  have h := List.all_eq_true.mp h l hl
  simp only [decide_eq_true_eq] at h
  unfold SePuedeFrenar; omega

/-! ## El carril izquierdo de la autopista -/

/-- Art. 46 a: el carril extremo izquierdo es para ir «a la máxima velocidad admitida por la vía». Art. 51 b: 130 km/h para autos. -/
structure CarrilIzquierdo (x : Rat) : Prop where
  maximo   : x ≤ 130
  aLaMaxima : 130 ≤ x

/-- Si no estás pasando a nadie, por la izquierda hay una sola velocidad legal. -/
theorem carril_izquierdo (x : Rat) : CarrilIzquierdo x ↔ x = 130 :=
  ⟨fun h => Rat.le_antisymm h.maximo h.aLaMaxima, fun h => by subst h; exact ⟨Rat.le_refl, Rat.le_refl⟩⟩

end Transito
