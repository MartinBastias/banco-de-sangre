import { Router } from 'express';
import {
  manejadorListarBancosSangre,
  manejadorListarSolicitudes,
  manejadorObtenerSolicitudPorId,
  manejadorRegistrarSolicitud,
} from './solicitudes.controller.ts';

const enrutador = Router();

enrutador.get('/bancos', manejadorListarBancosSangre);
enrutador.post('/solicitudes', manejadorRegistrarSolicitud);
enrutador.get('/solicitudes', manejadorListarSolicitudes);
enrutador.get('/solicitudes/bancos', manejadorListarBancosSangre);
enrutador.get('/solicitudes/:id', manejadorObtenerSolicitudPorId);

export default enrutador;
