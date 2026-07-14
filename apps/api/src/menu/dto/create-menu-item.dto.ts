import { IsNumberString, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateMenuItemDto {
  @IsUUID()
  categoryId!: string;

  @IsString()
  name!: string;

  @IsNumberString()
  price!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}
