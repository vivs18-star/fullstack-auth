import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import {
  IUsersRepository,
  USERS_REPOSITORY,
} from '../../domain/repositories/users.repository.interface';
import { JwtPayload } from '../../domain/types/auth.types';

/**
 * Restricts access to active accounts with a verified email address.
 */
@Injectable()
export class VerifiedEmailGuard implements CanActivate {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly usersRepository: IUsersRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ user?: JwtPayload }>();
    const currentUser = request.user;

    if (!currentUser) {
      throw new ForbiddenException('Authentication required');
    }

    const user = await this.usersRepository.findById(currentUser.sub);
    if (!user || !user.isActive) {
      throw new ForbiddenException(
        'Your account has been deactivated. Please contact an administrator.',
      );
    }

    if (user.emailVerifiedAt === null) {
      throw new ForbiddenException(
        'Please verify your email address to access this resource',
      );
    }

    return true;
  }
}
