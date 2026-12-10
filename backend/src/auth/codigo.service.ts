import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

// Genera y valida el codigo de 6 digitos que se envia al correo.
// En la base solo se guarda el resumen HMAC-SHA-256, nunca el codigo.
@Injectable()
export class CodigoService {
  constructor(private readonly config: ConfigService) {}

  generar(): string {
    // randomInt usa el generador seguro de crypto (no Math.random)
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  resumen(codigo: string): string {
    const pepper = this.config.getOrThrow<string>('OTP_PEPPER');
    return createHmac('sha256', pepper).update(codigo).digest('hex');
  }

  coincide(codigo: string, resumen: string): boolean {
    if (!/^\d{6}$/.test(codigo) || !/^[a-f0-9]{64}$/.test(resumen))
      return false;
    const calculado = Buffer.from(this.resumen(codigo), 'hex');
    const guardado = Buffer.from(resumen, 'hex');
    // comparacion en tiempo constante para no dar pistas por el tiempo de respuesta
    return timingSafeEqual(calculado, guardado);
  }
}
