import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

// Limite de peticiones por IP y ruta (reemplaza a @nestjs/throttler, que es
// CommonJS y no carga en Jest con modulos ESM). Se guarda en memoria.
const LIMITE = 'limite_peticiones';
type Regla = { limite: number; ventanaMs: number };

export const Limite = (limite: number, ventanaMs = 60_000) =>
  SetMetadata(LIMITE, { limite, ventanaMs } satisfies Regla);

@Injectable()
export class LimiteGuard implements CanActivate {
  private readonly registros = new Map<
    string,
    { inicio: number; total: number }
  >();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const regla = this.reflector.getAllAndOverride<Regla>(LIMITE, [
      context.getHandler(),
      context.getClass(),
    ]) ?? { limite: 60, ventanaMs: 60_000 };
    const req = context.switchToHttp().getRequest<{
      ip?: string;
      method: string;
      originalUrl: string;
      route?: { path?: string };
    }>();
    const clave = `${req.ip}:${req.method}:${req.route?.path ?? req.originalUrl}`;
    const ahora = Date.now();
    const registro = this.registros.get(clave);
    if (!registro || ahora - registro.inicio >= regla.ventanaMs) {
      this.registros.set(clave, { inicio: ahora, total: 1 });
      return true;
    }
    registro.total += 1;
    if (registro.total > regla.limite) {
      throw new HttpException(
        'Demasiadas solicitudes, intente de nuevo en un minuto',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
