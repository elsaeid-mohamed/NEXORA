import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Auth } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { Role } from '../../common/enums/role.enum';
import { UploadCleanupInterceptor } from '../../common/interceptors/upload-cleanup.interceptor';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { AddAddressDto } from './dto/add-address.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { UserService } from './user.service';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('profile')
  @Auth()
  getProfile(@CurrentUser('id') userId: string) {
    return this.userService.getProfile(userId);
  }

  @Patch('profile')
  @Auth()
  updateProfile(@CurrentUser('id') userId: string, @Body() dto: UpdateProfileDto) {
    return this.userService.updateProfile(userId, dto);
  }

  @Patch('profile-image')
  @Auth()
  @UseInterceptors(FileInterceptor('image'), UploadCleanupInterceptor)
  updateProfileImage(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.userService.updateProfileImage(userId, file);
  }

  @Patch('change-password')
  @Auth()
  changePassword(@CurrentUser('id') userId: string, @Body() dto: ChangePasswordDto) {
    return this.userService.changePassword(userId, dto);
  }

  @Post('addresses')
  @Auth()
  addAddress(@CurrentUser('id') userId: string, @Body() dto: AddAddressDto) {
    return this.userService.addAddress(userId, dto);
  }

  @Delete('addresses/:addressId')
  @Auth()
  removeAddress(
    @CurrentUser('id') userId: string,
    @Param('addressId', ParseObjectIdPipe) addressId: string,
  ) {
    return this.userService.removeAddress(userId, addressId);
  }

  @Get()
  @Auth(Role.Admin)
  listUsers(@Query() query: PaginationQueryDto) {
    return this.userService.listUsers(query);
  }

  @Get(':id')
  @Auth(Role.Admin)
  getUser(@Param('id', ParseObjectIdPipe) id: string) {
    return this.userService.getUserById(id);
  }

  @Patch(':id/role')
  @Auth(Role.Admin)
  updateRole(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.userService.updateRole(id, dto.role, adminId);
  }

  @Delete(':id')
  @Auth(Role.Admin)
  deleteUser(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser('id') adminId: string) {
    return this.userService.deleteUser(id, adminId);
  }
}
