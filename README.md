# EmergenciasChile - Orquestación y Reverse Proxy

Este repositorio contiene el stack de orquestación (Docker Compose) para levantar los servicios de EmergenciasChile y un reverse proxy Nginx que expone todos los frontends por el puerto 80 usando rutas.

## Arquitectura

- Backend API (`ecl-api/`): Node.js/Express con MongoDB
- Aplicaciones Frontend:
  - Admin (`ecl-app-admin/`)
  - Voluntario (`ecl-app-voluntario/`)
  - Creador (`ecl-app-creador/`)
- Base de Datos (`ecl-api/ecl-database/`): MongoDB + script de init
- Orquestación (`ecl-architecture/`): Compose + Nginx reverse proxy
- Red Docker: `emergenciaschile-network` para comunicación interna

## Inicio rápido

Requisitos: Docker y Docker Compose (plugin v2 o binario v1).

Opciones de arranque:

- Usando script
  - `cd ecl-architecture`
  - `./setup.sh` (Linux/macOS) o `bash setup.sh` (Windows con WSL/Git Bash)

- Directo con Compose
  - `cd ecl-architecture`
  - `docker compose up -d --build` (o `docker-compose up -d --build`)

Accesos por defecto (vía reverse proxy en el puerto 80):

- `http://localhost/` → Frontend Voluntario
- `http://localhost/admin/` → Frontend Admin
- `http://localhost/creador/` → Frontend Creador
- API backend: `http://localhost:3000`
- MongoDB: `localhost:27017`

Nota: los frontends también publican sus puertos (4200/4201/4202) para uso directo en desarrollo si lo necesitas.

## Variables de entorno

Edita `ecl-architecture/.env` (o copia desde `.env.example`). Principales variables:

- Puertos
  - `PROXY_PORT=80` (puerto publicado por Nginx; cambia a 8080 si el 80 está ocupado)
  - `API_PORT=3000`, `MONGO_PORT=27017`, `ADMIN_PORT=4200`, `VOLUNTARIO_PORT=4201`, `CREADOR_PORT=4202`
- API/seguridad
  - `API_NODE_ENV`, `API_MONGO_URI`, `JWT_SECRET`, `ALLOWED_ORIGINS`, `EMAIL_FROM`, `EMAIL_SERVICE`, `CLAVE_CORREO`, `BASE_URL`, `UPLOADS_DIR`
  - Logs API (defaults producción): `API_LOG_LEVEL=info`, `API_LOG_PRETTY=false`, `API_LOG_DESTINATION=` (ruta opcional de archivo), `API_LOG_HTTP=true`
- Mongo inicialización
  - `MONGO_INITDB_ROOT_USERNAME`, `MONGO_INITDB_ROOT_PASSWORD`, `MONGO_INITDB_DATABASE`, `MONGO_APP_USERNAME`, `MONGO_APP_PASSWORD`
- Frontends
  - `ADMIN_VITE_API_BASE_URL`, `VOLUNTARIO_VITE_API_BASE_URL`, `CREADOR_VITE_API_BASE_URL`
  - `ADMIN_VITE_BASE_PATH=/admin/` (prefijo base del Admin para funcionar tras `/admin/`)
  - `CREADOR_VITE_BASE_PATH=/creador/` (prefijo base del Creador para funcionar tras `/creador/`)

## Reverse proxy (Nginx)

El servicio `reverse-proxy` publica el puerto `PROXY_PORT` y enruta por rutas:

- `/` → `voluntario-app:4201`
- `/admin/` → `admin:4200`
- `/creador/` → `creador-app:4202`

La configuración se monta desde `nginx/conf.d/frontend.conf` y los servicios comparten la red `emergenciaschile-network`.

## Comandos útiles

```bash
# Logs de todos los servicios
docker compose logs -f

# Logs de un servicio
docker compose logs api

# Detener y limpiar
docker compose down

# Reconstruir un servicio
docker compose build --no-cache admin

# Shell dentro de un contenedor
docker compose exec api sh
```

## Solución de problemas

- Puerto 80 ocupado: cambia `PROXY_PORT` en `.env` (por ejemplo 8080) y vuelve a levantar.
- No se resuelven los frontends por rutas: verifica que `ADMIN_VITE_BASE_PATH=/admin/` y que reconstruiste la imagen del admin.
- Para `/creador/`: verifica que `CREADOR_VITE_BASE_PATH=/creador/` y recompila el servicio `creador-app`.
- CORS/ALLOWED_ORIGINS: asegúrate de incluir las URLs de acceso que uses (`http://localhost`, `http://localhost:8080`, etc.).

## Estado

- ✅ Reverse proxy por rutas (/, /admin/, /creador/)
- ✅ Variables centralizadas en `ecl-architecture/.env`
- ✅ Servicios en red compartida y listos para desarrollo
