import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { instanceToPlain } from "class-transformer";
import { JwtPayload } from "entities/jwt.entities";
import { RoleDto } from "./dto/authenticate.dto";

@Injectable()
export class SessionService {
  constructor(private readonly jwtService: JwtService) {}

  generateToken(data: JwtPayload, expiration: number): string {
    const token = this.jwtService.sign(instanceToPlain(data), {
      expiresIn: `${expiration}s`,
    });
    return token;
  }

  /**
   * Like getPayload, but only returns the payload when the token's signature
   * and expiry are valid. Use this for any access decision.
   */
  verifyPayload(token: string): JwtPayload | null {
    try {
      this.jwtService.verify(token);
    } catch {
      return null;
    }
    return this.getPayload(token);
  }

  /**
   * Returns the payload of a token that this server signed, even if it has
   * expired. Used when refreshing an expired access token.
   */
  verifyPayloadIgnoringExpiry(token: string): JwtPayload | null {
    try {
      this.jwtService.verify(token, { ignoreExpiration: true });
    } catch {
      return null;
    }
    return this.getPayload(token);
  }

  getPayload(token: string): JwtPayload | null {
    const payload = this.jwtService.decode(token);
    if (!payload || typeof payload === "string") return null;
    const castPayload = payload as {
      id: string;
      email: string;
      roles: RoleDto[];
    };
    return {
      id: castPayload.id,
      email: castPayload.email,
      roles: castPayload.roles,
    };
  }
}
