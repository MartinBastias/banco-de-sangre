import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgTable,
  real,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const donantes = pgTable('donantes', {
  rut: text('rut').primaryKey(),
  fechaCreacion: timestamp('fecha_creacion', { withTimezone: true }).defaultNow(),
});

export const citas = pgTable(
  'citas',
  {
    id: integer('id').generatedByDefaultAsIdentity().primaryKey(),
    rut: text('rut').notNull(),
    sede: text('sede').notNull(),
    fecha: text('fecha').notNull(),
    hora: text('hora').notNull(),
    estado: text('estado').default('agendada'),
    fechaCreacion: timestamp('fecha_creacion', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    check(
      'citas_estado_check',
      sql`${table.estado} IN ('agendada', 'cancelada', 'realizada')`,
    ),
  ],
);

export const fichasMedicas = pgTable(
  'ficha_medica',
  {
    rut: text('rut').primaryKey(),
    peso: real('peso'),
    estadoClinico: text('estado_clinico'),
    tipoSangre: text('tipo_sangre'),
    fechaElegibilidad: text('fecha_elegibilidad'),
    observaciones: text('observaciones'),
    fechaActualizacion: timestamp('fecha_actualizacion', {
      withTimezone: true,
    }).defaultNow(),
  },
  (table) => [
    check(
      'ficha_medica_estado_clinico_check',
      sql`${table.estadoClinico} IS NULL OR ${table.estadoClinico} IN ('Apto', 'Diferido temporalmente', 'Excluyente')`,
    ),
  ],
);

export const donaciones = pgTable(
  'donaciones',
  {
    id: integer('id').generatedByDefaultAsIdentity().primaryKey(),
    rut: text('rut')
      .notNull()
      .references(() => donantes.rut),
    idBolsa: text('id_bolsa').notNull().unique(),
    tipoSangre: text('tipo_sangre').notNull(),
    mlExtraidos: integer('ml_extraidos').notNull(),
    fechaDonacion: timestamp('fecha_donacion', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check(
      'donaciones_ml_extraidos_check',
      sql`${table.mlExtraidos} >= 50 AND ${table.mlExtraidos} <= 1000`,
    ),
    check(
      'donaciones_tipo_sangre_check',
      sql`${table.tipoSangre} IN ('O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-')`,
    ),
  ],
);

export const solicitudesSangre = pgTable(
  'solicitudes_sangre',
  {
    id: integer('id').generatedByDefaultAsIdentity().primaryKey(),
    codigoSolicitud: text('codigo_solicitud').notNull().unique(),
    hospitalSolicitante: text('hospital_solicitante').notNull(),
    bancoCodigo: text('banco_codigo').notNull(),
    bancoNombre: text('banco_nombre').notNull(),
    tiposSangre: text('tipos_sangre').array().notNull(),
    cantidadMl: integer('cantidad_ml').notNull(),
    unidadSolicitada: text('unidad_solicitada').notNull().default('ml'),
    cantidadOriginal: real('cantidad_original').notNull(),
    observaciones: text('observaciones'),
    estado: text('estado').notNull().default('Pendiente'),
    fechaRealizacion: text('fecha_realizacion').notNull(),
    fechaCreacion: timestamp('fecha_creacion', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check(
      'solicitudes_sangre_cantidad_ml_check',
      sql`${table.cantidadMl} >= 50 AND ${table.cantidadMl} <= 50000`,
    ),
    check(
      'solicitudes_sangre_unidad_check',
      sql`${table.unidadSolicitada} IN ('ml', 'L')`,
    ),
    check(
      'solicitudes_sangre_estado_check',
      sql`${table.estado} IN ('Pendiente', 'En revisión', 'Aceptado', 'Rechazado', 'Aprobada', 'Despachada', 'Rechazada')`,
    ),
    check(
      'solicitudes_sangre_tipos_check',
      sql`cardinality(${table.tiposSangre}) >= 1 AND ${table.tiposSangre} <@ ARRAY['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']::text[]`,
    ),
  ],
);
