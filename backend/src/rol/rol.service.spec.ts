import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Rol } from './entities/rol.entity.js';
import { RolService } from './rol.service.js';

// Repositorio simulado de TypeORM: las pruebas no usan PostgreSQL
type RepoMock = {
  create: jest.Mock<(datos: Partial<Rol>) => Partial<Rol>>;
  save: jest.Mock<(rol: Rol) => Promise<Rol>>;
  find: jest.Mock<(opciones?: object) => Promise<Rol[]>>;
  findOneBy: jest.Mock<(where: Partial<Rol>) => Promise<Rol | null>>;
  merge: jest.Mock<(rol: Rol, datos: Partial<Rol>) => Rol>;
  remove: jest.Mock<(rol: Rol) => Promise<Rol>>;
};

// error que devuelve PostgreSQL cuando se repite un valor UNIQUE
const errorDuplicado = () =>
  new QueryFailedError(
    'INSERT INTO rol',
    [],
    Object.assign(new Error('duplicate key'), { code: '23505' }),
  );

describe('RolService', () => {
  let service: RolService;
  let repo: RepoMock;

  const id = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

  const datos = {
    nombre: 'Operador',
    descripcion: 'Atiende las solicitudes de credito',
  };

  const rol: Rol = {
    id_rol: id,
    nombre: 'Operador',
    descripcion: 'Atiende las solicitudes de credito',
    estado: true,
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      // merge copia los cambios sobre el objeto, igual que TypeORM
      merge: jest.fn((destino: Rol, cambios: Partial<Rol>) =>
        Object.assign(destino, cambios),
      ),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolService,
        { provide: getRepositoryToken(Rol), useValue: repo },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  it('R01: crea y guarda un rol', async () => {
    // ARRANGE
    const rolCreado = structuredClone(datos);
    repo.create.mockReturnValue(rolCreado);
    repo.save.mockResolvedValue(rol);

    // ACT
    const resultado = await service.create(datos);

    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(datos);
    expect(repo.save.mock.calls[0][0]).toBe(rolCreado);
    expect(resultado).toEqual(rol);
  });

  it('R02: rechaza un nombre de rol repetido con 409', async () => {
    // ARRANGE
    repo.create.mockReturnValue(structuredClone(datos));
    repo.save.mockRejectedValue(errorDuplicado());

    // ACT
    const promesa = service.create(datos);

    // ASSERT
    await expect(promesa).rejects.toThrow(ConflictException);
    await expect(promesa).rejects.toThrow(
      'Ya existe un rol con el nombre Operador',
    );
  });

  it('R03: deja pasar un error de base de datos que no es duplicado', async () => {
    // ARRANGE
    repo.create.mockReturnValue(structuredClone(datos));
    const errorConexion = new Error('conexion rechazada');
    repo.save.mockRejectedValue(errorConexion);

    // ACT
    const promesa = service.create(datos);

    // ASSERT
    await expect(promesa).rejects.toBe(errorConexion);
  });

  it('R04: lista los roles ordenados por nombre', async () => {
    // ARRANGE
    const cliente: Rol = { ...rol, id_rol: 'otro-id', nombre: 'Cliente' };
    repo.find.mockResolvedValue([cliente, rol]);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledWith({ order: { nombre: 'ASC' } });
    expect(resultado).toHaveLength(2);
  });

  it('R05: devuelve un rol cuando el id existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(structuredClone(rol));

    // ACT
    const resultado = await service.findOne(id);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
    expect(resultado).toEqual(rol);
  });

  it('R06: responde 404 si el rol no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const promesa = service.findOne(id);

    // ASSERT
    await expect(promesa).rejects.toThrow(NotFoundException);
    await expect(promesa).rejects.toThrow(`No existe el rol con id ${id}`);
  });

  it('R07: actualiza la descripcion de un rol', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(structuredClone(rol));
    repo.save.mockImplementation((r: Rol) => Promise.resolve(r));
    const cambios = { descripcion: 'Revisa y aprueba creditos' };

    // ACT
    const resultado = await service.update(id, cambios);

    // ASSERT
    expect(repo.merge).toHaveBeenCalledTimes(1);
    expect(resultado.descripcion).toBe('Revisa y aprueba creditos');
    expect(resultado.nombre).toBe('Operador');
  });

  it('R08: no actualiza un rol que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const promesa = service.update(id, { estado: false });

    // ASSERT
    await expect(promesa).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('R09: rechaza cambiar el nombre a uno que ya existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(structuredClone(rol));
    repo.save.mockRejectedValue(errorDuplicado());

    // ACT
    const promesa = service.update(id, { nombre: 'Cliente' });

    // ASSERT
    await expect(promesa).rejects.toThrow(ConflictException);
    await expect(promesa).rejects.toThrow(
      'Ya existe un rol con el nombre Cliente',
    );
  });

  it('R10: elimina un rol existente', async () => {
    // ARRANGE
    const encontrado = structuredClone(rol);
    repo.findOneBy.mockResolvedValue(encontrado);
    repo.remove.mockResolvedValue(encontrado);

    // ACT
    const resultado = await service.remove(id);

    // ASSERT
    expect(repo.remove).toHaveBeenCalledWith(encontrado);
    expect(resultado).toEqual({ mensaje: `Rol ${id} eliminado` });
  });

  it('R11: no elimina un rol que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const promesa = service.remove(id);

    // ASSERT
    await expect(promesa).rejects.toThrow(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
