import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { enforceCsrf } from "./security/csrf";
import { limitAuthAttempts } from "./security/auth-rate-limit";

export async function createApiApp(corsOrigin?: string): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    cors: corsOrigin
      ? {
          origin: corsOrigin,
          credentials: true,
          allowedHeaders: ["Content-Type", "Accept", "X-Gods-Eye-CSRF"],
          methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        }
      : false,
  });
  app.setGlobalPrefix("api/v1");
  app.use(enforceCsrf);
  app.use(limitAuthAttempts);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidUnknownValues: true }));
  const swaggerConfig = new DocumentBuilder()
    .setTitle("GOD'S EYE API")
    .setDescription("Authorized geographic intelligence platform API. Demo records are explicitly fictional.")
    .setVersion("0.2.0")
    .build();
  SwaggerModule.setup("api/docs", app, SwaggerModule.createDocument(app, swaggerConfig));
  await app.init();
  return app;
}
