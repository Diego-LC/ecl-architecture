# EmergenciasChile - Sistema de Gestión de Emergencias

Este proyecto es un sistema completo para la gestión de emergencias en Chile, que incluye una API backend, una aplicación de administración y una base de datos MongoDB.

## 🏗️ Arquitectura

- **Backend API** (`ecl-api/`): Servidor Node.js/Express que proporciona endpoints REST
- **Aplicación Admin** (`ecl-app-admin/`): Interfaz Vue.js para administración del sistema
- **Base de Datos** (`ecl-api/ecl-database/`): MongoDB para almacenamiento de datos
- **Orquestación** (`ecl-architecture/`): Docker Compose principal y configuración global
- **Red Docker**: Todos los servicios se comunican a través de la red `emergenciaschile-network`

## 🚀 Inicio Rápido

### Prerrequisitos

- Docker y Docker Compose
- Git

### Instalación y Ejecución

1. **Clonar el repositorio** (si no está hecho):

   ```bash
   git clone <url-del-repositorio>
   cd emergenciaschile
   ```

2. **Crear la red Docker** (si no existe):

   ```bash
   docker network create emergenciaschile-network
   ```

3. **Iniciar todos los servicios**:

    ```bash
    cd ecl-architecture
    docker-compose up --build
    ```

   Los servicios estarán disponibles en:
   - **Aplicación Admin**: <http://localhost:4200>
   - **API Backend**: <http://localhost:3000>
   - **MongoDB**: localhost:27017

### Servicios Individuales

Si necesitas ejecutar servicios específicos:

```bash
# Solo la aplicación admin
docker-compose up admin --build

# Solo la API
docker-compose up api --build

# Solo la base de datos
docker-compose up mongodb --build
```

## ⚙️ Configuración

### Variables de Entorno

El archivo `.env` en `ecl-architecture/` contiene la configuración principal:

```env
# Puertos de exposición
API_PORT=3000
ADMIN_PORT=4200

# Configuración de la aplicación admin
VITE_API_BASE_URL=http://api:3000
```

**Nota**: La aplicación admin lee la URL de la API desde la variable de entorno `VITE_API_BASE_URL`. En desarrollo con Docker, usa `http://api:3000` para comunicación interna entre contenedores. Para desarrollo local fuera de Docker, usa `http://localhost:3000`.

### Configuración de Servicios

Cada servicio tiene su propia configuración:

- **API** (`ecl-api/.env`): Configuración de MongoDB, JWT, correo
- **Admin** (`ecl-app-admin/ecl-app-admin-ui/.env`): URL de la API

## 🔧 Desarrollo

### Estructura del Proyecto

``` md
emergenciaschile/
├── ecl-architecture/     # Orquestación y configuración principal
│   ├── docker-compose.yml
│   └── .env
├── ecl-api/              # API Backend (Node.js)
│   └── ecl-database/     # Configuración MongoDB
├── ecl-app-admin/        # Aplicación Admin (Vue.js)
└── README.md
```

### Comandos Útiles

```bash
# Ver logs de todos los servicios
docker-compose logs

# Ver logs de un servicio específico
docker-compose logs api

# Detener todos los servicios
docker-compose down

# Reconstruir un servicio específico
docker-compose build --no-cache admin

# Ejecutar comandos dentro de un contenedor
docker-compose exec api sh
```

## 🌐 Acceso a la Aplicación

Una vez que todos los servicios estén ejecutándose:

1. Abre tu navegador y ve a: <http://localhost:4200>
2. La aplicación admin se conectará automáticamente a la API
3. La API se conectará a la base de datos MongoDB

## 🔒 Credenciales por Defecto

- **MongoDB**:
  - Usuario: `emergencias_user`
  - Contraseña: `emergencias_pass`
  - Base de datos: `emergenciaschile`

## 🛠️ Solución de Problemas

### Problemas Comunes

1. **Puerto ocupado**: Cambia los puertos en el archivo `.env`
2. **Red Docker no existe**: Crea la red manualmente con `docker network create emergenciaschile-network`
3. **Errores de conexión**: Asegúrate de que todos los servicios estén en la misma red Docker

### Verificación de Servicios

```bash
# Verificar que los contenedores estén corriendo
docker-compose ps

# Verificar logs si hay errores
docker-compose logs [nombre-del-servicio]
```

## 📊 Estado de los Servicios

- ✅ **Configuración completa**: Variables de entorno y Docker Compose configurados
- ✅ **Comunicación interna**: Servicios conectados a través de la red Docker
- ✅ **URLs dinámicas**: La aplicación admin usa variables de entorno para conectarse a la API
