import { NestFactory, Reflector } from '@nestjs/core';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function starter() {
  const app = await NestFactory.create(AppModule); //sets up & returns app obj based on app mod. blueprint

  app.use(cookieParser()); //without this req.cookies is always undefined, JwtAuthGuard needs to read access_token off it

  app.setGlobalPrefix('api'); //trying to match caddys api route since i need to check cookie, secure setting in it forces https

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // (see explain txt: whitelist what both do & why both on)
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalInterceptors(
    new ClassSerializerInterceptor(app.get(Reflector)), //triggering the exclude for passw in user entity
  );

  await app.listen(process.env.PORT ?? 3000); //accepts incoming http req, without this app unreachable
}

starter();