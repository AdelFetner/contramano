/-!
# El plano también se controla

Una trampa demostrada sobre un plano mal dibujado no vale nada. En la Comuna 10 el plano tenía dos calles que se cruzan
sin estar unidas: el teorema era correcto y la salida existía igual. Por eso ahora cada trampa trae otra demostración:
ninguna calle suelta pasa a menos de 40 metros. Las medidas están en decímetros.
-/
namespace Transito

/-- Un tramo recto de calle, de `(ax, ay)` a `(bx, b_y)`. -/
structure Tramo where
  ax : Int
  ay : Int
  bx : Int
  b_y : Int
  deriving DecidableEq, Repr

/-- El punto que está a una fracción `t` del tramo. -/
def Tramo.x (s : Tramo) (t : Rat) : Rat := (1 - t) * s.ax + t * s.bx
def Tramo.y (s : Tramo) (t : Rat) : Rat := (1 - t) * s.ay + t * s.b_y

/-- Todos los puntos de `s` están a `R` o más de todos los puntos de `o`. -/
def Lejos (R : Int) (s o : Tramo) : Prop := ∀ t u : Rat, 0 ≤ t → t ≤ 1 → 0 ≤ u → u ≤ 1 →
  (R : Rat) * R ≤ (o.x u - s.x t) * (o.x u - s.x t) + (o.y u - s.y t) * (o.y u - s.y t)

/-- Dirección `(nx, ny)` y una cota `k` de su largo. -/
structure Direccion where
  nx : Int
  ny : Int
  k  : Int
  deriving DecidableEq, Repr

/-- `d` separa los dos tramos: medidos en esa dirección, los cuatro pares de puntas quedan a `R` o más. -/
def separa (R : Int) (s o : Tramo) (d : Direccion) : Bool :=
  decide (0 < d.k) && decide (0 ≤ R) && decide (d.nx * d.nx + d.ny * d.ny ≤ d.k * d.k) &&
  decide (R * d.k ≤ d.nx * (o.ax - s.ax) + d.ny * (o.ay - s.ay)) && decide (R * d.k ≤ d.nx * (o.bx - s.ax) + d.ny * (o.b_y - s.ay)) &&
  decide (R * d.k ≤ d.nx * (o.ax - s.bx) + d.ny * (o.ay - s.b_y)) && decide (R * d.k ≤ d.nx * (o.bx - s.bx) + d.ny * (o.b_y - s.b_y))

/-- Una combinación de dos valores que superan `m` también lo supera. -/
theorem mezcla {m a b t : Rat} (ha : m ≤ a) (hb : m ≤ b) (h0 : 0 ≤ t) (h1 : t ≤ 1) : m ≤ (1 - t) * a + t * b := by
  have p : 0 ≤ (1 - t) * (a - m) := Rat.mul_nonneg (by grind) (by grind)
  have q : 0 ≤ t * (b - m) := Rat.mul_nonneg h0 (by grind)
  grind

theorem lejos_de_separa {R : Int} {s o : Tramo} {d : Direccion} (h : separa R s o d = true) : Lejos R s o := by
  simp only [separa, Bool.and_eq_true, decide_eq_true_eq] at h
  obtain ⟨⟨⟨⟨⟨⟨hk, hR⟩, hn⟩, h1⟩, h2⟩, h3⟩, h4⟩ := h
  intro t u t0 t1 u0 u1
  have hk' : (0 : Rat) < d.k := by exact_mod_cast hk
  have hR' : (0 : Rat) ≤ R := by exact_mod_cast hR
  have hn' : (d.nx : Rat) * d.nx + d.ny * d.ny ≤ d.k * d.k := by exact_mod_cast hn
  have h1' : (R : Rat) * d.k ≤ d.nx * (o.ax - s.ax) + d.ny * (o.ay - s.ay) := by exact_mod_cast h1
  have h2' : (R : Rat) * d.k ≤ d.nx * (o.bx - s.ax) + d.ny * (o.b_y - s.ay) := by exact_mod_cast h2
  have h3' : (R : Rat) * d.k ≤ d.nx * (o.ax - s.bx) + d.ny * (o.ay - s.b_y) := by exact_mod_cast h3
  have h4' : (R : Rat) * d.k ≤ d.nx * (o.bx - s.bx) + d.ny * (o.b_y - s.b_y) := by exact_mod_cast h4
  have m := mezcla (mezcla h1' h2' u0 u1) (mezcla h3' h4' u0 u1) t0 t1
  generalize hX : o.x u - s.x t = X
  generalize hY : o.y u - s.y t = Y
  have e : (R : Rat) * d.k ≤ d.nx * X + d.ny * Y := by
    subst hX hY; simp only [Tramo.x, Tramo.y]; grind
  have r0 : (0 : Rat) ≤ R * d.k := Rat.mul_nonneg hR' (Rat.le_of_lt hk')
  have c1 : (R : Rat) * d.k * (R * d.k) ≤ (d.nx * X + d.ny * Y) * (d.nx * X + d.ny * Y) := by
    have a := Rat.mul_nonneg r0 (show (0 : Rat) ≤ d.nx * X + d.ny * Y - R * d.k by grind)
    have b := Rat.mul_nonneg (show (0 : Rat) ≤ d.nx * X + d.ny * Y by grind) (show (0 : Rat) ≤ d.nx * X + d.ny * Y - R * d.k by grind)
    grind
  have sq : (0 : Rat) ≤ (d.nx * Y - d.ny * X) * (d.nx * Y - d.ny * X) := by
    rcases (Rat.le_total : (0 : Rat) ≤ d.nx * Y - d.ny * X ∨ _) with q | q
    · exact Rat.mul_nonneg q q
    · have := Rat.mul_nonneg (show (0 : Rat) ≤ -(d.nx * Y - d.ny * X) by grind) (show (0 : Rat) ≤ -(d.nx * Y - d.ny * X) by grind); grind
  have cs : (d.nx * X + d.ny * Y) * (d.nx * X + d.ny * Y) ≤ ((d.nx : Rat) * d.nx + d.ny * d.ny) * (X * X + Y * Y) := by grind
  have pos : (0 : Rat) ≤ X * X + Y * Y := by
    have cu : ∀ z : Rat, 0 ≤ z * z := fun z => by
      rcases (Rat.le_total : (0 : Rat) ≤ z ∨ _) with q | q
      · exact Rat.mul_nonneg q q
      · have := Rat.mul_nonneg (show (0 : Rat) ≤ -z by grind) (show (0 : Rat) ≤ -z by grind); grind
    have := cu X; have := cu Y; grind
  have c2 := Rat.mul_nonneg (show (0 : Rat) ≤ d.k * d.k - (d.nx * d.nx + d.ny * d.ny) by grind) pos
  have f : (R : Rat) * R * (d.k * d.k) ≤ (X * X + Y * Y) * (d.k * d.k) := by grind
  exact Rat.le_of_mul_le_mul_right f (Rat.mul_pos hk' hk')

