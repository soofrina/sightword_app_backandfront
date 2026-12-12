import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseArrayPipe,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import * as Uuid from "utils/uuid";
import { Roles } from "decorators/roles.decorator";
import { Role } from "entities/roles.entities";
import { JwtAuthGuard } from "resources/authentication/guards/jwt-auth.guard";
import {
  CreateStudentDto,
  DetailedStudentDto,
  StudentDto,
  UpdateStudentDasStatusDto,
  UpdateStudentDto,
} from "./dto/students.dto";
import { CurrentUser } from "decorators/currentUser.decorator";
import { JwtPayload } from "entities/jwt.entities";
import { StudentsService } from "./students.service";

@Controller("students")
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @Roles(Role.teacher, Role.admin)
  async get(): Promise<StudentDto[]> {
    const students = await this.studentsService.get();
    return students;
  }

  @Get("/mass")
  @Roles(Role.teacher, Role.admin)
  async getWithClassesAndCentres() {
    const students = await this.studentsService.getWithClassesAndCentres();
    return DetailedStudentDto.fromMany(students);
  }

  @Get(":id")
  @Roles(Role.student, Role.teacher, Role.admin)
  async getById(@Param("id") id: string): Promise<StudentDto> {
    const isUuid = Uuid.test(id);
    if (!isUuid) throw new NotFoundException();
    const student = await this.studentsService.findOneById(id);
    return student;
  }

  @Post()
  @Roles(Role.teacher, Role.admin)
  async create(
    @Body(new ParseArrayPipe({ items: CreateStudentDto }))
    body: CreateStudentDto[],
  ): Promise<StudentDto[]> {
    const result = await this.studentsService.createMany(body);
    if (result[0].hasOwnProperty("index"))
      throw new BadRequestException(result);

    return result as StudentDto[];
  }

  @Put(":id")
  @Roles(Role.teacher, Role.admin)
  async updateById(
    @Param("id") id: string,
    @Body() body: UpdateStudentDto,
  ): Promise<StudentDto> {
    const isUuid = Uuid.test(id);
    if (!isUuid) throw new NotFoundException();
    const student = await this.studentsService.updateById(id, body);
    return student;
  }

  @Put(":id/das-status")
  @Roles(Role.teacher, Role.admin)
  async updateDasStatus(
    @Param("id") id: string,
    @Body() body: UpdateStudentDasStatusDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<StudentDto> {
    const isUuid = Uuid.test(id);
    if (!isUuid) throw new NotFoundException();
    // Throws Not Found if the student does not exist
    await this.studentsService.findOneById(id);
    return this.studentsService.setNoLongerInDas(
      id,
      body.noLongerInDas,
      user.id,
    );
  }

  // Teachers cannot delete students. They mark them as no longer in DAS
  // instead, and an admin deletes them.
  @Delete(":id")
  @Roles(Role.admin)
  async deleteById(@Param("id") id: string): Promise<StudentDto> {
    const isUuid = Uuid.test(id);
    if (!isUuid) throw new NotFoundException();
    // TODO: Change this to search by id
    const student = await this.studentsService.findOneById(id);
    await this.studentsService.deleteById(id);
    return student;
  }
}
