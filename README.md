# Contramano

Un mapa de la Argentina para ver qué tiene de ilegal tu ciudad: https://contramano-ar.vercel.app

Cruza la ley de tránsito con el mapa de calles y busca lugares donde cumplirla es imposible. Cada caso está demostrado en [Lean](https://lean-lang.org/).

- `web/`: el sitio, en HTML, CSS y JavaScript sin dependencias.
- `lean/`: la ley, las definiciones y las demostraciones.
- `buscador/`: los programas en Python que recorren el mapa y generan los datos.

## Probarlo

```sh
python -m http.server 8123 --directory web   # el sitio, en http://localhost:8123
cd lean && lake build                        # las demostraciones
```

## Qué está demostrado y qué no

Lean demuestra que, con las calles tal como figuran en el mapa, la ley no se puede cumplir. No demuestra que el mapa esté bien. Nadie fue a mirar los carteles, así que puede haber alguno que el mapa no conozca. Si encontrás un error, abrí un issue.

## Datos

- Calles: [OpenStreetMap](https://www.openstreetmap.org/copyright), con licencia ODbL.
- Casas: [Overture Maps](https://docs.overturemaps.org/attribution/).
- Límites: [Instituto Geográfico Nacional](https://www.ign.gob.ar/).
- Escuelas: padrón oficial de establecimientos educativos.
