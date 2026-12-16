# La Papa Hermanos · Frontend

Interfaz adaptable de ventas y caja para La Papa Hermanos. Usa Angular 21.2, TypeScript 5.9 y pnpm 11.25. La versión instalada de cada dependencia queda en `pnpm-lock.yaml`. Usá Node.js 24.

## Desarrollo

En Windows, instalá Node.js 24 con npm. Si todavía no tenés pnpm, ejecutá `npm.cmd install --global pnpm@11.25.0` y cerrá y volvé a abrir VS Code para que la terminal tome el PATH actualizado. Desde la carpeta padre `Frontend`, entrá al proyecto con `Set-Location .\Sistema_venta_scafolding_frontend`.

1. Configurá e iniciá el backend en `http://localhost:5080`, siguiendo su README.
2. En la raíz de este repositorio ejecutá:

   ```powershell
   pnpm.cmd install --frozen-lockfile
   pnpm.cmd start
   ```

3. Abrí [localhost:4200](http://localhost:4200) e ingresá con la cuenta aprovisionada. Angular envía `/api` al backend a través del proxy local.
4. Como administrador, cargá un producto con al menos un precio. Desde Inicio, abrí caja, agregá el producto, elegí el medio de pago y registrá la venta. Consultá Ventas del día y cerrá la caja desde Inicio.

## Controles y compilación

```powershell
pnpm check
pnpm test
pnpm build
```

El resultado queda en `dist/sales/browser/`. En despliegues, servilo bajo el mismo dominio HTTPS y origen que la API. El proxy de desarrollo se usa exclusivamente con `pnpm start`.
