import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Rol } from './entities/rol.entity.js';
import type { DatosRol } from './rol.service.js';
import { RolService } from './rol.service.js';

// Rutas del CRUD de rol, protegidas igual que persona (solo ADMINISTRADOR)
@Controller('rol')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('ADMINISTRADOR')
export class RolController {
  constructor(private readonly rolService: RolService) {}

  @Post()
  create(@Body() datos: DatosRol) {
    return this.rolService.create(datos);
  }

  @Get()
  findAll() {
    return this.rolService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() datos: Partial<Omit<Rol, 'id_rol'>>,
  ) {
    return this.rolService.update(id, datos);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolService.remove(id);
  }
}
