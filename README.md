# Resident Manager Frontend (React)

Frontend migrado a **React + Vite**, estructurado por componentes y con conexiones al backend `ManagerResidentBackendModule`.

## Requisitos

- Node.js 18+
- Backend ejecutándose en `http://localhost:8447`

## Configuración rápida

1. Instalar dependencias:

```bash
cd ManagerResidentFrontendModule
npm install
```

2. Ejecutar en desarrollo:

```bash
npm run dev
```

3. Abrir en navegador la URL que muestre Vite (normalmente `http://localhost:5173`).

## Variables de entorno

Puedes cambiar la URL del backend con:

```bash
VITE_API_URL=http://localhost:8447
```

Si no se define, se usa `http://localhost:8447` por defecto.

## Scripts

- `npm run dev` → entorno local
- `npm run build` → build de producción
- `npm run preview` → vista previa del build

## Estructura del proyecto

```text
ManagerResidentFrontendModule/
├── index.html
├── package.json
├── vite.config.js
├── styles.css
├── README.md
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── config.js
    ├── components/
    │   ├── auth/
    │   │   └── LoginForm.jsx
    │   ├── layout/
    │   │   ├── SidebarMenu.jsx
    │   │   └── Topbar.jsx
    │   └── users/
    │       └── UsersTable.jsx
    ├── pages/
    │   ├── BackendPage.jsx
    │   ├── DashboardPage.jsx
    │   ├── RolesPage.jsx
    │   └── UsersPage.jsx
    └── services/
        ├── apiClient.js
        └── residentApi.js
```

## Menú y secciones

La app incluye un menú lateral con varios ítems:

- `Dashboard`: métricas generales (usuarios, roles, deuda, estado API)
- `Users`: tabla y búsqueda de usuarios
- `Roles`: listado de roles
- `Backend`: estado y URL de conexión

## Conexiones al backend

La capa de servicios está en `src/services` e incluye:

- Login: `POST /auth/login`
- Usuario autenticado: `GET /auth/me`
- Usuarios: `GET /users/`
- Roles: `GET /roles/`
- Estado API: `HEAD /docs`

## Nota de acceso

El frontend valida que el usuario autenticado sea `is_super_admin = true` para mostrar el panel.