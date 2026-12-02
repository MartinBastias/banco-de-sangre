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
    sede: text('sede').notNull().default('cpp'),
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
    check(
      'donaciones_sede_check',
      sql`${table.sede} IN ('cpp', 'spp', 'higueras', 'biobio', 'los-angeles')`,
    ),
  ],
);

export const inventarioSangre = pgTable(
  'inventario_sangre',
  {
    id: integer('id').generatedByDefaultAsIdentity().primaryKey(),
    idBolsa: text('id_bolsa')
      .notNull()
      .unique()
      .references(() => donaciones.idBolsa),
    sede: text('sede').notNull(),
    tipoSangre: text('tipo_sangre').notNull(),
    mlCantidad: integer('ml_cantidad').notNull(),
    estado: text('estado').notNull().default('disponible'),
    motivoBaja: text('motivo_baja'),
    fechaBaja: timestamp('fecha_baja', { withTimezone: true }),
    fechaIngreso: timestamp('fecha_ingreso', { withTimezone: true })
      .defaultNow()
      .notNull(),
    fechaVencimiento: timestamp('fecha_vencimiento', { withTimezone: true })
      .notNull(),
  },
  (table) => [
    check(
      'inventario_sangre_ml_cantidad_check',
      sql`${table.mlCantidad} >= 50 AND ${table.mlCantidad} <= 1000`,
    ),
    check(
      'inventario_sangre_tipo_sangre_check',
      sql`${table.tipoSangre} IN ('O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-')`,
    ),
    check(
      'inventario_sangre_sede_check',
      sql`${table.sede} IN ('cpp', 'spp', 'higueras', 'biobio', 'los-angeles')`,
    ),
    check(
      'inventario_sangre_estado_check',
      sql`${table.estado} IN ('disponible', 'descartada', 'despachada')`,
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
