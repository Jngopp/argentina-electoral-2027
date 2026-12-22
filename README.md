# Argentina Electoral 2027

[Observatorio independiente de Jorge N. Gopp](https://jngopp.github.io/argentina-electoral-2027/)

La aplicación se sirve directamente desde la raíz de main con GitHub Pages. Para probarla, ejecutá `python -m http.server 8000` en la raíz y abrí http://localhost:8000. Requiere un navegador actual con DecompressionStream. Las fuentes, Leaflet, las fotos y los datos del atlas se sirven desde el mismo sitio.

## Cobertura

- Nación. Presidencia en 2019 y 2023. Diputados y Senado en 2019, 2021, 2023 y 2025.
- CABA. Jefatura y juntas en 2019 y 2023. Legislatura en 2019, 2021, 2023 y 2025.
- PBA. Gobernación e intendencias en 2019 y 2023. Cámaras provinciales en 2019, 2021 y 2023. Concejales en 2021.
- Resultados provisorios. Las comparaciones por listas respetan sus denominaciones. El Senado nacional admite comparación de la misma cohorte 2019–2025. Las cámaras bonaerenses comparan 2019 y 2023.

Los cortes son independientes. No se suman entre cargos. La asistencia se calcula sobre electores de las mesas con sufragios. La presencia de votos es un indicador indirecto de carga en el archivo histórico. El denominador del porcentaje por lista es el voto afirmativo. La fecha de las fuentes de prensa y del calendario figura en la interfaz. El relevamiento es parcial y la actualización editorial es manual.

## Datos y atribución

Los archivos .bin son JSON comprimido con gzip. Los electorales se nombran mediante una inicial de jurisdicción, el código de categoría y el año. Contienen un vector de listas y una matriz de mesas con departamento Georef, circuito, mesa, electores, blancos, nulos, otros, indicador de mesa extranjera y votos por lista en el orden del vector. El valor null representa ausencia de registro. Los archivos de geometrías son FeatureCollection en WGS84 con simplificación para uso web.

Los totales se basan en la [DINE](https://www.argentina.gob.ar/dine/resultados-electorales) y [Legislativas 2025](https://datos.mininterior.gob.ar/dataset/elecciones_legislativas_2025), con [Buenos Aires Data](https://data.buenosaires.gob.ar/dataset/elecciones-2025) para la Legislatura de 2025. La cartografía usa [Georef](https://www.argentina.gob.ar/georef/descarga-de-la-base-completa), [circuitos porteños](https://data.buenosaires.gob.ar/dataset/circuitos-electorales), [barrios](https://data.buenosaires.gob.ar/dataset/barrios), [circuitos bonaerenses](https://catalogo.datos.gba.gob.ar/dataset/circuitos-electorales) y, para los otros distritos, los cortes de 2021 y 2025 de [tartagalensis](https://github.com/tartagalensis/circuitos_electorales_AR) bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se normalizaron códigos, se reproyectaron los circuitos porteños y se simplificaron geometrías. El atlas indica la cobertura por unidad. Las fronteras no equivalen necesariamente a la delimitación del año de la elección. La afiliación de un circuito a un barrio es estimativa.

Los retratos provienen de Wikimedia Commons. Los créditos, licencias y enlaces a los archivos originales están en data/precandidaturas.json y en las fichas. Solo se convirtieron las miniaturas a WebP. El grabado de cabecera es una ilustración generada. Se incluyen las licencias de Leaflet y las tipografías Source.

## Ingreso de cortes

La sección Escrutinio incluye una plantilla de ejemplo y puede leer un CSV público vía HTTPS con CORS cada 60 segundos mientras está abierta. No hay conexión oficial de resultados en 2027. La primera fila debe usar este esquema.

```csv
departamento;circuito;mesa;electores;estado;blancos;nulos;otros;Lista A;Lista B
02007;1;1;350;cargada;6;3;1;141;109
02007;2;2;330;pendiente;0;0;0;0;0
```

Cada corte debe incluir el universo de mesas para una sola categoría y jurisdicción. Se rechazan claves duplicadas, totales por encima del padrón y votos en mesas pendientes. Cada corte válido sustituye al anterior en el mapa. Se conservan los totales agregados de los cortes de la misma categoría durante la sesión para exportarlos. La estimación lineal supone que las mesas que faltan se comportan como las ya ingresadas. No es un pronóstico.

## Control de calidad

Ejecutá `node pruebas.cjs` para validar estructuras, sumas, controles del importador y casos de adjudicación. Las reglas y magnitudes son escenarios de referencia. Validalas contra la convocatoria de cada distrito. El sitio no reemplaza la proclamación ni la consulta de telegramas o actas.

## Edición 2.0 · Observatorio permanente

La portada nueva es `#observatorio`. La URL `#inicio` sigue abriendo el atlas territorial (para conservar los enlaces de la versión anterior). El monitor institucional registra el estado editorial de los hitos; no es un feed automático. En `#encuestas` se consulta la base pública `data/encuestas.json`, con una fila por escenario, no por ola. El mismo trabajo de campo puede tener varias preguntas.

La tabla permite ver todos los escenarios de un cargo o elegir uno, sin combinar ámbitos, preguntas ni bases. La serie usa fechas de fin de campo. Los márgenes son los informados por las fuentes; los no informados quedan vacíos. La estimación ponderada usa una sola ola (la última) por consultora, vida media de 30 días y raíz del tamaño muestral limitada a 4.000, con 1.000 como tamaño de referencia si se desconoce. Se bloquea la agregación de ofertas distintas y preguntas incompletas salvo balotajes comparables. La envolvente descriptiva amplía el rango de puntos observados por los márgenes publicados. No es un intervalo de confianza del agregado ni pronóstico electoral. No se imputan indecisos ni se calculan probabilidades de victoria sin calibración histórica.

El formulario guarda estudios **locales** en localStorage; permite edición, borrado y exportación/importación JSON. No se cargan datos personales ni microdatos. La publicación editorial de estudios propios requiere copiar las fichas verificadas desde la exportación al archivo `data/encuestas.json` mediante un commit. No se almacenan credenciales ni hay backend de cuentas. La aplicación ofrece CSV del cuadro filtrado y JSON de respaldo de los estudios propios.

Cada estudio contiene id, j (N/C/P), office, scenario (nombre común para preguntas comparables), firm, start/end (ISO), n, moe (pp), confidence, method, design, source, values (objeto de opción: porcentaje), note, basis (total/validos), kind. Usar null para valores técnicos no informados. Mantener las denominaciones exactas, distinguir valores faltantes de ceros y registrar las discrepancias en note. Las encuestas públicas son una selección editorial inicial, no todas las encuestas existentes.

Pruebas: `node pruebas-encuestas.cjs` y `node pruebas.cjs`.

## Edición 2.1 · Poder político y tendencias
- `#poder`: cinco cuerpos legislativos, composición por bloque con fecha/fuente, hemiciclos, calculadora aritmética, nóminas de ambas cámaras bonaerenses, autoridades provinciales en cartografía Georef, organizaciones y vínculos fechados con filtros y exportación. Los colores del mapa reflejan una clasificación de origen electoral, no adhesión política actual. Los cortes de las cámaras son independientes. No es una actualización automática.
- `#encuestas`: 64 escenarios públicos. Las curvas son regresiones locales lineales con kernel tricúbico, ponderación muestral limitada y ajuste por repetición de firma. El ancho configurable es el mínimo de la ventana, que se amplía cuando hay pocas fechas distintas; no extrapola. Solo se ajustan series de oferta idéntica y mínimo tres fechas. Los estudios con fecha conocida solo a nivel mensual conservan `datePrecision: "month"` y se excluyen de la línea y agregados.
- `#personas`: 52 registros de prensa, 46 fichas persona/cargo/distrito; las candidaturas provinciales fuera de PBA y CABA se consultan en modo Nación. No se atribuye oficialización judicial por una mención periodística.
- Control de calidad adicional: `node pruebas-poder.cjs`.

En modo CABA, Poder territorial muestra las 15 presidencias comunales según directorios GCBA (incluidas páginas históricas del mandato); en PBA muestra el directorio provincial de 135 intendencias y colorea las listas ganadoras de las elecciones de intendentes de 2023 según el archivo provisorio. El directorio institucional puede no reflejar licencias, reemplazos recientes o cambios de afiliación. No debe confundirse el ganador de 2023 con el partido actual de la autoridad.

## Edición 2.2 · Dinámica y evidencia retrospectiva

- `#dinamica`: cortes de composición de Diputados de Nación (diciembre 2025 y 2026) y Legislatura CABA (recambio 2025 y consulta 2026), nueve actas nominales replicadas con desglose por bloque, cinco pases individuales documentados, cronología de acuerdos y rupturas. Cada corte distingue denominaciones y clasificación faltante, sin inferir pases de diferencias agregadas.
- Cohesión de Rice ponderada por votos sí/no por acta, excluye abstenciones/otros. Monobloques identificados. Selección no representativa de todo el universo parlamentario.
- Juntas comunales: reconstrucción D'Hondt desde votos DINE 2023 por comuna, coincide con el total oficial 56 JxC, 34 UxP y 15 LLA. PBA: directorio y mapa de 135 municipios; composición documentada en General Pueyrredón y La Plata (cortes diferentes). Los demás permanecen sin datos de concejo.
- `#precision`: 22 mediciones históricas de tres elecciones, con resultados definitivos y comparación condicional A/(A+B), MAE, RMSE, sesgo, sensibilidad empírica y validación exploratoria reteniendo una elección. No es un modelo calibrado para predecir 2027; no se traslada automáticamente a los promedios actuales.
- Fuentes y exportación CSV/JSON en cada panel. Registros parciales explícitos; las fechas de publicación de recopilaciones no se confunden con finalización del trabajo de campo.
- Pruebas: `node pruebas-dinamica.cjs`, `node pruebas-encuestas.cjs`, `node pruebas-poder.cjs`.
