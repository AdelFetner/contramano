/-!
# Las reglas de tránsito como programa

Modela qué maniobras permite la ley en cada jurisdicción. Cada regla cita su artículo.
Fuentes: Ley 24.449 (Nación), Ley 13.133 (Santa Fe), Ley 13.927 (Buenos Aires),
Ley 8560 (Córdoba), Ley 9024 (Mendoza) y Ley 2148 (Ciudad de Buenos Aires).
El resto de las provincias adhirió a la Ley 24.449.
-/
namespace Transito

inductive Jurisdiccion
  | nacion | santaFe | buenosAires | cordoba | mendoza | caba
  deriving DecidableEq, Repr

/-- Un tramo de calle entre dos esquinas, recorrido en un sentido.
Cada tramo físico aparece dos veces, una por sentido: que se *pueda* recorrer
no significa que sea legal. Eso lo decide `aFavor`. -/
structure Carril where
  desde  : Nat
  hasta  : Nat
  calle  : Nat
  tramo  : Nat
  aFavor : Bool
  /-- Rumbo en grados (0 = norte, 90 = este) al arrancar y al llegar. -/
  rumboInicio : Nat
  rumboFin    : Nat
  deriving DecidableEq, Repr

structure Red where
  carriles   : List Carril
  /-- Esquinas con semáforo. -/
  semaforos  : List Nat
  /-- Esquinas donde una señal habilita el giro a la izquierda. -/
  flechas    : List Nat
  /-- Calles con bulevar o separador físico. -/
  separador  : List Nat
  /-- Giros prohibidos por cartel: (calle de origen, esquina, calle de destino). -/
  prohibidos : List (Nat × Nat × Nat)

/-- `b` es volver por el mismo tramo por el que se llegó con `a`. -/
def esVuelta (a b : Carril) : Prop := b.tramo = a.tramo ∧ b.hasta = a.desde

/-- Giro a la izquierda: el rumbo cambia entre 200 y 340 grados en sentido horario. -/
def esIzquierda (a b : Carril) : Prop :=
  let d := (b.rumboInicio + 360 - a.rumboFin) % 360
  200 ≤ d ∧ d ≤ 340

def esDobleMano (r : Red) (a : Carril) : Prop :=
  ∃ c ∈ r.carriles, c.tramo = a.tramo ∧ c.desde = a.hasta ∧ c.aFavor = true

/-- La calle termina: del otro lado no hay ningún otro tramo. -/
def esSinSalida (r : Red) (a : Carril) : Prop :=
  ∀ c ∈ r.carriles, c.desde = a.hasta → c.tramo = a.tramo

/-- Giro en U. CABA lo prohíbe (Ley 2148, 6.1.6 c: «Se prohíbe el giro en U o retome»).
Mendoza también (Ley 9024, art. 52 inc. 12).
La Ley 24.449 y la Ley 8560 no lo mencionan, así que ahí no se lo prohíbe. -/
def permiteGiroU : Jurisdiccion → Prop
  | .caba | .mendoza => False
  | _     => True

/-- Marcha atrás para salir de una calle sin salida.
Ley 24.449 art. 48 h; Ley 8560, mismo texto; CABA, Ley 2148, 6.1.18 a. -/
def permiteMarchaAtras (_ : Jurisdiccion) (r : Red) (a : Carril) : Prop := esSinSalida r a

/-- Izquierda en semáforo de doble mano: prohibida salvo señal.
Ley 24.449 art. 44 f; Ley 8560 art. 45 f; Ley 9024 art. 48 f; CABA 6.1.14 f, que exceptúa bulevares (6.1.10 h). -/
def permiteIzquierda (j : Jurisdiccion) (r : Red) (a : Carril) : Prop :=
  a.hasta ∈ r.semaforos → esDobleMano r a →
    a.hasta ∈ r.flechas ∨ (j = .caba ∧ a.calle ∈ r.separador)

/-- Pasar del carril `a` al carril `b` es legal en la jurisdicción `j`. -/
structure PasoLegal (j : Jurisdiccion) (r : Red) (a b : Carril) : Prop where
  existe     : b ∈ r.carriles
  continua   : b.desde = a.hasta
  /-- Prohibido circular a contramano: Ley 24.449 art. 48 c; Ley 8560, mismo texto. -/
  aFavor     : b.aFavor = true
  /-- Las señales mandan sobre la norma general: Ley 24.449 art. 36; Ley 8560 art. 37. -/
  sinCartel  : (a.calle, a.hasta, b.calle) ∉ r.prohibidos
  vuelta     : esVuelta a b → permiteGiroU j ∨ permiteMarchaAtras j r a
  izquierda  : ¬ esVuelta a b → esIzquierda a b → permiteIzquierda j r a

/-- Todo lo que se puede alcanzar manejando legalmente, sin límite de pasos. -/
inductive Alcanza (j : Jurisdiccion) (r : Red) (a : Carril) : Carril → Prop
  | aca : Alcanza j r a a
  | sigue {b c} : Alcanza j r a b → PasoLegal j r b c → Alcanza j r a c

end Transito
