import {
  Controller, Get, Patch, Delete, Body, Param,
  Query, Post, HttpCode, HttpStatus, Inject, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { USERS_SERVICE } from './interfaces/users-service.interface';
import type { IUsersService } from './interfaces/users-service.interface';
import type { UserRole } from './user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Auth, CurrentUser, ApiCommonErrors } from '../common/decorators';

export class ListUsersQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: ['admin', 'editor', 'viewer'] })
  @IsOptional() @IsEnum(['admin', 'editor', 'viewer'])
  role?: UserRole;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  isActive?: boolean;
}

@ApiTags('Users')
@ApiCommonErrors()
@Controller('users')
export class UsersController {
  constructor(
    @Inject(USERS_SERVICE) private readonly usersService: IUsersService,
  ) {}

  @Auth('admin')
  @Get()
  @ApiOperation({ summary: 'List all users (admin, paginated/filtered/sorted)' })
  findAll(@Query() query: ListUsersQueryDto) {
    return this.usersService.findAll(query);
  }

  @Auth()
  @Get('me')
  @ApiOperation({ summary: 'Get own profile' })
  me(@CurrentUser() user: any) {
    return user;
  }

  @Auth('admin')
  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID (admin)' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findById(id);
  }

  @Auth('admin')
  @Patch(':id')
  @ApiOperation({ summary: 'Update user (admin)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Auth('admin')
  @Post(':id/deactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate user account (admin)' })
  deactivate(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.deactivate(id);
  }

  @Auth('admin')
  @Post(':id/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate user account (admin)' })
  activate(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.activate(id);
  }

  @Auth('admin')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete user (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.remove(id);
  }
}
