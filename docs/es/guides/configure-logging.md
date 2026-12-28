---
title: Configurar el registro
summary: Elegir el nivel de registro, el muestreo y las marcas de tiempo.
order: 60
---

El registro está desactivado por defecto. Los ajustes valen para todo el proceso, para todos los consumidores, publicadores y conectores.

```ts
import {setLogLevel, setLogSampling, setLogTimestamps} from '@resilientmq/core';

setLogLevel('info');
setLogTimestamps(false);
setLogSampling({info: 1, debug: 10});
```

En `info` el consumidor registra cada entrega, cada éxito y cada reintento programado, y el publicador cada publicación confirmada. Los mensajes muertos y los fallos definitivos son `error`. Las reclamaciones, los duplicados, los leases ocupados, los eventos ignorados y los abortos son `debug`.

Cuando `NODE_ENV` es `production`, solo se escribe 1 de cada 50 mensajes `info` y 1 de cada 200 `debug`. Usa `setLogSampling` o las variables de [Registro y métricas](page:reference/logging-and-metrics) para cambiarlo.
