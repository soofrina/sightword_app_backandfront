import * as Uuid from "utils/uuid";
import { Class } from "entities/class.entities";
import { ClassesService } from "./classes.service";
import { StudentDto } from "resources/students/dto/students.dto";
import { StudentsService } from "resources/students/students.service";
import { TeacherDto } from "resources/teachers/dto/teachers.dto";
import { TeachersService } from "resources/teachers/teachers.service";
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  NotFoundException,
  Query,
  ForbiddenException,
} from "@nestjs/common";
import { Roles } from "decorators/roles.decorator";
import { Role } from "entities/roles.entities";
import { JwtPayload } from "entities/jwt.entities";
import {
  CurrentUser,
  getTeacherId,
  isAdmin,
} from "decorators/currentUser.decorator";
import {
  CreateClassCentreDto,
  CreateClassDto,
  CreateClassStudentDto,
  CreateClassTeacherDto,
  DetailedClassDto,
  UpdateClassDto,
} from "./dto/classes.dto";

@Controller("classes")
export class ClassesController {
  constructor(
    private readonly classesService: ClassesService,
    private readonly studentsService: StudentsService,
    private readonly teachersService: TeachersService,
  ) {}

  @Get()
  @Roles(Role.student, Role.teacher, Role.admin)
  async get(
    @Query("studentId") studentId?: string,
    @Query("teacherId") teacherId?: string,
  ): Promise<DetailedClassDto[]> {
    let classes: Class[];
    if (studentId && teacherId)
      classes = await this.classesService.getClassesByStudentAndTeacher(
        studentId,
        teacherId,
      );
    else if (studentId)
      classes = await this.classesService.getClassesByStudent(studentId);
    else if (teacherId)
      classes = await this.classesService.getClassesByTeacher(teacherId);
    else classes = await this.classesService.get();
    return DetailedClassDto.fromDetailedClassEntities(classes);
  }

  @Get(":id")
  @Roles(Role.student, Role.teacher, Role.admin)
  async getById(@Param("id") id: string): Promise<DetailedClassDto> {
    const classEntity = await this.classesService.findOneById(id);
    if (!classEntity) throw new NotFoundException();
    return DetailedClassDto.fromDetailedClassEntity(classEntity);
  }

