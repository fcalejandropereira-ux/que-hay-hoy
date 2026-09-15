# Modelo de seguridad

> **Regla fundamental: nunca confiar en el frontend para autorización.**
> Ocultar un botón no es seguridad. Si un dato no debe verse, la base de datos
> debe negarse a devolverlo.

Estado: la Fase 1 ha implementado la primera parte de este modelo — `profiles`,
`platform_admins` y el bucket `avatars`. El resto describe cómo deben
construirse las tablas de las fases siguientes.

---

## 1. Dónde vive la autorización

La frontera de seguridad es **PostgreSQL con Row Level Security**, no la
aplicación. Toda tabla que se cree debe:

1. Crearse con `ENABLE ROW LEVEL SECURITY`.
2. Tener políticas explícitas de `SELECT`, `INSERT`, `UPDATE` y `DELETE`.
3. No tener ninguna ruta de acceso que dependa de que el cliente se porte
   bien.

Sin política, no hay acceso: ese es el estado por defecto correcto.

Las comprobaciones en layouts y componentes (redirigir a `/login`, esconder
acciones) existen para dar **buena experiencia de usuario**, no para proteger
datos. Son defensa en profundidad.

---

## 2. Las claves

| Clave                             | Visibilidad | Salta RLS | Uso                  |
| --------------------------------- | ----------- | --------- | -------------------- |
| Publicable (`sb_publishable_...`) | Pública     | No        | Navegador y servidor |
| Secreta / `service_role`          | **Secreta** | **Sí**    | Nada, por ahora      |

La clave publicable viaja al navegador y eso es correcto: por sí sola no
concede ningún permiso más allá de lo que las políticas RLS permitan al rol
anónimo o al usuario autenticado.

La clave secreta **ignora por completo RLS**. Hoy no se usa en el proyecto.
Cuando alguna tarea de administración la necesite:

- Debe vivir solo en variables de entorno del servidor (nunca `NEXT_PUBLIC_*`).
- Debe importarse únicamente desde módulos marcados con `import "server-only"`.
- Debe usarse en el menor número posible de operaciones, cada una revisada.

---

## 3. Reglas de autorización del producto

Estas son las reglas que las políticas deberán implementar.

**Usuarios**

- Un usuario solo puede leer y modificar su propio perfil, sus preferencias y
  sus interacciones (guardados, seguimientos).
- Los datos públicos de un perfil (nombre visible, avatar) pueden ser visibles;
  el resto no.

**Negocios**

- Un negocio solo puede ser modificado por los usuarios que sean miembros de
  ese negocio, a través de la tabla `business_members`.
- **No** existe un `business_id` dentro del usuario: la relación es
  muchos-a-muchos y con rol (`owner`, `manager`, `editor`). Ver
  [`decisions/0003-usuarios-y-negocios.md`](decisions/0003-usuarios-y-negocios.md).
- Un negocio solo puede crear productos, publicaciones y promociones que le
  pertenezcan a él mismo.

**Público**

- Los visitantes sin sesión solo pueden leer contenido público y aprobado:
  negocios en estado `approved`, y sus productos y publicaciones activas.
- Un negocio en estado `pending`, `rejected` o `suspended` no es visible para
  el público, pero sí para sus propios miembros y para los administradores.

**Administradores**

- El rol de administrador se comprueba en la base de datos, no por un valor
  que el cliente pueda enviar.
- Las acciones de moderación quedan registradas para poder auditarlas.

---

## 4. Storage

Los buckets previstos (`avatars`, `business-logos`, `business-covers`,
`product-images`, `post-images`) son de lectura pública, pero la escritura se
restringe con políticas:

- Un usuario solo puede escribir en su propia carpeta de `avatars`.
- Un miembro de un negocio solo puede escribir en las carpetas de ese negocio:
  la ruta del archivo incluye el `business_id` y la política lo verifica.
- Límites de tamaño y de tipo MIME por bucket.

No subir a Storage nada que deba ser privado sin antes cambiar el bucket a
privado y servirlo con URLs firmadas.

---

## 5. Datos personales y privacidad

El producto ofrecerá a los negocios datos de audiencia (rangos de edad,
intereses, zonas, horarios). Esos datos se exponen siempre **agregados**:

- Nunca se muestra a un negocio qué usuario concreto vio o guardó su contenido.
- Los umbrales mínimos de agregación se definirán en la Fase 6 (Analytics)
  para evitar la reidentificación cuando hay pocos usuarios.

La tabla de eventos guardará el identificador de usuario para poder construir
recomendaciones, pero ese acceso queda restringido por RLS al propio usuario y
a procesos del servidor: un negocio nunca lee filas individuales.

---

## 6. Checklist para cada fase nueva

Antes de dar una fase por terminada:

- [ ] Toda tabla nueva tiene RLS activado y políticas explícitas.
- [ ] Se ha probado el acceso como usuario anónimo, como usuario ajeno y como
      propietario legítimo.
- [ ] Ninguna Server Action confía en un identificador enviado por el cliente
      sin verificar la pertenencia.
- [ ] Ningún secreto ha entrado en una variable `NEXT_PUBLIC_*`.
- [ ] Los advisors de seguridad de Supabase no reportan problemas nuevos.

---

## 7. Qué está implementado hoy (Fase 1)

**Tablas**

| Tabla             | RLS | Políticas                                                              |
| ----------------- | --- | ---------------------------------------------------------------------- |
| `profiles`        | Sí  | SELECT, INSERT y UPDATE, siempre sobre la propia fila                  |
| `platform_admins` | Sí  | Ninguna, y privilegios revocados: nadie accede con la clave publicable |

No hay política de DELETE en `profiles`: el perfil se borra en cascada al
eliminar la cuenta en `auth.users`.

**Storage**

El bucket `avatars` es de lectura pública y de escritura restringida: la ruta
del archivo empieza por el id del usuario y la política comprueba esa primera
carpeta. Límite de 2 MB y solo JPG, PNG o WebP, tanto en el bucket como en la
validación de la Server Action.

**Comprobado con pruebas reales contra la API**

- Un visitante sin sesión no obtiene ninguna fila de `profiles`.
- Un usuario autenticado solo ve su propio perfil.
- Un usuario no puede modificar el perfil de otro: la actualización afecta a
  cero filas, sin error engañoso.
- `platform_admins` responde "permission denied" a un usuario autenticado.
- `is_platform_admin` ya no existe como endpoint RPC (404).
- `?next=https://otro-sitio` en el login se descarta: no hay redirector
  abierto.

**Avisos de los advisors aceptados a propósito**

- `platform_admins` tiene RLS sin políticas. Es justo lo que se busca:
  denegar todo acceso desde el cliente.
- La clave foránea `platform_admins.granted_by` no tiene índice. La tabla
  tendrá unas pocas filas; un índice ahí no aporta nada.

**Pendiente antes de producción**

- Proveedor de correo real. El SMTP integrado de Supabase está limitado a unos
  pocos envíos por hora y no sirve para usuarios reales.
- Borrar las cuentas de prueba creadas por `supabase/seed-dev.sql`.
- Revisar la política de contraseñas y activar la protección contra
  contraseñas filtradas en Supabase Auth.
