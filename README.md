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

## Despliegue en producción

Para publicar el frontend en un servidor Linux:


### Pasos y comandos sugeridos

1. Crea la carpeta de destino para el build (si no existe):

    ```bash
    sudo mkdir -p /var/www/manager-resident/dist
    sudo chown $USER:$USER /var/www/manager-resident/dist
    ```

2. (Opcional) Da permisos de escritura si es necesario:

    ```bash
    sudo chmod 755 /var/www/manager-resident/dist
    ```

3. Ejecuta el script de despliegue desde la raíz del proyecto:

    ```bash
    ./ManagerResidentFrontendModule/deployFrontEndManagerResident.sh --build
    ```
    Esto hará pull de la rama main, instalará dependencias, compilará el proyecto y copiará los archivos generados a `/var/www/manager-resident/dist/`.

4. (Opcional) Puedes verificar el contenido copiado:

    ```bash
    ls -l /var/www/manager-resident/dist/
    ```

5. Continúa con la configuración de Nginx (ver siguiente sección).

## Configuración de Nginx como proxy reverso

Configuración para servir únicamente el frontend (SPA):

```nginx
server {
    listen 80;
    server_name _;  # acepta cualquier IP o nombre de host

    root /var/www/manager-resident/dist;
    index index.html;

    # Frontend SPA — cualquier ruta sirve index.html
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Con `server_name _;` funciona con la IP pública del servidor directamente. Cuando tengas un dominio, reemplaza `_` por él.

> **Nota:** Cuando el backend esté activo, se agregarán los bloques `location` para las rutas `/auth/`, `/users/`, etc.

### Lista de verificación si no puedes verlo desde afuera

| Paso | Comando | ¿Qué verifica? |
|------|---------|----------------|
| Puerto 80 abierto | `sudo ufw allow 80/tcp` | Firewall del servidor |
| Puerto 80 abierto en la nube | Panel de tu VPS/cloud | Security Groups / Inbound rules |
| Nginx activo | `sudo systemctl status nginx` | Servicio corriendo |
| Nginx sin errores | `sudo nginx -t` | Configuración válida |
| Archivos del frontend presentes | `ls /var/www/manager-resident/dist/` | Build copiado correctamente |

### Comandos para instalar y configurar Nginx

1. Instala Nginx (si no está instalado):

    ```bash
    sudo apt update
    sudo apt install nginx
    ```

2. Edita la configuración (por ejemplo):

    ```bash
    sudo nano /etc/nginx/sites-available/manager-resident
    ```
    (Pega la configuración de arriba y guarda el archivo)

3. Habilita el sitio y deshabilita el default si es necesario:

    ```bash
    sudo ln -s /etc/nginx/sites-available/manager-resident /etc/nginx/sites-enabled/
    sudo rm /etc/nginx/sites-enabled/default
    ```

4. Verifica la configuración:

    ```bash
    sudo nginx -t
    ```

5. Reinicia Nginx:

    ```bash
    sudo systemctl restart nginx
    ```

6. (Opcional) Permite el tráfico HTTP en el firewall:

    ```bash
    sudo ufw allow 'Nginx HTTP'
    ```