  @Post()
  @Roles(Role.teacher, Role.admin)
  async create(
    @Body() body: CreateClassDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<Class> {
    // A teacher who creates a class is added to it as one of its teachers
    const creatorTeacherId = isAdmin(user) ? null : getTeacherId(user);
    const classEntity = await this.classesService.create(
      body,
      creatorTeacherId,
    );
    return classEntity;
  }

  /**
   * Admins can manage any class. Teachers can only manage classes they teach.
   */
  private async assertCanManageClass(
    user: JwtPayload,
    classId: string,
  ): Promise<void> {
    if (isAdmin(user)) return;
    const teacherId = getTeacherId(user);
    if (
      !teacherId ||
      !Uuid.test(classId) ||
      !(await this.classesService.isTeacherOfClass(classId, teacherId))
    )
      throw new ForbiddenException(
        "Only this class's teachers or an admin can change this class.",
      );
  }

  @Post(":id/teachers")
  @Roles(Role.teacher, Role.admin)
  async createClassTeacher(
    @Param("id") classId: string,
    @Body() body: CreateClassTeacherDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.assertCanManageClass(user, classId);
    const isUuid = Uuid.test(classId);
    if (!isUuid) throw new NotFoundException();
    const { teacherId, isFormTeacher } = body;
    const classEntity = await this.classesService.findOneById(classId);
    const studentEntity = await this.teachersService.findOneById(teacherId);

    if (!classEntity || !studentEntity) throw new NotFoundException();
    await this.classesService.addTeacherToClass(
      classId,
      teacherId,
      isFormTeacher,
    );
  }

  @Post(":id/students")
  @Roles(Role.teacher, Role.admin)
  async createClassStudent(
    @Param("id") classId: string,
    @Body() body: CreateClassStudentDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.assertCanManageClass(user, classId);
    const isUuid = Uuid.test(classId);
    if (!isUuid) throw new NotFoundException();
    const { studentId } = body;
    const isStudentUuid = Uuid.test(studentId);
    if (!isStudentUuid) throw new NotFoundException();

    const classEntity = await this.classesService.findOneById(classId);
    const studentEntity = await this.studentsService.findOneById(studentId);

    if (!classEntity || !studentEntity) throw new NotFoundException();
    await this.classesService.addStudentToClass(classId, studentId);
  }

  @Put(":id")
  @Roles(Role.teacher, Role.admin)
  async updateByid(
    @Param("id") id: string,
    @Body() body: UpdateClassDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<Class> {
    await this.assertCanManageClass(user, id);
    const entity = await this.classesService.updateById(id, body);
    return entity;
  }

  @Delete(":id")
  @Roles(Role.teacher, Role.admin)
  async deleteById(
    @Param("id") id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<Class> {
    await this.assertCanManageClass(user, id);
    const deletedEntity = await this.classesService.deleteById(id);
    return deletedEntity;
  }

  @Delete(":id/teachers/:teacherId")
  @Roles(Role.teacher, Role.admin)
  async deleteClassTeacher(
    @Param("id") classId: string,
    @Param("teacherId") teacherId: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.assertCanManageClass(user, classId);
    const classIdIsUuid = Uuid.test(classId);
    const teacherIdIsUuid = Uuid.test(teacherId);
    if (!classIdIsUuid || !teacherIdIsUuid) throw new NotFoundException();
    const classEntity = await this.classesService.findOneById(classId);
    const teacher = await this.teachersService.findOneById(teacherId);
    if (!classEntity || !teacher) throw new NotFoundException();
    await this.classesService.removeTeacherFromClass(classId, teacherId);
  }

  @Delete(":id/students/:studentId")
  @Roles(Role.teacher, Role.admin)
  async deleteClassStudent(
    @Param("id") classId: string,
    @Param("studentId") studentId: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.assertCanManageClass(user, classId);
    const classIdIsUuid = Uuid.test(classId);
    const studentIdIsUuid = Uuid.test(studentId);
    if (!classIdIsUuid || !studentIdIsUuid) throw new NotFoundException();
    const classEntity = await this.classesService.findOneById(classId);
    const student = await this.studentsService.findOneById(studentId);
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!classEntity || !student) throw new NotFoundException();
    await this.classesService.removeStudentFromClass(classId, studentId);
  }

  @Get(":id/students")
  @Roles(Role.student, Role.teacher, Role.admin)
  async getClassStudents(@Param("id") classId: string): Promise<StudentDto[]> {
    const students = await this.classesService.getStudentsInClass(classId);
    return StudentDto.fromMany(students);
  }

  @Get(":id/teachers")
  @Roles(Role.student, Role.teacher, Role.admin)
  async getClassTeachers(@Param("id") classId: string): Promise<TeacherDto[]> {
    const teachers = await this.classesService.getTeachersInClass(classId);
    return TeacherDto.fromTeacherUsers(teachers);
  }

  @Post(":id/centre")
  @Roles(Role.teacher, Role.admin)
  async addClassToCentre(
    @Param("id") id: string,
    @Body() classCentreDto: CreateClassCentreDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.assertCanManageClass(user, id);
    const isUuid = Uuid.test(id);
    if (!isUuid) throw new NotFoundException();
    const { centreId } = classCentreDto;
    const isCentreUuid = Uuid.test(centreId);
    if (!isCentreUuid) throw new NotFoundException();

    await this.classesService.addClassToCentre(centreId, id);
  }

  @Delete(":id/centre/:centreId")
  @Roles(Role.teacher, Role.admin)
  async removeClassFromCentre(
    @Param("id") id: string,
    @Param("centreId") centreId: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.assertCanManageClass(user, id);
    const isUuid = Uuid.test(id);
    if (!isUuid) throw new NotFoundException();
    const isCentreUuid = Uuid.test(centreId);
    if (!isCentreUuid) throw new NotFoundException();

    await this.classesService.removeClassFromCentre(centreId, id);
  }
}
