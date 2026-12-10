import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service.js';
import { Limite } from './limite.guard.js';
import { RegistroDto } from './dto/registro.dto.js';
import { VerificarDto } from './dto/verificar.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ReenviarDto } from './dto/reenviar.dto.js';
import { Roles } from './roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Post('registro')
  @Limite(3)
  registro(@Body() dto: RegistroDto) {
    return this.service.registrar(dto);
  }

  @Post('verificar')
  @Limite(8)
  verificar(@Body() dto: VerificarDto) {
    return this.service.verificar(dto);
  }

  @Post('reenviar')
  @Limite(3)
  reenviar(@Body() dto: ReenviarDto) {
    return this.service.reenviar(dto.username);
  }

  @Post('login')
  @Limite(10)
  login(@Body() dto: LoginDto) {
    return this.service.login(dto);
  }

  @Get('perfil')
  @UseGuards(AuthGuard('jwt'))
  perfil(@Req() req: { user: unknown }) {
    return req.user;
  }

  @Get('admin/usuarios')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMINISTRADOR')
  usuarios() {
    return this.service.listarUsuarios();
  }
}
