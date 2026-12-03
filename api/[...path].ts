import "reflect-metadata";
import { createRequire } from "node:module";
import type { RequestListener } from "node:http";
import type { Request, Response } from "express";
import type { createApiApp as CreateApiApp } from "../apps/api/src/create-api-app";

const require = createRequire(import.meta.url);
const { createApiApp } = require("../.api-build/create-api-app.js") as {
  createApiApp: typeof CreateApiApp;
};

let appPromise: ReturnType<typeof createApiApp> | undefined;

export default async function handler(request: Request, response: Response): Promise<void> {
  appPromise ??= createApiApp();
  const app = await appPromise;
  const expressHandler = app.getHttpAdapter().getInstance() as unknown as RequestListener;
  expressHandler(request, response);
}
