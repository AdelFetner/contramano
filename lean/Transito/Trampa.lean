import Transito.Ley
/-!
# Qué es una trampa y cómo se demuestra

`Trampa r zona` dice: hay una entrada legal, y quien entra no sale nunca,
en ninguna de las seis jurisdicciones, por más vueltas que dé.
-/
namespace Transito

/-- Una zona es una trampa: se entra legalmente y ningún recorrido legal sale. -/
structure Trampa (r : Red) (zona : List Nat) : Prop where
  seEntra  : ∃ e ∈ r.carriles, e.aFavor = true ∧ e.desde ∉ zona ∧ e.hasta ∈ zona
  noSeSale : ∀ (j : Jurisdiccion) (a b : Carril),
    a.hasta ∈ zona → Alcanza j r a b → b.hasta ∈ zona

/-- Chequeo finito: toda calle que arranca en la zona a favor de la mano termina en la zona. -/
def cerrada (cs : List Carril) (zona : List Nat) : Bool :=
  cs.all fun c => !(c.aFavor && zona.contains c.desde) || zona.contains c.hasta

def tieneEntrada (cs : List Carril) (zona : List Nat) : Bool :=
  cs.any fun c => c.aFavor && !zona.contains c.desde && zona.contains c.hasta

/-- Una zona cerrada no se abandona nunca: inducción sobre el largo del recorrido. -/
theorem sin_salida {r : Red} {zona : List Nat} (h : cerrada r.carriles zona = true)
    (j : Jurisdiccion) (a b : Carril) (ha : a.hasta ∈ zona) (hab : Alcanza j r a b) :
    b.hasta ∈ zona := by
  induction hab with
  | aca => exact ha
  | sigue _ p ih =>
    have hc := List.all_eq_true.mp h _ p.existe
    have hd := p.continua ▸ ih
    simpa [p.aFavor, hd] using hc

/-- El chequeo finito alcanza para demostrar la trampa. -/
theorem trampa_de_chequeo {r : Red} {zona : List Nat}
    (hc : cerrada r.carriles zona = true) (he : tieneEntrada r.carriles zona = true) :
    Trampa r zona where
  seEntra := by
    obtain ⟨e, he, h⟩ := List.any_eq_true.mp he
    simp only [Bool.and_eq_true, Bool.not_eq_true', List.contains_eq_mem,
      decide_eq_true_eq, decide_eq_false_iff_not] at h
    exact ⟨e, he, h.1.1, h.1.2, h.2⟩
  noSeSale := sin_salida hc

/-- De lo local a lo global: si en una red cualquiera, por ejemplo la de todo el país,
las únicas calles que tocan la zona son las de `cs`, la trampa vale en esa red. -/
theorem trampa_global {cs : List Carril} {zona : List Nat} (R : Red)
    (contiene : ∀ c ∈ cs, c ∈ R.carriles)
    (completa : ∀ c ∈ R.carriles, c.desde ∈ zona → c ∈ cs)
    (hc : cerrada cs zona = true) (he : tieneEntrada cs zona = true) :
    Trampa R zona := by
  refine trampa_de_chequeo ?_ ?_
  · refine List.all_eq_true.mpr fun c hcR => ?_
    by_cases hz : c.desde ∈ zona
    · exact List.all_eq_true.mp hc c (completa c hcR hz)
    · simp [hz]
  · obtain ⟨e, hm, h⟩ := List.any_eq_true.mp he
    exact List.any_eq_true.mpr ⟨e, contiene e hm, h⟩

end Transito
