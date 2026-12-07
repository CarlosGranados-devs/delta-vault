# Finanzas Personales · Trading e Inversiones

Aplicación web **mobile-first** para gestionar tus finanzas diarias, tu banca de trading/parlays y tu portafolio de inversiones en un solo lugar —manteniendo cada módulo **completamente aislado**.

Construida con **Next.js 15 (App Router) + TypeScript + Tailwind CSS + Supabase**, lista para desplegar en **Vercel** e instalable como **PWA**.

---

## ✨ Características

### Resumen (dashboard)
- Balance total disponible (efectivo + digital) y desglose por tipo de dinero.
- Ingresos, gastos, ahorro neto y tasa de ahorro del mes.
- Gráfica de ingresos vs. gastos de los últimos 6 meses.
- Dona de gastos por categoría.
- Alertas de corte y pago de tarjetas en los próximos 7 días.
- Movimientos recientes y botón flotante **+** para registrar rápido.

### Movimientos
- Tipos: **Ingreso**, **Gasto**, **Compra** (cuenta o tarjeta) y **Transferencia** interna.
- Filtros por texto, tipo, categoría, cuenta, rango de fechas y totales filtrados.
- Exportación a **CSV** compatible con Excel.
- Edición y eliminación con recálculo automático de saldos.
- Movimientos originados en Trading o pagos de tarjeta quedan protegidos.

### Cuentas, tarjetas y préstamos
- Cuentas separadas en **dinero físico** (cartera/efectivo) y **digital** (banco/billetera).
- Nombres, iconos y colores personalizados; saldo inicial + movimientos.
- Transferencias internas entre cuentas (no cuentan como ingreso ni gasto).
- Tarjetas de crédito con límite, saldo consumido, crédito disponible, utilización, día de corte y día de pago con cuenta regresiva.
- Pago de tarjeta desde una cuenta, sin registrarse como gasto.
- Préstamos **“Me deben” / “Yo debo”** con abonos, progreso y saldo pendiente.

### Trading / Parlays
- **Banca aislada** con capital inicial configurable.
- Calendario PnL mensual estilo Binance:
  - Verde `#00C087` para días positivos.
  - Rojo `#F6465D` para días negativos.
  - Gris neutro para días sin actividad.
- Clic en cualquier día para ver, agregar o editar operaciones.
- Resultado rápido del día o registro detallado (Trading / Parlay, stake y PnL).
- Métricas: PnL del mes, banca actual, win rate, días verdes/rojos, mejor y peor día.
- Gráfica de PnL acumulado del mes.
- Transferencias opcionales entre la banca y tu cuenta principal, registradas como transferencia interna (nunca como ingreso/gasto).

### Inversiones
- Activos por **ticker**, nombre, tipo (ETF, acción, cripto) y color.
- Compras, ventas y dividendos reinvertidos (**DRIP**).
- Participaciones, costo promedio, capital invertido, valor actual y P/L no realizado ($ y %).
- Dona de distribución del portafolio.
- Actualización manual de precios o automática con Yahoo Finance (con fallback manual).

### Presupuestos y metas
- Presupuesto mensual por categoría de gasto.
- Colores de progreso: verde `<75%`, amarillo `75–99%`, rojo `≥100%`.
- Metas de ahorro con monto objetivo, fecha, icono, color y aportes.

### General
- Autenticación con Supabase (registro, login, sesión persistente).
- **RLS estricto por usuario** en todas las tablas.
- Interfaz **100% en español**, tema oscuro por defecto, estética tipo Binance / Linear / Stripe.
- Navegación móvil por menú hamburguesa `≡` y sidebar colapsable en escritorio.
- PWA instalable con manifest, iconos y página offline.
- Service worker con caché del shell y recursos estáticos.

---

## 🧠 Regla financiera clave

Los tres mundos están separados a nivel de datos y de cálculo:

| Módulo | Impacta ingresos/gastos | Impacta liquidez diaria |
| --- | --- | --- |
| Finanzas diarias | ✅ Sí | ✅ Sí |
| Trading / Parlays | ❌ No | Solo mediante transferencia de banca |
| Inversiones | ❌ No | ❌ No |

Una **transferencia interna** mueve saldo entre cuentas, o entre la banca de trading y una cuenta, pero **nunca** se contabiliza como ingreso ni como gasto.

---

## 🧱 Stack

- **Next.js 15** — App Router, Server Actions, Server Components.
- **TypeScript** estricto.
- **Tailwind CSS 3.4** + componentes estilo Shadcn/UI sobre Radix.
- **Lucide React** para iconografía.
- **Recharts** para gráficas.
- **Supabase** (`@supabase/ssr` + `@supabase/supabase-js`) para Auth, Postgres y RLS.
- **Sonner** para notificaciones.
- **Vercel** como destino de despliegue.

---

## 📁 Estructura del proyecto

