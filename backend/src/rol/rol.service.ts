import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Rol } from './entities/rol.entity.js';

// datos que recibe el servicio (no se usan DTOs en este modulo)
export type DatosRol = Pick<Rol, 'nombre'> & Partial<Omit<Rol, 'id_rol'>>;

@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly rolRepository: Repository<Rol>,
  ) {}

  // registra un rol nuevo (Operador, Cliente, ...)
  async create(datos: DatosRol) {
    const rol = this.rolRepository.create(datos);
    return this.guardar(rol);
  }

  findAll() {
    return this.rolRepository.find({ order: { nombre: 'ASC' } });
  }

  async findOne(id: string) {
    const rol = await this.rolRepository.findOneBy({ id_rol: id });
    if (!rol) {
      throw new NotFoundException(`No existe el rol con id ${id}`);
    }
    return rol;
  }

  async update(id: string, datos: Partial<Omit<Rol, 'id_rol'>>) {
    const rol = await this.findOne(id);
    this.rolRepository.merge(rol, datos);
    return this.guardar(rol);
  }

  async remove(id: string) {
    const rol = await this.findOne(id);
    await this.rolRepository.remove(rol);
    return { mensaje: `Rol ${id} eliminado` };
  }

  // el nombre del rol es UNIQUE: PostgreSQL responde con el codigo 23505
  private async guardar(rol: Rol) {
    try {
      return await this.rolRepository.save(rol);
    } catch (error) {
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
}
