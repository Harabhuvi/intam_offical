import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { dataSourceOptions } from './data-source';

/**
 * DatabaseModule — wires TypeORM into the NestJS DI container.
 *
 * Uses `dataSourceOptions` from the shared data-source.ts so that the runtime
 * application and the TypeORM CLI both operate on an identical configuration.
 * This prevents "schema drift" where the app and migrations see different options.
 *
 * ConfigService overrides are applied on top of the shared options:
 *   - password  : always from ConfigService (injected by NestJS at runtime)
 *   - logging   : respects DB_LOGGING env var via ConfigService
 *   - synchronize: DB_SYNC must be explicitly true AND NODE_ENV != production
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...dataSourceOptions,

        // Runtime overrides from NestJS ConfigService
        // (ConfigService reads .env through NestJS ConfigModule, same values)
        password:    config.get<string>('app.database.password'),
        logging:     config.get<boolean>('app.database.logging', true)
          ? (config.get<string>('app.nodeEnv') === 'production' ? ['error', 'warn'] : true)
          : false,
        synchronize: config.get<boolean>('app.database.sync', false)
                     && config.get<string>('app.nodeEnv') !== 'production',

        // autoLoadEntities: tells NestJS to also include entities registered via
        // TypeOrmModule.forFeature() in addition to the glob pattern.
        autoLoadEntities: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
