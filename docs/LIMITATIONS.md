# Limitaciones técnicas de Orbit (MVP)

## Lo que Orbit NO puede hacer (y no promete)
- **No detecta dispositivos cercanos.** Chrome no expone SSID, BSSID, direcciones MAC, Bluetooth ni escaneo de red local a las extensiones. Orbit no intenta hacerlo.
- **No lee LinkedIn.** No hay scraping ni acceso al contenido de LinkedIn: solo se guarda la URL que cada persona escribe. Tampoco hay OAuth de LinkedIn en esta versión.
- **No accede** al historial, las cookies, las credenciales ni otras pestañas. Los únicos permisos son `storage` y `alarms`.
- **El radar es conceptual.** La posición de cada punto sale de un hash del identificador y del tiempo desde su última señal. No representa distancia ni ubicación.

## «Misma red» es una aproximación
La red se identifica con la **IP pública** de la petición, convertida en `HMAC(secreto, ip + fecha UTC)`. La IP original no se guarda. Hay casos en que esto falla:

| Situación | Efecto |
|---|---|
| **CGNAT** (operadoras móviles, algunos ISP) | Personas de redes distintas comparten IP pública y pueden aparecer como «misma red» (falso positivo). |
| **VPN / Private Relay** | La persona sale con la IP de la VPN y no aparece aunque esté físicamente en el mismo Wi-Fi (falso negativo). |
| **Redes corporativas / de eventos con varias salidas** | Asistentes del mismo evento pueden salir por IPs distintas (falso negativo). |
| **IPv4 frente a IPv6** | La misma red puede verse con dos IPs distintas según el protocolo que use cada navegador. |
| **Cambio de día UTC** | El identificador rota cada día, a propósito. |

Por eso existe el **código de sala**, el método recomendado para eventos y demos: es explícito y fiable, y solo depende de que dos personas escriban el mismo código.

## Presencia
- Heartbeat con `chrome.alarms` cada 30 s, el mínimo que permite Chrome. Si el navegador está cerrado o el service worker no se despierta, la sesión **caduca a los 90 s** y la persona desaparece del radar.
- Entre que alguien se desconecta y desaparece del radar pueden pasar hasta ~90 s + el intervalo de refresco.
- Realtime, de Supabase `postgres_changes`, solo funciona mientras el popup está abierto. Si no, el service worker actualiza el badge en cada alarma. Si Realtime falla, el popup consulta cada 10 s.

## Autenticación
- Se usa la **autenticación anónima** de Supabase: si se borran los datos de la extensión, se pierde la identidad y hay que volver a crear el perfil.
- En **modo memoria** (desarrollo, sin Supabase) los datos viven en el proceso del servidor y se pierden al reiniciarlo. No sirve para producción ni para Vercel con varias instancias.

## Privacidad
- Un perfil solo se muestra a quien está en la misma sala o red, mientras su dueño tenga la **visibilidad activada** y una sesión vigente.
- Lo que alguien ya vio (por ejemplo, la URL de LinkedIn) no se puede «des-ver». Ocultarse solo afecta a lo que pase después.
- Los encuentros se guardan solo en el lado del usuario y él puede borrarlos (`DELETE /api/encounters`). También puede eliminar su perfil por completo.
- Los códigos de sala no son secretos fuertes: cualquiera que conozca el código puede unirse. Para eventos privados conviene usar códigos de 8 caracteres y no publicarlos.
