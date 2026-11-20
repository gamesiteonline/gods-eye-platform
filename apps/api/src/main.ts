import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { enforceCsrf } from "./security/csrf";
import { limitAuthAttempts } from "./security/auth-rate-limit";
import { AppModule } from "./app.module";

async function bootstrap() {
  const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";
  const app = await NestFactory.create(AppModule, {
    cors: {
      origin: webOrigin,
      credentials: true,
      allowedHeaders: ["Content-Type", "Accept", "X-Gods-Eye-CSRF"],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    },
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
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("api/docs", app, document);
  const port = Number(process.env.API_PORT ?? process.env.PORT ?? 3001);
  await app.listen(port, "0.0.0.0");
  console.info(`GOD'S EYE API listening on ${port}; mode=${process.env.APP_MODE ?? "demo"}`);
}

void bootstrap();
