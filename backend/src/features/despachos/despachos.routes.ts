import { Router } from 'express';
import {
  manejadorObtenerDetalleDespacho,
  manejadorResolverDespacho,
} from './despachos.controller.ts';

const enrutador = Router();

enrutador.get('/despachos/solicitudes/:id', manejadorObtenerDetalleDespacho);
enrutador.post('/despachos/solicitudes/:id/resolver', manejadorResolverDespacho);

export default enrutador;
