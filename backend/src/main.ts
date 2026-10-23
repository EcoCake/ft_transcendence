import { NestFactory, Reflector } from '@nestjs/core';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { UPLOADS_DIR, UPLOADS_URL_PREFIX } from './multer.config';

async function starter() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule); //sets up & returns app obj based on app mod. blueprint

  app.set('trust proxy', 1); //everything comes thru caddy, so req.ip would be caddys container ip for every user. trust 1 hop so req.ip = real client ip from X-Forwarded-For (throttler counts per req.ip)

  app.use(cookieParser()); //without this req.cookies is always undefined, JwtAuthGuard needs to read access_token off it

  app.setGlobalPrefix('api'); //trying to match caddys api route since i need to check cookie, secure setting in it forces https

  //if upload url requested, hand matching file straight, no controller needed. not touched by the global prefix
  //so it carries /api itself. nosniff stops the browser from guessing the file is html/js
  app.useStaticAssets(UPLOADS_DIR, {
    prefix: UPLOADS_URL_PREFIX,
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  });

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