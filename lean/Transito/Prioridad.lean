import Transito.Ley
/-!
# Esquinas donde la ley se traba

Ley 24.449 art. 41: «Todo conductor debe ceder siempre el paso en las encrucijadas al que cruza desde su derecha.
Esta prioridad es absoluta». Lo mismo dicen la Ley 8560 (art. 42) y la Ley 9024 (art. 45).
En la Ciudad de Buenos Aires vale entre calles de igual jerarquía (6.7.2 b).
Si llegan cuatro autos a la vez a un cruce de dos calles doble mano, cada uno tiene otro a su derecha.
-/
namespace Transito

/-- Una esquina es la lista de rumbos, en grados, de las calles que salen de ella. Por cada una puede llegar un auto. -/
abbrev Bocas := List Nat

/-- El auto que llega por `y` está a la derecha del que llega por `x`. Quien llega por `x` va en sentido opuesto a ese rumbo,
así que su derecha queda 90 grados antes. Se admite un cruce torcido hasta 35 grados. -/
def aLaDerecha (x y : Nat) : Bool := let d := (y + 360 - x) % 360; decide (235 ≤ d ∧ d ≤ 305)

/-- `x` puede pasar solo si nadie espera a su derecha. -/
def PuedePasar (esperan : Bocas) (x : Nat) : Prop := x ∈ esperan ∧ ∀ y ∈ esperan, aLaDerecha x y = false

/-- Un paso legal: un auto que puede, pasa y deja de esperar. -/
inductive Paso (e : Bocas) : Bocas → Prop
  | pasa (x : Nat) : PuedePasar e x → Paso e (e.erase x)

/-- Todo lo que puede ocurrir respetando la ley, sin límite de tiempo. -/
inductive Sigue (e : Bocas) : Bocas → Prop
  | aca : Sigue e e
  | luego {a b} : Sigue e a → Paso a b → Sigue e b

/-- La esquina se traba: con un auto en cada boca, siguen los mismos autos esperando para siempre. -/
def SeTraba (e : Bocas) : Prop := e ≠ [] ∧ ∀ s, Sigue e s → s = e

def trabada (e : Bocas) : Bool := !e.isEmpty && e.all fun x => e.any (aLaDerecha x)

theorem seTraba_de_chequeo {e : Bocas} (h : trabada e = true) : SeTraba e := by
  simp only [trabada, Bool.and_eq_true, Bool.not_eq_true', List.isEmpty_eq_false_iff] at h
  refine ⟨h.1, fun s hs => ?_⟩
  induction hs with
  | aca => rfl
  | luego _ p ih =>
    subst ih
    cases p with
    | pasa x hx =>
      obtain ⟨y, hy, hd⟩ := List.any_eq_true.mp (List.all_eq_true.mp h.2 x hx.1)
      exact absurd (hx.2 y hy) (by simp [hd])

/-- El cruce perfecto se traba. -/
theorem cruce_perfecto : SeTraba [0, 90, 180, 270] := seTraba_de_chequeo (by decide)

/-- Control: con tres autos siempre hay uno que puede pasar. -/
theorem con_tres_no : ¬ SeTraba [0, 90, 180] := by
  intro h
  have p : Paso [0, 90, 180] ([0, 90, 180].erase 0) := .pasa 0 ⟨by decide, by decide⟩
  exact absurd (h.2 _ (.luego .aca p)) (by decide)

theorem todas_se_traban {ls : List (Nat × Bocas)} (h : ls.all (fun l => trabada l.2) = true) :
    ∀ l ∈ ls, SeTraba l.2 := fun l hl => seTraba_de_chequeo (List.all_eq_true.mp h l hl)

end Transito
