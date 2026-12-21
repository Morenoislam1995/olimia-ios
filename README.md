> **Versión corregida (21 dic 2026):** actualizada a Expo SDK 58, la que usa Expo Go en la App Store. La versión anterior (SDK 52) daba «Project is incompatible with this version of Expo Go» en el iPhone. Usa esta carpeta y borra la anterior; si ya hiciste `npm install` en la vieja, no reutilices su `node_modules`.

# Olimia — proyecto de la app

Olimia te ayuda a ver tus suscripciones y recibos en un mismo sitio, saber cuánto pagas al mes y recibir avisos antes de cada cobro. **Ningún cargo te pilla por sorpresa.**

Este proyecto está hecho con **Expo (React Native)** y funciona desde un PC con **Windows**, sin necesidad de Mac para probarlo.

> Los datos que trae son **de ejemplo** y se pueden editar o borrar dentro de la app. Se guardan solo en el dispositivo (AsyncStorage). No incluye datos personales de nadie.

## Qué incluye

- **Inicio:** total del mes y del año, próximo cargo y próximos cobros.
- **Mis suscripciones:** lista editable (toca para editar, mantén pulsado para eliminar).
- **Calendario:** días de cobro del mes marcados.
- **Avisos:** cuánto falta para cada cobro.
- **Perfil:** planes, apariencia y avisos.
- **Catálogo al añadir** con el botón **+** (Netflix, Spotify, Digi, luz, gimnasio…).
- **Planes:** Gratis (hasta 5), Plus **12,99 €/año** o **29,99 € de por vida**, Familia **19,99 €/año**. El pago real se activará en App Store y Google Play al publicar; en esta versión no se cobra nada.
- **Modo claro/oscuro:** sigue el modo del móvil por defecto; en Perfil puedes forzar Claro u Oscuro premium.
- **Logotipo:** cartera burdeos con tarjetas de colores (`assets/icon.png`).

## Paso a paso en Windows

### 1. Instala Node.js
Descarga la versión **LTS** desde <https://nodejs.org> e instálala con las opciones por defecto. Cierra y vuelve a abrir la terminal.

Comprueba que está bien:
```powershell
node -v
npm -v
```

### 2. Descomprime el proyecto
Descomprime `olimia-app.zip`, por ejemplo en `C:\Olimia`. Abre **PowerShell** dentro de esa carpeta (clic derecho → «Abrir en Terminal», o `cd C:\Olimia\olimia-app`).

### 3. Instala las dependencias (solo la primera vez)
```powershell
npm install
```
Tarda unos minutos y necesita internet.

### 4. Arranca Olimia
```powershell
npx expo start
```
Aparecerá un **código QR** en la terminal. Deja esa ventana abierta mientras pruebas.

### 5. Pruébala en tu iPhone con Expo Go
1. Instala **Expo Go** gratis desde la App Store.
2. Crea una cuenta gratuita en <https://expo.dev> e inicia sesión en Expo Go con esa misma cuenta.
3. Con el iPhone y el PC en la **misma red Wi-Fi**, escanea el código QR con la cámara del iPhone.
4. Olimia se abrirá dentro de Expo Go. Cada cambio en el código se verá casi al instante.

Si la Wi-Fi bloquea la conexión, prueba con:
```powershell
npx expo start --tunnel
```
(es más lento, pero funciona en casi cualquier red).

### Problemas típicos
- **`npm` no se reconoce:** Node no quedó en el PATH; reinstala Node LTS y reinicia el PC.
- **El QR no abre nada:** revisa que iPhone y PC están en la misma Wi-Fi y que el cortafuegos de Windows permite Node.js.
- **Pantalla en blanco:** pulsa `r` en la terminal para recargar, o cierra y vuelve a ejecutar `npx expo start -c`.

## Publicar en las tiendas (cuando tú decidas)

Para que cualquier persona pueda descargar Olimia y pagar Plus necesitas tus cuentas de desarrollador, a tu nombre:

- **Apple Developer Program:** 99 $ al año — <https://developer.apple.com/programs/>
- **Google Play Console:** 25 $ una sola vez — <https://play.google.com/console>

Con Expo, las versiones para tiendas se generan en la nube con **EAS Build** (sin Mac):
```powershell
npm install -g eas-cli
eas login
eas build --platform ios
eas build --platform android
```

Antes de publicar habrá que: crear los productos de pago en cada tienda (Plus 12,99 €/año, Plus de por vida 29,99 €, Familia 19,99 €/año), añadir cuentas de cliente y base de datos, notificaciones reales y la política de privacidad. **No compartas tu IBAN por chat:** lo introduces tú mismo en Apple y Google cuando llegue el momento.

## Estructura

```
olimia-app/
├── App.js          ← toda la app (pantallas, catálogo, planes)
├── app.json        ← nombre, icono y configuración de Expo
├── package.json    ← dependencias y comandos
├── babel.config.js
└── assets/         ← icono, logotipo y pantalla de carga
```
