# Olimia en tu iPhone con SideStore (gratis, sin cuenta de pago)

## Por qué no hay .ipa directo
Compilar iOS exige Xcode, que solo existe en macOS. En Windows/Linux no se puede
generar el .ipa, y EAS Build para dispositivo real exige cuenta de Apple de pago
para firmar. La vía gratuita: GitHub Actions compila en un Mac en la nube el
.ipa **sin firmar**, y SideStore lo firma con tu Apple ID gratuito al instalarlo.

## Paso 1 — Generar el .ipa en GitHub (gratis)
1. Sube **el contenido** de esta carpeta a un repositorio de GitHub
   (puede ser privado; ojo: los runners macOS en repos privados consumen
   minutos incluidos, en repos públicos son gratis sin límite).
   Importante: incluye la carpeta oculta `.github` con el workflow.
2. En el repo ve a **Actions → Build Olimia unsigned IPA → Run workflow**.
3. Espera a que termine (suele tardar 10-20 min).
4. Entra en la ejecución terminada y descarga el artefacto
   **olimia-unsigned-ipa**; dentro está `olimia.ipa`.

## Paso 2 — Instalar SideStore desde Windows (solo la primera vez)
1. Instala **iTunes** desde la web de Apple (no la versión de Microsoft Store).
2. Instala **iLoader** (la herramienta oficial de SideStore) desde sidestore.io.
3. En el iPhone instala **LocalDevVPN** desde la App Store.
4. Conecta el iPhone por cable, desbloquéalo y pulsa **Confiar** si lo pide.
5. Abre iLoader, entra con tu Apple ID (correo + contraseña + código) y pulsa
   instalar **SideStore (Stable)** en tu iPhone.
6. En el iPhone: Ajustes → General → VPN y gestión de dispositivos → confía en
   tu Apple ID. Activa también el **Modo desarrollador**
   (Ajustes → Privacidad y seguridad) si te lo pide, y reinicia si lo solicita.

## Paso 3 — Instalar Olimia
1. Pasa `olimia.ipa` al iPhone (por ejemplo, descárgalo en Safari y queda en
   Archivos → Descargas).
2. Abre **LocalDevVPN** y pulsa Connect (debe estar conectado para instalar
   y renovar).
3. Abre **SideStore**, entra con el mismo Apple ID, ve a **My Apps → +** y
   elige `olimia.ipa`. Se firma e instala con tu icono burdeos.

## Cada 7 días
Apple limita las apps firmadas con Apple ID gratuito a 7 días y máximo
3 apps a la vez (SideStore cuenta como una). Antes de que caduque:
LocalDevVPN conectado → SideStore → My Apps → **Refresh All**.
Si SideStore caduca, reinstálalo con iLoader desde el PC.
