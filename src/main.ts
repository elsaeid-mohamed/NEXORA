import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { setServers } from 'dns';
import { AppModule } from './app.module';
import { SocketIoAdapter } from './realtime/socket-io.adapter';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor';

setServers(['8.8.8.8', '1.1.1.1']);

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });

  app.setGlobalPrefix('api');
  const config = app.get(ConfigService);
  const clientUrl = config.get<string>('CLIENT_URL', 'http://localhost:3000');
  app.use(helmet({ contentSecurityPolicy: false }));
  app.enableCors({ origin: clientUrl });
  app.useWebSocketAdapter(new SocketIoAdapter(app, clientUrl));
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseInterceptor(), new TimeoutInterceptor());

  const port = Number(config.get('PORT', 5000));
  await app.listen(port);
  Logger.log(`Application is running on port ${port}`, 'Bootstrap');
}

bootstrap();
