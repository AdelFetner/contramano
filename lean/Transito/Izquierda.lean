import Transito.Ley
/-!
# Semáforos donde doblar a la izquierda está prohibido sin que lo diga ningún cartel

Ley 24.449 art. 44 f: «En vías de doble mano no se debe girar a la izquierda salvo señal que lo permita».
Lo mismo dicen la Ley 8560 (art. 45 f), la Ley 9024 (art. 48 f) y la Ley 2148 (6.1.14 f).
-/
namespace Transito

/-- Una boca del cruce: rumbo de salida en grados, si por ahí se puede llegar y si se puede salir. -/
structure Boca where
  rumbo : Nat
  llega : Bool
  sale  : Bool
  deriving DecidableEq, Repr

/-- La red de un solo cruce con semáforo y sin ninguna flecha. El centro es la esquina 0. -/
def redDeCruce (bs : List Boca) : Red where
  carriles := bs.zipIdx.flatMap fun (b, i) =>
    [⟨i + 1, 0, i, i, b.llega, (b.rumbo + 180) % 360, (b.rumbo + 180) % 360⟩, ⟨0, i + 1, i, i, b.sale, b.rumbo, b.rumbo⟩]
  semaforos := [0]
  flechas := []
  separador := []
  prohibidos := []

instance (a b : Carril) : Decidable (esVuelta a b) := inferInstanceAs (Decidable (_ ∧ _))
instance (a b : Carril) : Decidable (esIzquierda a b) := inferInstanceAs (Decidable (_ ∧ _))
instance (r : Red) (a : Carril) : Decidable (esDobleMano r a) := inferInstanceAs (Decidable (∃ _ ∈ _, _))

/-- Hay un giro a la izquierda que va a favor de la mano y que ninguna de las seis leyes permite. -/
def IzquierdaProhibida (r : Red) : Prop :=
  ∃ a ∈ r.carriles, ∃ b ∈ r.carriles, a.aFavor = true ∧ b.aFavor = true ∧ b.desde = a.hasta ∧
    esIzquierda a b ∧ ∀ j, ¬ PasoLegal j r a b

def hayIzquierda (r : Red) : Bool :=
  r.carriles.any fun a => r.carriles.any fun b =>
    a.aFavor && b.aFavor && decide (b.desde = a.hasta) && decide (esIzquierda a b) && decide (¬ esVuelta a b) &&
    decide (a.hasta ∈ r.semaforos) && decide (esDobleMano r a) && decide (a.hasta ∉ r.flechas) && decide (a.calle ∉ r.separador)

theorem prohibida_de_chequeo {r : Red} (h : hayIzquierda r = true) : IzquierdaProhibida r := by
  obtain ⟨a, ha, h⟩ := List.any_eq_true.mp h
  obtain ⟨b, hb, h⟩ := List.any_eq_true.mp h
  simp only [Bool.and_eq_true, decide_eq_true_eq] at h
  obtain ⟨⟨⟨⟨⟨⟨⟨⟨h1, h2⟩, h3⟩, h4⟩, h5⟩, h6⟩, h7⟩, h8⟩, h9⟩ := h
  refine ⟨a, ha, b, hb, h1, h2, h3, h4, fun j p => ?_⟩
  rcases p.izquierda h5 h4 h6 h7 with q | q
  · exact h8 q
  · exact h9 q.2

theorem todas_prohibidas {ls : List (Nat × List Boca)} (h : ls.all (fun l => hayIzquierda (redDeCruce l.2)) = true) :
    ∀ l ∈ ls, IzquierdaProhibida (redDeCruce l.2) :=
  fun l hl => prohibida_de_chequeo (List.all_eq_true.mp h l hl)

/-- Control: si las calles son de una sola mano, doblar a la izquierda se puede. -/
theorem mano_unica_no : hayIzquierda (redDeCruce [⟨0, true, false⟩, ⟨90, false, true⟩, ⟨180, false, true⟩]) = false := by decide

end Transito
