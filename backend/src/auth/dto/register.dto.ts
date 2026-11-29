import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty() @IsString() firstName: string;
  @ApiProperty() @IsString() lastName: string;
  @ApiProperty({ example: 'user@example.com' }) @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(8) password: string;
}
