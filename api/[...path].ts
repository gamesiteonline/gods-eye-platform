import "reflect-metadata";
import { createRequire } from "node:module";
import type { Request, Response } from "express";

type ApiApp = {
  getHttpAdapter(): {
    getInstance(): (request: Request, response: Response) => void;
  };
};

const require = createRequire(import.meta.url);
const { createApiApp } = require("../.api-build/create-api-app.js") as {
  createApiApp: () => Promise<ApiApp>;
};

let appPromise: Promise<ApiApp> | undefined;

export default async function handler(request: Request, response: Response): Promise<void> {
  appPromise ??= createApiApp();
  const app = await appPromise;
  const expressHandler = app.getHttpAdapter().getInstance() as unknown as (request: Request, response: Response) => void;
  expressHandler(request, response);
}
