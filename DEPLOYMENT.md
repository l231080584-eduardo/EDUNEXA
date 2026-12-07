# Despliegue de EDUNEXA

La publicación usa dos servicios del mismo proyecto de Vercel: el frontend Vite y la API Spring Boot en una sola imagen Java. La API conserva la ruta `/api/v1`; el rewrite de Vercel enruta `/api/*` al servicio Java y el resto al frontend.

## Variables privadas de producción

Configura estas variables en Vercel, en el entorno Production. No las guardes en GitHub ni en archivos del frontend:

| Variable | Valor |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `production` |
| `SUPABASE_DB_URL` | URL JDBC del **Session pooler**, copiada desde Supabase > Connect; debe usar el puerto `5432` y `sslmode=require`. |
| `SUPABASE_DB_USERNAME` | Usuario que muestra Supabase Connect para ese pooler. |
| `SUPABASE_DB_PASSWORD` | Contraseña de la base de datos de Supabase. |
| `APP_AUTH_SECRET` | Cadena aleatoria privada de al menos 32 bytes; firma las sesiones de EDUNEXA. |
| `CORS_ORIGIN` | Origen HTTPS de producción de Vercel, sin ruta ni `/` final. |

La migración crea el esquema privado `app`; al iniciar, Spring crea o actualiza las tablas ahí. El rol de conexión necesita ser el propietario de ese esquema. La API no requiere exponer las tablas de EDUNEXA mediante Supabase Data API.

## Verificación después de configurar las variables

1. Confirma que `/api/v1/health` responda HTTP 200.
2. Crea una cuenta de prueba, cierra sesión y vuelve a entrar.
3. Completa mini-test, juego y caso vocacional; confirma que llegue a resultados y que el resultado se guarde.
4. Abre el catálogo regional y confirma que las instituciones correspondan a CDMX y Estado de México.

El despliegue no se considera funcional hasta que estas verificaciones pasen con las variables reales de Supabase.
