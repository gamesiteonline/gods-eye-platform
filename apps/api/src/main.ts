import "reflect-metadata";
import { createApiApp } from "./create-api-app";

async function bootstrap() {
  const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";
  const app = await createApiApp(webOrigin);
  const port = Number(process.env.API_PORT ?? process.env.PORT ?? 3001);
  await app.listen(port, "0.0.0.0");
  console.info(`GOD'S EYE API listening on ${port}; mode=${process.env.APP_MODE ?? "demo"}`);
}

void bootstrap();
