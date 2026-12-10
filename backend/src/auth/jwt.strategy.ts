import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DataSource, Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity.js';

type PayloadJwt = { sub: string; username: string };

// Valida el token Bearer: Passport revisa la firma y el vencimiento,
// y aqui se confirma que la cuenta siga activa y se leen los roles actuales.
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(Usuario) private readonly usuarios: Repository<Usuario>,
    private readonly db: DataSource,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: PayloadJwt) {
    const usuario = await this.usuarios.findOneBy({ id_usuario: payload.sub });
    if (!usuario || !usuario.estado || !usuario.correo_verificado) {
      throw new UnauthorizedException('Cuenta no disponible');
    }
    // los roles se consultan en cada peticion, asi un cambio de rol aplica sin nuevo login
    const filas: Array<{ nombre: string }> = await this.db.query(
      `SELECT r.nombre FROM usuario_rol ur
       JOIN rol r ON r.id_rol = ur.id_rol
       WHERE ur.id_usuario = $1 AND ur.estado = TRUE AND r.estado = TRUE`,
      [usuario.id_usuario],
    );
    return {
      id_usuario: usuario.id_usuario,
      username: usuario.username,
      roles: filas.map((f) => f.nombre),
    };
  }
}
