import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtPayload } from "entities/jwt.entities";
import { Role } from "entities/roles.entities";

/**
 * The signed-in user, as verified by RolesGuard. Only use this on routes that
 * have a @Roles(...) decorator, because RolesGuard sets it.
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, context: ExecutionContext): JwtPayload => {
    const request = context.switchToHttp().getRequest<{
      authUser?: JwtPayload;
    }>();
    if (!request.authUser) throw new UnauthorizedException();
    return request.authUser;
  },
);

export function isAdmin(user: JwtPayload): boolean {
  return user.roles.some((role) => role.role === Role.admin);
}

/** The teachers.id of the signed-in user, if they are a teacher. */
export function getTeacherId(user: JwtPayload): string | null {
  const teacherRole = user.roles.find((role) => role.role === Role.teacher);
  return teacherRole?.role_id ?? null;
}
