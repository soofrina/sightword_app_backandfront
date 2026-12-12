import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "decorators/roles.decorator";
import { extractJwt, getMetadata } from "utils/access";
import { SessionService } from "resources/authentication/session.service";
import { Role } from "entities/roles.entities";
import { JwtPayload } from "entities/jwt.entities";

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger("RolesGuard");

  constructor(
    private reflector: Reflector,
    private sessionService: SessionService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    // Get the roles from the metadata
    const requiredRoles = getMetadata<Role[]>(
      this.reflector,
      context,
      ROLES_KEY,
    );
    if (!requiredRoles) return true;

    // Extract the JWT from the request. Should already exist but if it does not, must investigate as
    // it could be an internal error with the library or forgetting to include the JWT auth guard
    const jwt = extractJwt(context);
    if (!jwt) throw new UnauthorizedException();

    // Retrieve user with roles from the JWT payload. The token is verified here
    // because this guard runs before any controller-level JwtAuthGuard.
    // Unauthorized (401) lets the frontend refresh an expired token.
    const user = this.sessionService.verifyPayload(jwt);
    if (!user) throw new UnauthorizedException();

    // Make the signed-in user available to the route (see CurrentUser)
    (context.switchToHttp().getRequest() as { authUser?: JwtPayload }).authUser =
      user;

    // Check if the user has at least one of the necessary permissions
    for (const role of requiredRoles) {
      if (user.roles.map((role) => role.role).includes(role)) return true;
    }

    throw new ForbiddenException(
      requiredRoles.length === 1 && requiredRoles[0] === Role.admin
        ? "Only admins can do this."
        : "You don't have permission to do this.",
    );
  }
}
