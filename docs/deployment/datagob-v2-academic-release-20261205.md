# ATLAS DataGob V2.0 — cierre académico UPN

Fecha de validación: 5 de diciembre de 2026 (Lima).

## Línea base publicada

- Rama de mejora visual: `feat/datagob-v2-frontend`.
- Rama congelada del código presentado: `release/v2.0-academico`.
- Commit de aplicación desplegado: `cc3a08f764ca6f08c567f99b61bed15d8fae0f3d`.
- PR de seguimiento: [#66](https://github.com/JuliusCordova/portafoliodatagob/pull/66), sin fusionar con main.
- Servicio independiente: `atlas-datagob-web-v2-preview`, región `us-central1`.
- URL de acceso autenticado: https://atlas-datagob-web-v2-preview-913797829604.us-central1.run.app
- Imagen: `atlas-datagob-web:v2-preview-cc3a08f764ca`.
- Digest de imagen informado por Cloud Build: `sha256:cd12f0745b18a076bee5ac8027088f7f6129e083974a879304b93618675bc62a`.
- Revisión activa confirmada: `atlas-datagob-web-v2-preview-00005-q9z`.

## Cambios funcionales y visuales

Dashboard inicial, bandeja independiente con búsqueda, paginación y filtros por estados del ciclo de vida, prioridad, área, dominio, fecha y hora de Lima. Ranking Top 10, detalle de demandas y KPI adaptables. Navegación lateral y catálogo de Patrones y Políticas sin menú duplicado; conservación del CRUD gobernado, versiones y auditoría existentes. Se conservan los módulos de intake, evaluación, comité, revisión ejecutiva, seguimiento y gobierno de IA.

## Evidencia de validación

- GitHub Actions del commit desplegado: [Web build](https://github.com/JuliusCordova/portafoliodatagob/actions/runs/47536443975), [API tests](https://github.com/JuliusCordova/portafoliodatagob/actions/runs/47536443993), [Container build](https://github.com/JuliusCordova/portafoliodatagob/actions/runs/47536444012), [Deploy scripts](https://github.com/JuliusCordova/portafoliodatagob/actions/runs/47536444088): success.
- Cloud Build `4c191e83-fa3f-4413-987e-65bd13d2bf1f`: SUCCESS (1m56s), según salida de Cloud Shell.
- Capturas y salidas de consola aportadas durante la validación: dashboard con 102 demandas, 43 evaluadas, 9 rechazadas, score promedio 3.89 y VAN registrado USD 2,250,000; catálogo de políticas con 7 activas, sin borradores ni retiradas. El VAN es un dato registrado del portafolio de demostración, no un beneficio económico realizado.
- Acceso directo desde navegador confirmado tras habilitar IAP, configurar OAuth personalizado y autorizar la cuenta del responsable. La respuesta HTTP 302 hacia Google y la captura de la sesión autenticada acreditan el flujo de acceso. No se incluyen credenciales, secretos ni tokens.
- El frontend V1 y las configuraciones de la API existente permanecieron intactos según las comprobaciones del script de despliegue. Se reutiliza también el servicio administrativo de gobierno.

## Seguridad y alcance

IAP protege el acceso externo; el perfil interno del piloto sigue siendo estático y privilegiado, compartido por quienes tengan acceso efectivo. No equivale a RBAC individual. Mantener acceso restringido, sin publicación anónima; no ampliar usuarios sin revisar autorización. No se certifican pruebas de escritura de todos los módulos ni seguridad productiva. La rama de release congela el código desplegado; esta nota documental no requiere recompilación ni despliegue. Las configuraciones OAuth e IAM se administran en Google Cloud, no en Git.

