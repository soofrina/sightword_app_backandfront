import * as Uuid from "utils/uuid";
import { JwtAuthGuard } from "resources/authentication/guards/jwt-auth.guard";
import { TeachersService } from "./teachers.service";
import { TeacherUser } from "../../entities/teacher.entities";
import { Roles } from "decorators/roles.decorator";
import { Role } from "entities/roles.entities";
import { JwtPayload } from "entities/jwt.entities";
import {
  CurrentUser,
  getTeacherId,
  isAdmin,
} from "decorators/currentUser.decorator";
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseArrayPipe,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import {
  CreateTeacherDto,
  TeacherDto,
  DetailedTeacherDto,
  UpdateTeacherDto,
} from "./dto/teachers.dto";

@Controller("teachers")
@UseGuards(JwtAuthGuard)
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Get()
  @Roles(Role.teacher, Role.admin)
  async get(): Promise<TeacherDto[]> {
    const teacherUsers = await this.teachersService.get();
    return TeacherDto.fromTeacherUsers(teacherUsers);
  }

  @Get("/mass")
  @Roles(Role.teacher, Role.admin)
  async getWithClassesAndCentres(): Promise<DetailedTeacherDto[]> {
    const teacherUsers = await this.teachersService.getWithClassesAndCentres();
    return DetailedTeacherDto.fromTeacherUsers(teacherUsers);
  }

  @Get(":id")
  @Roles(Role.teacher, Role.admin)
  async getById(@Param("id") id: string): Promise<TeacherDto> {
    const isUuid = Uuid.test(id);
    if (!isUuid) throw new BadRequestException("Invalid UUID");

    const teacherUser = await this.teachersService.findOneById(id);
    if (!teacherUser) throw new NotFoundException();

    return TeacherDto.fromTeacherUser(teacherUser);
  }

  @Post()
  @Roles(Role.admin)
  @HttpCode(201)
  async create(
    @Body(new ParseArrayPipe({ items: CreateTeacherDto }))
    body: CreateTeacherDto[],
  ): Promise<TeacherDto[]> {
    const results = await this.teachersService.createMany(body); // TODO: add createdBy
    if (results.length > 0 && results[0] instanceof TeacherUser) {
      const teacherUsers = results as TeacherUser[];
      return TeacherDto.fromTeacherUsers(teacherUsers);
    }
    throw new BadRequestException(results);
  }

  // Admins can edit any teacher. A teacher can only edit their own details.
  @Put(":id")
  @Roles(Role.teacher, Role.admin)
  async updateById(
    @Param("id") id: string,
    @Body() body: UpdateTeacherDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<TeacherDto> {
    const isUuid = Uuid.test(id);
    if (!isUuid) throw new BadRequestException("Invalid UUID");
    if (!isAdmin(user) && getTeacherId(user) !== id)
      throw new ForbiddenException("Only admins can edit other teachers.");

    const teacherUser = await this.teachersService.updateById(id, body); // TODO: add updatedBy
    if (!teacherUser) throw new NotFoundException();

    return TeacherDto.fromTeacherUser(teacherUser);
  }

  @Delete(":id")
  @Roles(Role.admin)
  async deleteById(@Param("id") id: string): Promise<TeacherDto> {
    const isUuid = Uuid.test(id);
    if (!isUuid) throw new BadRequestException("Invalid UUID");

    const teacherUser = await this.teachersService.findOneById(id);
    if (!teacherUser) throw new NotFoundException();

    await this.teachersService.deleteById(id);
    return TeacherDto.fromTeacherUser(teacherUser);
  }
}
