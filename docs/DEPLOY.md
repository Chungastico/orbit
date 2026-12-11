# Despliegue

## 1. Supabase
1. Crea un proyecto en https://supabase.com (con el plan gratuito basta).
2. **Authentication → Sign In / Providers → Allow anonymous sign-ins: ON.**
3. **SQL Editor** → pega y ejecuta `supabase/migrations/0001_init.sql`. Con la CLI también puedes hacerlo así: `supabase link --project-ref <ref> && supabase db push`.
4. **Project Settings → API**: copia la `Project URL`, la clave `anon` y la clave `service_role`. La `service_role` solo va al servidor.
5. Comprueba que `presence_sessions` aparece en **Database → Publications → supabase_realtime**. La migración ya la añade.

## 2. Backend en Vercel
```bash
cd web
vercel link            # crea o vincula el proyecto; el Root Directory es "web"
vercel env add ORBIT_SECRET production               # openssl rand -base64 48
vercel env add SUPABASE_URL production
vercel env add SUPABASE_ANON_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production  # solo servidor
vercel deploy --prod
```
También desde el dashboard: *Import Git Repository* → Root Directory `web` → añade las mismas variables.

Comprueba que responde: `curl https://<tu-app>.vercel.app/api/health` debe devolver `{"ok":true,"mode":"supabase"}`.

> En Vercel la IP del cliente llega en `x-vercel-forwarded-for` / `x-real-ip`, que pone la propia plataforma. El backend nunca guarda esa IP: solo su HMAC diario.

## 3. Extensión
1. `cd extension && npm install && npm run build`
2. En Chrome abre `chrome://extensions` → activa el **Modo desarrollador** → **Cargar descomprimida** → elige `extension/dist`.
3. En la página de opciones de Orbit, en **Servidor**, pon la URL de Vercel (`https://<tu-app>.vercel.app`) y pulsa **Probar conexión**.
4. Si usas un dominio propio, añádelo a `host_permissions` en `extension/public/manifest.json` y vuelve a compilar.

## 4. Demo con dos computadoras
1. En ambas: carga la extensión, apunta a la misma URL del backend y crea perfiles distintos.
2. **Opción A (recomendada):** las dos escriben el mismo código de sala, por ejemplo `DEMO42`.
   **Opción B:** las dos se conectan al mismo hotspot sin VPN y se quedan en «Red compartida».
3. En pocos segundos cada una aparece en el radar de la otra. Pulsa «LinkedIn» para abrir el perfil.
4. Desactiva «Visible para otros» en una: desaparece del radar de la otra.
5. Cierra Chrome en una: desaparece cuando caduca la sesión (~90 s).
