import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { Role } from '../../common/enums/role.enum';
import { CloudService } from '../../shared/cloud.service';
import { SecurityService } from '../../shared/security.service';
import { AddAddressDto } from './dto/add-address.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserRepository } from './user.repository';
import { UserDocument } from './user.schema';

@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityService: SecurityService,
    private readonly cloudService: CloudService,
  ) {}

  async getProfile(userId: string) {
    return this.toResponse(await this.findExisting(userId));
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.findExisting(userId);
    user.set(dto);
    await user.save();
    return this.toResponse(user);
  }

  async updateProfileImage(userId: string, file: Express.Multer.File | undefined) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    const user = await this.findExisting(userId);
    const uploaded = await this.cloudService.uploadImage(
      file.path,
      `ecommerce/users/${userId}`,
    );
    const previousImage = user.profileImage;

    user.profileImage = uploaded;
    await user.save();

    if (previousImage) {
      await this.cloudService.deleteImage(previousImage.publicId);
    }
    return this.toResponse(user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userRepository.findByIdWithPassword(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const oldPasswordMatches = await this.securityService.compare(
      dto.oldPassword,
      user.password,
    );
    if (!oldPasswordMatches) {
      throw new UnauthorizedException('Old password is incorrect');
    }
    if (dto.oldPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from the old password');
    }

    user.password = dto.newPassword;
    user.changeCredentialsTime = new Date();
    await user.save();
    return { message: 'Password changed, please log in again' };
  }

  async listUsers(query: PaginationQueryDto) {
    const result = await this.userRepository.paginate({}, query);
    return { ...result, items: result.items.map((user) => this.toResponse(user)) };
  }

  async getUserById(id: string) {
    return this.toResponse(await this.findExisting(id));
  }

  async updateRole(id: string, role: Role, adminId: string) {
    if (id === adminId) {
      throw new ConflictException('You cannot change your own role');
    }
    const user = await this.findExisting(id);
    user.role = role;
    user.changeCredentialsTime = new Date();
    await user.save();
    return this.toResponse(user);
  }

  async deleteUser(id: string, adminId: string) {
    if (id === adminId) {
      throw new ConflictException('You cannot delete your own account');
    }
    const user = await this.findExisting(id);
    await this.userRepository.deleteById(id);
    if (user.profileImage) {
      await this.cloudService.deleteImage(user.profileImage.publicId);
    }
    return { message: 'User deleted' };
  }

  async addAddress(userId: string, dto: AddAddressDto) {
    const user = await this.findExisting(userId);
    if (dto.isDefault) {
      user.savedAddresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }
    user.savedAddresses.push({
      label: dto.label,
      fullName: dto.fullName,
      phone: dto.phone,
      addressLine: dto.addressLine,
      city: dto.city,
      country: dto.country,
      postalCode: dto.postalCode,
      isDefault: dto.isDefault ?? user.savedAddresses.length === 0,
    } as never);
    await user.save();
    return this.toResponse(user);
  }

  async removeAddress(userId: string, addressId: string) {
    const user = await this.findExisting(userId);
    user.savedAddresses = user.savedAddresses.filter(
      (addr) => addr._id.toString() !== addressId,
    );
    await user.save();
    return this.toResponse(user);
  }

  toResponse(user: UserDocument) {
    return {
      id: user.id as string,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: this.securityService.decrypt(user.phone),
      role: user.role,
      isEmailConfirmed: user.isEmailConfirmed,
      profileImage: user.profileImage?.url ?? null,
      savedAddresses: (user.savedAddresses ?? []).map((addr) => ({
        id: addr._id.toString(),
        label: addr.label,
        fullName: addr.fullName,
        phone: addr.phone,
        addressLine: addr.addressLine,
        city: addr.city,
        country: addr.country,
        postalCode: addr.postalCode,
        isDefault: Boolean(addr.isDefault),
      })),
      createdAt: user.createdAt,
    };
  }

  private async findExisting(id: string): Promise<UserDocument> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}
