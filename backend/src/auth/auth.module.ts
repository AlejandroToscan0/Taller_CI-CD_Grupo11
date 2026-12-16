import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from './entities/usuario.entity.js';
import { UsuarioRol } from './entities/usuario-rol.entity.js';
import { VerificacionUsuario } from './entities/verificacion-usuario.entity.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { CodigoService } from './codigo.service.js';
import { MailService } from './mail.service.js';
import { RolesGuard } from './roles.guard.js';
import { LimiteGuard } from './limite.guard.js';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([Usuario, UsuarioRol, VerificacionUsuario]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    // la clave se lee del .env (JWT_SECRET); el token dura 30 minutos
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '30m' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    CodigoService,
    MailService,
    JwtStrategy,
    RolesGuard,
    { provide: APP_GUARD, useClass: LimiteGuard },
  ],
})
export class AuthModule {}
