import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import { ConflictException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { CreatePersonaDto } from './dto/create-persona.dto.js';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';

describe('PersonaService con PostgreSQL', () => {
  let modulo: TestingModule | undefined;
  let servicio: PersonaService;
  let repositorio: Repository<Persona>;

  const persona: CreatePersonaDto = {
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: 'LAB03-INTEGRACION',
    correo: 'ana@example.com',
    telefono: '0991234567',
    estado: true,
  };
  const datosDePrueba = { identificacion: persona.identificacion };

  beforeAll(async () => {
    const password = process.env.DB_TEST_PASSWORD;
    if (!password) {
      throw new Error('Falta DB_TEST_PASSWORD');
    }

    modulo = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: '127.0.0.1',
          port: 5435,
          username: 'biblioteca_test',
          password,
          database: 'biblioteca_test_db',
          entities: [Persona],
          synchronize: true,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([Persona]),
      ],
      providers: [PersonaService],
    }).compile();

    servicio = modulo.get(PersonaService);
    repositorio = modulo.get<Repository<Persona>>(getRepositoryToken(Persona));
  }, 30_000);

  beforeEach(async () => {
    await repositorio.delete(datosDePrueba);
  });

  afterAll(async () => {
    try {
      await repositorio?.delete(datosDePrueba);
    } finally {
      await modulo?.close();
    }
  });

  it('I01: guarda una persona en PostgreSQL', async () => {
    const resultado = await servicio.create(persona);
    const guardado = await repositorio.findOneBy({
      id_persona: resultado.id_persona,
    });

    expect(resultado.id_persona).toBeDefined();
    expect(guardado).toMatchObject(persona);
    expect(await repositorio.countBy(datosDePrueba)).toBe(1);
  });

  it('I02: rechaza una identificacion duplicada con ConflictException', async () => {
    await servicio.create(persona);
    const duplicado: CreatePersonaDto = {
      ...persona,
      nombres: 'Maria',
      correo: 'maria@example.com',
    };

    await expect(servicio.create(duplicado)).rejects.toThrow(ConflictException);
    expect(await repositorio.countBy(datosDePrueba)).toBe(1);
  });
});
