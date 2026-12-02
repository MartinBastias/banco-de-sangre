import { Router } from 'express';
import {
  manejadorConteoInventario,
  manejadorDarDeBajaUnidadInventario,
  manejadorListarInventario,
  manejadorObtenerUnidadInventario,
  manejadorRegistrarUnidadInventario,
} from './inventario.controller.ts';

const enrutador = Router();

enrutador.get('/inventario/conteo', manejadorConteoInventario);
enrutador.get('/inventario', manejadorListarInventario);
enrutador.post('/inventario', manejadorRegistrarUnidadInventario);
enrutador.get('/inventario/:id', manejadorObtenerUnidadInventario);
enrutador.patch('/inventario/:id/baja', manejadorDarDeBajaUnidadInventario);

export default enrutador;
