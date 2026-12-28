import Transito.Ley
/-!
# Hay lugares donde ninguna velocidad es legal

La ley fija un máximo especial para algunos lugares y, aparte, un mínimo para cada tipo de vía.
Nadie los comparó: en una avenida, frente a una escuela, el mínimo (30) es mayor que el máximo (20).
Las velocidades son números racionales, no solo enteros: tampoco sirve 20,5 km/h.
-/
namespace Transito

inductive Via | calle | avenida | camino
  deriving DecidableEq, Repr

inductive Punto
  | comun
  /-- Frente a una escuela, mientras funciona. -/
  | escuela
  /-- Esquina urbana sin semáforo. -/
  | esquina
  /-- Paso a nivel sin barrera ni semáforo. -/
  | pasoLibre
  /-- Paso a nivel con barrera o semáforo. -/
  | pasoConBarrera
  deriving DecidableEq, Repr

/-- Máximo por tipo de vía. Ley 24.449 art. 51 a y b; Ley 8560 art. 54; Ley 9024 art. 60; Ley 2148, 6.2.2.
En Mendoza el máximo de camino para autos no cambia el mínimo, que es fijo. -/
def tope : Via → Nat
  | .calle   => 40
  | .avenida => 60
  | .camino  => 110

/-- Mínimo: «en zona urbana y autopistas, la mitad del máximo fijado para cada tipo de vía»;
«en caminos y semiautopistas, 40 km/h». Ley 24.449 art. 52 a; Ley 8560 art. 55 a; Ley 9024 art. 61 a; Ley 2148, 6.2.7. -/
def minimo : Via → Nat
  | .camino => 40
  | v       => tope v / 2

/-- Máximo especial del lugar, si hay. Ley 24.449 art. 51 e; Ley 8560 art. 54 e; Ley 9024 art. 60 e; Ley 2148, 6.2.3. -/
def especial (j : Jurisdiccion) (v : Via) : Punto → Option Nat
  | .comun => none
  | .escuela => if j = .caba then some (minimo v) else some 20 -- la Ciudad ya lo corrigió: «igual a la mínima»
  | .esquina => match j, v with
      | .mendoza, _    => some 20
      | .caba, .avenida => some 40
      | _, _            => some 30
  | .pasoLibre => some 20
  | .pasoConBarrera => if j = .caba then some 20 else none -- la Ciudad no distingue si hay barrera

/-- Ir a `x` km/h no viola ningún límite. -/
structure Legal (j : Jurisdiccion) (v : Via) (p : Punto) (x : Rat) : Prop where
  maximo   : x ≤ (tope v : Rat)
  especial : ∀ m, especial j v p = some m → x ≤ (m : Rat)
  minimo   : (minimo v : Rat) ≤ x

/-- El mayor valor permitido por los máximos. -/
def techo (j : Jurisdiccion) (v : Via) (p : Punto) : Nat :=
  match especial j v p with
  | some m => min m (tope v)
  | none   => tope v

theorem legal_iff (j : Jurisdiccion) (v : Via) (p : Punto) (x : Rat) :
    Legal j v p x ↔ (minimo v : Rat) ≤ x ∧ x ≤ (techo j v p : Rat) := by
  constructor
  · intro h
    refine ⟨h.minimo, ?_⟩
    unfold techo
    cases he : especial j v p with
    | none => exact h.maximo
    | some m =>
      simp only
      rcases Nat.le_total m (tope v) with hm | hm
      · rw [Nat.min_eq_left hm]; exact h.especial m he
      · rw [Nat.min_eq_right hm]; exact h.maximo
  · intro ⟨h1, h2⟩
    unfold techo at h2
    cases he : especial j v p with
    | none =>
      rw [he] at h2
      exact ⟨h2, by simp [he], h1⟩
    | some m =>
      rw [he] at h2
      simp only at h2
      refine ⟨Rat.le_trans h2 ?_, ?_, h1⟩
      · exact_mod_cast Nat.min_le_right m (tope v)
      · intro n hn
        have : m = n := by simpa [he] using hn
        subst this
        exact Rat.le_trans h2 (by exact_mod_cast Nat.min_le_left m (tope v))

/-- Hay alguna velocidad legal si y solo si el mínimo no supera al techo. Es una cuenta de enteros. -/
theorem hay_iff (j : Jurisdiccion) (v : Via) (p : Punto) :
    (∃ x, Legal j v p x) ↔ minimo v ≤ techo j v p := by
  constructor
  · intro ⟨x, h⟩
    have h := (legal_iff j v p x).mp h
    exact_mod_cast Rat.le_trans h.1 h.2
  · intro h
    exact ⟨(minimo v : Rat), (legal_iff j v p _).mpr ⟨Rat.le_refl, by exact_mod_cast h⟩⟩

/-- Frente a una escuela, en una avenida, no hay ninguna velocidad legal en todo el país salvo la Ciudad de Buenos Aires. -/
theorem escuela_en_avenida (j : Jurisdiccion) (hj : j ≠ .caba) : ¬ ∃ x, Legal j .avenida .escuela x := by
  rw [hay_iff]; revert hj; cases j <;> decide

/-- En la Ciudad de Buenos Aires hay una sola: 30 km/h clavados. -/
theorem escuela_en_avenida_caba (x : Rat) : Legal .caba .avenida .escuela x ↔ x = 30 := by
  rw [legal_iff]; exact ⟨fun h => Rat.le_antisymm h.2 h.1, fun h => by subst h; exact ⟨Rat.le_refl, Rat.le_refl⟩⟩

