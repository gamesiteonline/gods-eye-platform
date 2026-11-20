import { ValidationPipe, type Type } from "@nestjs/common";

export function validatedBody(expectedType: Type<unknown>): ValidationPipe {
  return new ValidationPipe({
    expectedType,
    transform: true,
    whitelist: true,
    forbidUnknownValues: true,
  });
}