```text
.
├── public/
│   ├── icons/                  # Iconos PWA generados
│   └── sw.js                   # Service worker
├── scripts/
│   └── generate-icons.mjs      # Regenera iconos PWA (sharp)
├── supabase/
│   └── schema.sql              # Esquema completo, triggers, RLS y vistas
├── src/
│   ├── app/
│   │   ├── (app)/              # Rutas protegidas
│   │   │   ├── dashboard/
│   │   │   ├── movimientos/
│   │   │   ├── cuentas/
│   │   │   ├── trading/
│   │   │   ├── inversiones/
│   │   │   └── presupuestos/
│   │   ├── (auth)/             # Login y registro
│   │   ├── offline/
│   │   ├── layout.tsx
│   │   └── manifest.ts
│   ├── components/             # UI, shell, diálogos y gráficas
│   ├── hooks/
│   ├── lib/
│   │   ├── actions.ts          # Server Actions (mutaciones)
│   │   ├── auth.ts
│   │   ├── data.ts
│   │   ├── finance.ts          # Cálculos de saldos, PnL, portafolio
│   │   ├── types.ts
│   │   ├── utils.ts
│   │   └── supabase/
│   └── middleware.ts           # Refresco de sesión y protección de rutas
├── .env.example
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

---

## 🚀 Puesta en marcha local

### 1. Requisitos

- **Node.js 20+**
- Una cuenta y un proyecto en [Supabase](https://supabase.com)

### 2. Instalar dependencias

```bash
npm install
```

### 3. Crear el esquema en Supabase

1. Abre tu proyecto en Supabase.
2. Ve a **SQL Editor**.
3. Copia y ejecuta el contenido completo de [`supabase/schema.sql`](./supabase/schema.sql).

El script es **idempotente**: crea las 14 tablas, índices, checks, triggers, categorías por defecto, políticas RLS, permisos y las vistas `v_account_balances` y `v_credit_card_balances`.

Al registrarse un usuario, un trigger crea automáticamente:
- Su perfil.
- Sus 5 categorías de ingreso y 9 de gasto.
- Su configuración inicial de banca de trading.

### 4. Variables de entorno

Crea `.env.local` en la raíz:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
```

Puedes obtener ambas en **Supabase → Project Settings → API**.

> La app incluye valores placeholder para que `npm run build` no falle sin variables, pero **en ejecución necesitas las credenciales reales**.

### 5. Desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

> Si activaste la confirmación de correo en Supabase, revisa tu bandeja al registrarte. También puedes desactivarla en **Authentication → Providers → Email** para pruebas locales.

---

## ▲ Despliegue en Vercel

1. Sube el proyecto a GitHub/GitLab/Bitbucket.
2. En Vercel, **Add New → Project** e importa el repositorio.
3. Framework preset: **Next.js** (detectado automáticamente).
4. Agrega las variables de entorno:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Deploy.
6. En Supabase ve a **Authentication → URL Configuration** y agrega:
   - **Site URL**: `https://tu-dominio.vercel.app`
   - **Redirect URLs**: `https://tu-dominio.vercel.app/**`

No se requiere ninguna configuración adicional para el App Router, los Server Actions ni la PWA.

---

## 📱 PWA

- Manifest en `src/app/manifest.ts`.
- Iconos en `public/icons/` y en `src/app/` (`icon.png`, `apple-icon.png`).
- Service worker en `public/sw.js` registrado desde el layout raíz.
- Página offline en `/offline`.
- En móvil, abre la app en el navegador y elige **“Agregar a pantalla de inicio”**.

Para regenerar los iconos:

```bash
node scripts/generate-icons.mjs
```

> Requiere `sharp`, que se instala como dependencia de desarrollo del script.

---

## 🔐 Seguridad y datos

- Todas las tablas tienen **Row Level Security** activado.
- Cada política exige `auth.uid() = user_id` (o `auth.uid() = id` en `profiles`).
- Los Server Actions validan sesión, formato de fecha, montos, pertenencia de cuentas/activos y reglas de negocio antes de escribir.
- Las ventas de inversiones se validan contra las participaciones disponibles.
- Los pagos de tarjeta y transferencias de trading no pueden exceder la deuda o banca disponible.
- No se exponen claves de servicio: solo se usa la **anon key** pública con RLS.

---

## 🧪 Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción + verificación de tipos |
| `npm start` | Servidor de producción |
| `npm run lint` | Lint de Next.js |
| `node scripts/generate-icons.mjs` | Regenera los iconos PWA |

---

## 🛠️ Solución de problemas

**La app redirige siempre a `/login`**
- Verifica que `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` estén definidas y sean correctas.
- Reinicia el servidor después de cambiar `.env.local`.

**No aparecen las categorías al registrarme**
- Confirma que ejecutaste `supabase/schema.sql` completo, incluido el trigger `on_auth_user_created`.
- Si el usuario ya existía antes del esquema, el backfill del script le crea las categorías.

**Error de políticas RLS**
- Asegúrate de haber iniciado sesión con un usuario real.
- Vuelve a ejecutar la sección de políticas del esquema si modificaste tablas manualmente.

**Los precios automáticos no se actualizan**
- Yahoo Finance puede limitar o cambiar su endpoint. La app mantiene el precio manual como respaldo.
- Puedes editar el precio desde el diálogo de cada activo.

**La PWA no se actualiza**
- El service worker usa versiones de caché. Cierra y vuelve a abrir la app, o desinstala/reinstala la PWA después de un nuevo deploy.

---

## 📄 Licencia

Proyecto personal de uso privado. Puedes adaptarlo y extenderlo libremente.
