import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from "class-validator";

export class CreateSavedLocationDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-180)
  @Max(180)
  longitude!: number;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsOptional()
  @IsIn(["Photon / OpenStreetMap"])
  sourceProvider?: "Photon / OpenStreetMap";

  @IsOptional()
  @IsIn(["user-created", "geocoder"])
  sourceMode?: "user-created" | "geocoder";

  @IsOptional()
  @IsIn(["© OpenStreetMap contributors"])
  attribution?: "© OpenStreetMap contributors";
}
