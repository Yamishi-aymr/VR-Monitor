
# Instituto Tecnológico de Pachuca

## Ingeniería en tecnologías de la Información y Comunicaciones

### Desarrollo de ambientes virtuales

Profesor: **Víctor Manuel Pinedo Fernández**

Autor: **Alicia Yamileth Mariano Reséndiz**

Fecha: **30/11/2026**

# Interacción Virtual – Monitor 3.3

## Descripción

Aplicación web independiente que permite supervisar en tiempo real los resultados de clasificación de objetos realizados en el Aula Virtual de la Práctica 3.3.

## Funcionalidades

- Visualización de aciertos, errores, precisión y progreso global.
- Seguimiento de los cuatro contenedores.
- Consulta de los últimos 10 intentos.
- Visualización de intentos anteriores.
- Actualización automática mediante WebSockets seguros (WSS).
- Indicadores de conexión de API REST, MySQL y WebSocket.
- Diseño responsivo para computadoras y dispositivos móviles.

## Tecnologías utilizadas

- HTML5 y CSS3.
- Bootstrap 5.
- JavaScript ES Modules.
- Fetch API y Async/Await.
- API REST con FastAPI.
- WebSockets seguros (WSS).
- MySQL 8 en AWS RDS.

## Arquitectura

El Monitor obtiene información del backend mediante solicitudes HTTPS y recibe notificaciones de actualización mediante WSS. Los resultados se almacenan en MySQL RDS.

**Flujo de comunicación:**

Monitor → API REST → Backend EC2 → MySQL RDS

Monitor ↔ WebSocket seguro (WSS) ↔ Backend EC2

## Configuración

Las direcciones del backend se encuentran en:

`js/config.js`

- API REST: `https://vr-allicia.duckdns.org/api`
- WebSocket: `wss://vr-allicia.duckdns.org/ws/monitor`

## Publicación

La aplicación se encuentra preparada para publicarse mediante **GitHub Pages**, utilizando HTTPS.

## Seguridad

- Comunicación mediante HTTPS y WSS.
- Conexión a MySQL exclusivamente desde el backend.
- Sin credenciales ni contraseñas en el frontend.
- Validación de origen y configuración CORS en el backend.
