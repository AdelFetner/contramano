# Contramano

![Entrás y no salís: el barrio de Orán, Salta, del que no hay salida legal](web/tarjeta.png)

Un mapa de la Argentina para ver qué tiene de ilegal tu ciudad: https://contramano.adelfetner.com

Cruza la ley de tránsito con el mapa de calles y encuentra dos cosas:

- **Entrás y no podés salir.** 8 lugares donde se puede entrar manejando pero todas las salidas son a contramano. Se juegan en el sitio.
- **Toda velocidad es multa.** 2.199 lugares donde la ley pide un máximo de 20 y un mínimo de 30 a la vez: escuelas sobre avenidas y algunos pasos a nivel.

También marca 4.569 semáforos donde doblar a la izquierda es multa aunque no haya un cartel. Cada caso está demostrado en [Lean](https://lean-lang.org/).

## Qué está demostrado y qué no

Lean demuestra que, con las calles tal como figuran en el mapa, la ley no se puede cumplir. No demuestra que el mapa esté bien. Las 8 trampas se revisaron con fotos satelitales, pero nadie fue a mirar los carteles. Si encontrás un error, abrí un issue.

## Qué hay en cada carpeta

- `web/`: el sitio, en HTML, CSS y JavaScript sin dependencias.
- `lean/`: la ley, las definiciones y las demostraciones.
- `buscador/`: los programas en Python que recorren el mapa y generan los datos.
- `video/`: el video y las imágenes de las trampas. Necesitan la letra [Figtree](https://fonts.google.com/specimen/Figtree) en `video/Figtree.ttf`.

## Probarlo

```sh
python -m http.server 8123 --directory web   # el sitio, en http://localhost:8123
cd lean && lake build                        # las demostraciones
node web/pruebas/coincide.cjs                # el juego usa las mismas calles que Lean
```

## Datos

- Calles: [OpenStreetMap](https://www.openstreetmap.org/copyright), con licencia ODbL.
- Casas: [Overture Maps](https://docs.overturemaps.org/attribution/).
- Límites: [Instituto Geográfico Nacional](https://www.ign.gob.ar/).
- Escuelas: padrón oficial de establecimientos educativos.
