import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError, type Repository } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';

// Repositorio simulado: reemplaza al repositorio de TypeORM,
// asi las pruebas no se conectan a PostgreSQL
type RepoMock = {
  create: jest.Mock<(datos: CreatePersonaDto) => CreatePersonaDto>;
  save: jest.Mock<(persona: Persona) => Promise<Persona>>;
  find: jest.Mock<Repository<Persona>['find']>;
  findOneBy: jest.Mock<Repository<Persona>['findOneBy']>;
  merge: jest.Mock<Repository<Persona>['merge']>;
  remove: jest.Mock<(persona: Persona) => Promise<Persona>>;
};

describe('PersonaService', () => {
  let service: PersonaService;
  let repo: RepoMock;

  const ID = '550e8400-e29b-41d4-a716-446655440000';

  const dto: CreatePersonaDto = {
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1712345678',
    correo: 'ana.perez@example.com',
    telefono: '0991234567',
  };

  // persona de ejemplo tal como la devolveria la base
  const persona: Persona = {
    id_persona: ID,
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1712345678',
    correo: 'ana.perez@example.com',
    telefono: '0991234567',
    estado: true,
  };

  beforeEach(async () => {
    // mocks nuevos en cada caso para que no se mezclen las llamadas
    repo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      merge: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01: crea y guarda una persona', async () => {
    // ARRANGE
    const personaCreada = structuredClone(dto);
    repo.create.mockReturnValue(personaCreada);
    repo.save.mockResolvedValue(persona);

    // ACT
    const resultado = await service.create(dto);

    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(repo.save.mock.calls[0][0]).toBe(personaCreada);
    expect(resultado).toEqual(persona);
  });

  it('C02: rechaza una identificacion repetida con 409', async () => {
    // ARRANGE
    repo.create.mockReturnValue(structuredClone(dto));
    // 23505 es el codigo de PostgreSQL para "valor duplicado" (UNIQUE)
    const errorPg = Object.assign(new Error('duplicate key'), {
      code: '23505',
    });
    const errorUnico = new QueryFailedError('INSERT INTO persona', [], errorPg);
    repo.save.mockRejectedValue(errorUnico);

    // ACT
    const promesa = service.create(dto);

    // ASSERT
    await expect(promesa).rejects.toThrow(ConflictException);
    await expect(promesa).rejects.toThrow(
      'Ya existe una persona con la identificacion 1712345678',
    );
  });

  it('C03: lista las personas ordenadas por apellido', async () => {
    // ARRANGE
    const otra: Persona = Object.assign(structuredClone(persona), {
      id_persona: 'otro-id',
      apellidos: 'Zambrano',
    });
    repo.find.mockResolvedValue([persona, otra]);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledWith({ order: { apellidos: 'ASC' } });
    expect(resultado).toEqual([persona, otra]);
  });

  it('C04: busca una persona que si existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(persona);

    // ACT
    const resultado = await service.findOne(ID);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: ID });
    expect(resultado).toEqual(persona);
  });

  it('C05: actualiza el telefono de una persona', async () => {
    // ARRANGE
    const cambios = { telefono: '0987654321' };
    repo.findOneBy.mockResolvedValue(structuredClone(persona));
    repo.merge.mockImplementation((destino: Persona, datos: object) =>
      Object.assign(destino, datos),
    );
    repo.save.mockImplementation(async (p: Persona) => p);

    // ACT
    const resultado = await service.update(ID, cambios);

    // ASSERT
    expect(repo.merge).toHaveBeenCalledWith(
      expect.objectContaining({ id_persona: ID }),
      cambios,
    );
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(repo.save).toHaveBeenCalledWith(
      Object.assign(structuredClone(persona), cambios),
    );
    expect(resultado.telefono).toBe('0987654321');
  });

  it('C06: rechaza un ID que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const promesa = service.findOne(ID);

    // ASSERT
    await expect(promesa).rejects.toThrow(NotFoundException);
    await expect(promesa).rejects.toThrow(`No existe la persona con id ${ID}`);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: ID });
  });

  it('C07: no actualiza si la persona no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const promesa = service.update(ID, { telefono: '0987654321' });

    // ASSERT
    await expect(promesa).rejects.toThrow(NotFoundException);
    expect(repo.merge).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C08: elimina una persona existente', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    // ACT
    const resultado = await service.remove(ID);

    // ASSERT
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual({ mensaje: `Persona ${ID} eliminada` });
  });

  it('C09: no elimina si la persona no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const promesa = service.remove(ID);

    // ASSERT
    await expect(promesa).rejects.toThrow(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });

  it('C10: deja pasar otros errores de la base sin convertirlos en 409', async () => {
    // ARRANGE
    repo.create.mockReturnValue(structuredClone(dto));
    const errorConexion = new Error('conexion perdida con la base');
    repo.save.mockRejectedValue(errorConexion);

    // ACT
    const promesa = service.create(dto);

    // ASSERT
    await expect(promesa).rejects.toBe(errorConexion);
    await expect(promesa).rejects.not.toBeInstanceOf(ConflictException);
  });
});
