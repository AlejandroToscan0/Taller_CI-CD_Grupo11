import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Rol } from './entities/rol.entity.js';

@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly rolRepository: Repository<Rol>,
  ) {}

  // registra un rol nuevo (Operador, Cliente, ...)
  async create(datos: Pick<Rol, 'nombre'> & Partial<Rol>) {
    const rol = this.rolRepository.create(datos);
    try {
      return await this.rolRepository.save(rol);
    } catch (error) {
      // el nombre del rol es UNIQUE: PostgreSQL responde con el codigo 23505
      const codigo = (
        error as QueryFailedError & { driverError?: { code?: string } }
      ).driverError?.code;
      if (error instanceof QueryFailedError && codigo === '23505') {
        throw new ConflictException(
          `Ya existe un rol con el nombre ${rol.nombre}`,
        );
      }
      throw error;
    }
  }

  findAll() {
    return this.rolRepository.find({ order: { nombre: 'ASC' } });
  }
}
