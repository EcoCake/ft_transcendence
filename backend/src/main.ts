import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function starter() {
  const app = await NestFactory.create(AppModule); //sets up & returns app obj based on app mod. blueprint

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // (see explain txt: whitelist what both do & why both on)
      forbidNonWhitelisted: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000); //accepts incoming http req, without this app unreachable
}

starter();