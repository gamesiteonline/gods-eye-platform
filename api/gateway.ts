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
  const rewrittenUrl = new URL(request.url, "https://internal.invalid");
  const nestedPath = rewrittenUrl.searchParams.get("__gods_eye_path");
  if (nestedPath) {
    rewrittenUrl.searchParams.delete("__gods_eye_path");
    const safePath = nestedPath
      .split("/")
      .filter((segment) => segment && segment !== "." && segment !== "..")
      .map((segment) => encodeURIComponent(segment))
      .join("/");
    request.url = `/api/${safePath}${rewrittenUrl.search}`;
  }

  appPromise ??= createApiApp();
  const app = await appPromise;
  const expressHandler = app.getHttpAdapter().getInstance() as unknown as (request: Request, response: Response) => void;
  expressHandler(request, response);
}