/-- 64 direcciones parejas. Alcanza con que una separe. -/
def direcciones : List Direccion := [
  ⟨1000, 0, 1000⟩, ⟨995, 98, 1000⟩, ⟨981, 195, 1001⟩, ⟨957, 290, 1000⟩, ⟨924, 383, 1001⟩, ⟨882, 471, 1000⟩, ⟨831, 556, 1000⟩, ⟨773, 634, 1000⟩, ⟨707, 707, 1000⟩, ⟨634, 773, 1000⟩, ⟨556, 831, 1000⟩, ⟨471, 882, 1000⟩, ⟨383, 924, 1001⟩, ⟨290, 957, 1000⟩, ⟨195, 981, 1001⟩, ⟨98, 995, 1000⟩, ⟨0, 1000, 1000⟩, ⟨-98, 995, 1000⟩, ⟨-195, 981, 1001⟩, ⟨-290, 957, 1000⟩, ⟨-383, 924, 1001⟩, ⟨-471, 882, 1000⟩, ⟨-556, 831, 1000⟩, ⟨-634, 773, 1000⟩, ⟨-707, 707, 1000⟩, ⟨-773, 634, 1000⟩, ⟨-831, 556, 1000⟩, ⟨-882, 471, 1000⟩, ⟨-924, 383, 1001⟩, ⟨-957, 290, 1000⟩, ⟨-981, 195, 1001⟩, ⟨-995, 98, 1000⟩, ⟨-1000, 0, 1000⟩, ⟨-995, -98, 1000⟩, ⟨-981, -195, 1001⟩, ⟨-957, -290, 1000⟩, ⟨-924, -383, 1001⟩, ⟨-882, -471, 1000⟩, ⟨-831, -556, 1000⟩, ⟨-773, -634, 1000⟩, ⟨-707, -707, 1000⟩, ⟨-634, -773, 1000⟩, ⟨-556, -831, 1000⟩, ⟨-471, -882, 1000⟩, ⟨-383, -924, 1001⟩, ⟨-290, -957, 1000⟩, ⟨-195, -981, 1001⟩, ⟨-98, -995, 1000⟩, ⟨0, -1000, 1000⟩, ⟨98, -995, 1000⟩, ⟨195, -981, 1001⟩, ⟨290, -957, 1000⟩, ⟨383, -924, 1001⟩, ⟨471, -882, 1000⟩, ⟨556, -831, 1000⟩, ⟨634, -773, 1000⟩, ⟨707, -707, 1000⟩, ⟨773, -634, 1000⟩, ⟨831, -556, 1000⟩, ⟨882, -471, 1000⟩, ⟨924, -383, 1001⟩, ⟨957, -290, 1000⟩, ⟨981, -195, 1001⟩, ⟨995, -98, 1000⟩]

def aisladaB (R : Int) (zona otras : List Tramo) : Bool := zona.all fun s => otras.all fun o => direcciones.any (separa R s o)

/-- Ninguna calle suelta pasa a menos de `R` de la zona. -/
def Aislada (R : Int) (zona otras : List Tramo) : Prop := ∀ s ∈ zona, ∀ o ∈ otras, Lejos R s o

theorem aislada_de_chequeo {R : Int} {zona otras : List Tramo} (h : aisladaB R zona otras = true) : Aislada R zona otras := by
  intro s hs o ho
  obtain ⟨d, _, hd⟩ := List.any_eq_true.mp (List.all_eq_true.mp (List.all_eq_true.mp h s hs) o ho)
  exact lejos_de_separa hd

/-- Dos tramos se tocan: comparten un punto. -/
def SeTocan (s o : Tramo) : Prop := ∃ t u : Rat, 0 ≤ t ∧ t ≤ 1 ∧ 0 ≤ u ∧ u ≤ 1 ∧ s.x t = o.x u ∧ s.y t = o.y u

end Transito
