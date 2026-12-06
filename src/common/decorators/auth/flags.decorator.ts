import { SetMetadata } from '@nestjs/common';

export const Flags = (...flags: string[]) => SetMetadata('flags', flags);
