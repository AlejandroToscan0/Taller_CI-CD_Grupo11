import { SetMetadata } from '@nestjs/common';

// Marca que roles pueden entrar a una ruta, por ejemplo @Roles('ADMINISTRADOR')
export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