/-- Frente a una escuela, en una calle común, hay una sola en todo el país: 20 km/h clavados. -/
theorem escuela_en_calle (j : Jurisdiccion) (x : Rat) : Legal j .calle .escuela x ↔ x = 20 := by
  rw [legal_iff]
  have : techo j .calle .escuela = 20 := by cases j <;> rfl
  rw [this]
  exact ⟨fun h => Rat.le_antisymm h.2 h.1, fun h => by subst h; exact ⟨Rat.le_refl, Rat.le_refl⟩⟩

/-- En Mendoza no hay velocidad legal en ninguna esquina de avenida sin semáforo. -/
theorem mendoza_esquina_de_avenida : ¬ ∃ x, Legal .mendoza .avenida .esquina x := by
  rw [hay_iff]; decide

/-- En el resto de las provincias hay una sola: 30 km/h clavados. -/
theorem esquina_de_avenida (j : Jurisdiccion) (h1 : j ≠ .mendoza) (h2 : j ≠ .caba) (x : Rat) :
    Legal j .avenida .esquina x ↔ x = 30 := by
  rw [legal_iff]
  have : techo j .avenida .esquina = 30 := by revert h1 h2; cases j <;> decide
  rw [this]
  exact ⟨fun h => Rat.le_antisymm h.2 h.1, fun h => by subst h; exact ⟨Rat.le_refl, Rat.le_refl⟩⟩

/-- Pasos a nivel sin barrera ni semáforo: imposible en avenidas y en caminos, en todo el país. -/
theorem paso_a_nivel (j : Jurisdiccion) (v : Via) (hv : v ≠ .calle) : ¬ ∃ x, Legal j v .pasoLibre x := by
  rw [hay_iff]; revert hv; cases j <;> cases v <;> decide

/-- En la Ciudad de Buenos Aires, en avenidas, es imposible también con la barrera levantada. -/
theorem paso_a_nivel_caba : ¬ ∃ x, Legal .caba .avenida .pasoConBarrera x := by
  rw [hay_iff]; decide

/-- Control: el modelo no prohíbe todo. En una avenida común se puede ir a 45. -/
theorem avenida_comun (j : Jurisdiccion) : Legal j .avenida .comun 45 := by
  rw [legal_iff]; cases j <;> exact ⟨by decide, by decide⟩

/-! ## Con tolerancia

El art. 77 n de la ley 24.449 castiga pasarse del máximo o quedarse abajo del mínimo «con un margen de tolerancia de hasta un
diez por ciento». Ni con ese margen alcanza: 20 más el 10 % es 22, y 30 menos el 10 % es 27. -/

/-- `x` km/h pasa si se perdona hasta un 10 % para cada lado. Todo multiplicado por diez. -/
def Tolerada (j : Jurisdiccion) (v : Via) (p : Punto) (x : Rat) : Prop :=
  ((minimo v * 9 : Nat) : Rat) ≤ x * 10 ∧ x * 10 ≤ ((techo j v p * 11 : Nat) : Rat)

theorem no_tolerada {j : Jurisdiccion} {v : Via} {p : Punto} (h : techo j v p * 11 < minimo v * 9) :
    ¬ ∃ x, Tolerada j v p x := by
  intro ⟨x, h1, h2⟩
  have : minimo v * 9 ≤ techo j v p * 11 := by exact_mod_cast Rat.le_trans h1 h2
  omega

theorem escuela_en_avenida_ni_con_tolerancia (j : Jurisdiccion) (hj : j ≠ .caba) :
    ¬ ∃ x, Tolerada j .avenida .escuela x := by
  apply no_tolerada; revert hj; cases j <;> decide

theorem paso_a_nivel_ni_con_tolerancia (j : Jurisdiccion) (v : Via) (hv : v ≠ .calle) :
    ¬ ∃ x, Tolerada j v .pasoLibre x := by
  apply no_tolerada; revert hv; cases j <;> cases v <;> decide

/-! ## Los lugares -/

/-- Un lugar del mapa: distancia en centímetros al eje de la vía, y al de la otra calle más cercana. -/
structure Lugar where
  id    : Nat
  j     : Jurisdiccion
  via   : Via
  punto : Punto
  cm    : Nat
  deriving DecidableEq, Repr

/-- Sin velocidad legal, ni siquiera con la tolerancia, y a 40 metros o menos de la vía. -/
def Imposible (l : Lugar) : Prop :=
  (¬ ∃ x, Legal l.j l.via l.punto x) ∧ (¬ ∃ x, Tolerada l.j l.via l.punto x) ∧ l.cm ≤ 4000

def chequeo (l : Lugar) : Bool := decide (techo l.j l.via l.punto * 11 < minimo l.via * 9) && decide (l.cm ≤ 4000)

theorem imposible_de_chequeo {ls : List Lugar} (h : ls.all chequeo = true) : ∀ l ∈ ls, Imposible l := by
  intro l hl
  have h := List.all_eq_true.mp h l hl
  simp only [chequeo, Bool.and_eq_true, decide_eq_true_eq] at h
  exact ⟨by rw [hay_iff]; omega, no_tolerada h.1, h.2⟩

end Transito
