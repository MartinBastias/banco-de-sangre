import { Router } from 'express';
import {
  manejadorListarBancosSangre,
  manejadorListarSolicitudes,
  manejadorRegistrarSolicitud,
} from './solicitudes.controller.ts';

const enrutador = Router();

enrutador.post('/solicitudes', manejadorRegistrarSolicitud);
enrutador.get('/solicitudes', manejadorListarSolicitudes);
enrutador.get('/solicitudes/bancos', manejadorListarBancosSangre);

export default enrutador;
