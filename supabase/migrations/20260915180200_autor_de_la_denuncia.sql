-- ===========================================================================
-- Fase 7 — El autor de una denuncia se rellena solo
--
-- `content_reports.reported_by` es `not null` y no está en el GRANT de
-- inserción, que es justo lo que queremos: nadie puede firmar una denuncia en
-- nombre de otro. El efecto secundario es que el tipo generado la declara
-- obligatoria, así que la aplicación tendría que mandar un valor que el
-- servidor va a rechazar por falta de privilegio.
--
-- La salida no es castear el tipo en TypeScript para que compile —eso es
-- escribir una mentira en el código— sino darle a la columna un valor por
-- defecto. Así la columna se omite de verdad en el INSERT y el tipo generado
-- pasa a ser opcional, que es la descripción correcta de lo que ocurre.
--
-- El trigger sigue donde estaba: el DEFAULT solo actúa cuando la columna se
-- omite, y el trigger además impide que un valor explícito se cuele si algún
-- día se concediera el privilegio por error.
-- ===========================================================================

alter table public.content_reports
  alter column reported_by set default auth.uid();
