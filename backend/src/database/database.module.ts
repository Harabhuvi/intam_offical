import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host:     config.get('app.database.host'),
        port:     config.get<number>('app.database.port'),
        database: config.get('app.database.name'),
        username: config.get('app.database.username'),
        password: config.get('app.database.password'),
        entities:   [__dirname + '/../**/*.entity{.ts,.js}'],
        migrations: [__dirname + '/migrations/*{.ts,.js}'],
        synchronize: config.get<boolean>('app.database.sync', false),
        logging: config.get<boolean>('app.database.logging', true),
        autoLoadEntities: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
