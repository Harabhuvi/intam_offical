import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty() @IsString() @MaxLength(100) firstName: string;
  @ApiProperty() @IsString() @MaxLength(100) lastName: string;
  @ApiProperty({ example: 'user@example.com' }) @IsEmail() @MaxLength(254) email: string;
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(128) password: string;
}
