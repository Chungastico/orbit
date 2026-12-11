# Orbit — Professional Networking Radar

Extensión de Chrome (Manifest V3) para descubrir, **con consentimiento**, a profesionales conectados a la misma red Wi-Fi o que entran en el mismo **código de sala**, y abrir su LinkedIn sin pedirles los datos uno por uno.

> El valor no está en la tarjeta de presentación. Está en el **descubrimiento automático y consentido**: presencia en tiempo real, encuentros registrados y una puntuación de compatibilidad profesional (intereses, industria, objetivos complementarios, empresa).

## Arquitectura
```
extension/  Chrome MV3 · Vite + React + TS + Tailwind + componentes shadcn · lucide
            ├─ background.js   service worker: heartbeat con chrome.alarms (30 s), badge
            ├─ popup.html      radar 400×560, tarjetas, privacidad
            └─ options.html    perfil profesional, servidor, borrar datos
web/        Next.js App Router · API + panel web → Vercel
            └─ /api/{auth,profile,presence,discover,encounters,health}
supabase/   migrations/0001_init.sql  (tablas, índices, RLS, realtime)
tests/      e2e.mjs  prueba de extremo a extremo de presencia y descubrimiento
docs/       DEPLOY.md · LIMITATIONS.md · UX.md
CONTRACT.md especificación de la API y del modelo de datos
```

**Flujo:** la extensión se autentica de forma anónima con Supabase Auth a través del backend y guarda el perfil. Cada 30 s (`chrome.alarms`) envía un `POST /api/presence`. El backend calcula `network_id = HMAC(secreto, IP pública + día)` sin guardar la IP y registra encuentros con quienes están visibles en la misma sala o red. Después, `GET /api/discover` devuelve sus perfiles. Mientras el popup está abierto escucha Supabase Realtime; si no hay Realtime, consulta cada 10 s.

## Inicio rápido (local, sin Supabase)
Sin variables de Supabase, el backend arranca en **modo memoria**: tiene la misma API y guarda los datos en RAM.
```bash
cd web && npm install
ORBIT_SECRET=$(openssl rand -base64 48) npm run dev   # http://localhost:3000
```
```bash
cd extension && npm install && npm run build
```
Carga la extensión: `chrome://extensions` → Modo desarrollador → **Cargar descomprimida** → `extension/dist`. Se abre la página de opciones para que crees tu perfil.

Para probar con dos personas en local, usa dos perfiles de Chrome distintos con la extensión cargada en cada uno y entra con ambos en la misma sala (por ejemplo `DEMO42`).

## Producción (Supabase + Vercel)
Ver [docs/DEPLOY.md](docs/DEPLOY.md). Variables en [.env.example](.env.example).

## Pruebas
```bash
cd web && npm test                      # unitarias: compatibilidad, HMAC de red, validación
```
```bash
# e2e: servidor en modo memoria con TTL corto en una terminal…
cd web && ORBIT_SECRET=test-secret-test-secret-test-secret-1234 PRESENCE_TTL_SECONDS=3 npm run dev
```
```bash
# …y en otra:
node tests/e2e.mjs
```
La prueba e2e crea **dos clientes de prueba** (A y B, datos marcados como fixtures) y verifica:
- se descubren por sala y por red;
- no se ven desde redes distintas;
- al desactivar la visibilidad, el usuario desaparece;
- las sesiones caducan;
- se puede salir de la sala y borrar el historial;
- se rechazan las peticiones sin autenticar y los datos inválidos.

## Privacidad
- Permisos de la extensión: **solo `storage` y `alarms`** (más el host del backend). No accede al historial, las cookies, las credenciales, las pestañas ni el contenido de LinkedIn.
- El perfil solo lo ve quien está en la misma sala o red, **solo mientras la visibilidad está activa** y la sesión vigente (90 s de TTL).
- La IP pública nunca se guarda: solo un HMAC que rota cada día.
- La `service_role key` vive únicamente en el servidor (Vercel). La extensión solo recibe la `anon key` y su propio token de usuario para Realtime.
- RLS en las tres tablas, y el backend vuelve a validar los permisos.
- Controles en el popup: visibilidad, pausar descubrimiento, borrar historial, abandonar la sala y eliminar el perfil.

## Limitaciones
Lee [docs/LIMITATIONS.md](docs/LIMITATIONS.md). En resumen: «misma IP pública» no garantiza «mismo hotspot» (CGNAT, VPN, redes corporativas), y por eso el **código de sala** es el método recomendado para eventos. Chrome no permite leer el SSID, las direcciones MAC ni los dispositivos cercanos, y Orbit no lo intenta.
