import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Rol } from './entities/rol.entity.js';
import { RolService } from './rol.service.js';

// Repositorio simulado de TypeORM: las pruebas no usan PostgreSQL
type RepoMock = {
  create: jest.Mock<(datos: Partial<Rol>) => Partial<Rol>>;
  save: jest.Mock<(rol: Rol) => Promise<Rol>>;
};

describe('RolService', () => {
  let service: RolService;
  let repo: RepoMock;

  const datos = {
    nombre: 'Operador',
    descripcion: 'Atiende las solicitudes de credito',
  };

  const rol: Rol = {
    id_rol: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    nombre: 'Operador',
    descripcion: 'Atiende las solicitudes de credito',
    estado: true,
  };

  beforeEach(async () => {
    repo = { create: jest.fn(), save: jest.fn() };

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
    // 23505 es el codigo de PostgreSQL para "valor duplicado" (UNIQUE)
    const errorPg = Object.assign(new Error('duplicate key'), {
      code: '23505',
    });
    repo.save.mockRejectedValue(
      new QueryFailedError('INSERT INTO rol', [], errorPg),
    );

    // ACT
    const promesa = service.create(datos);

    // ASSERT
    await expect(promesa).rejects.toThrow(ConflictException);
    await expect(promesa).rejects.toThrow(
      'Ya existe un rol con el nombre Operador',
    );
  });
});
