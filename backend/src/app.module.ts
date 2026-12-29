import { AdminsModule } from "resources/admins/admins.module";
import { AppController } from "app.controller";
import { AppService } from "app.service";
import * as Joi from "joi";
import { AuthenticationModule } from "resources/authentication/authentication.module";
import { CentresModule } from "resources/centres/centres.module";
import { ClassesModule } from "resources/classes/classes.module";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { DatabaseModule } from "database/database.module";
import { LessonsModule } from "resources/lessons/lessons.module";
import { LessonWordsModule } from "resources/lessonWords/lessonWords.module";
import { MediaModule } from "resources/media/media.module";
import { Module } from "@nestjs/common";
import { StudentsModule } from "resources/students/students.module";
import { TeachersModule } from "resources/teachers/teachers.module";
import { TypeOrmModule, TypeOrmModuleOptions } from "@nestjs/typeorm";
import { UsersModule } from "resources/users/users.module";
import { WordsModule } from "resources/words/words.module";
import { WordAttemptsModule } from "resources/wordAttempts/wordAttempts.module";
import { QuizAttemptsModule } from "resources/quizAttempts/quizAttempts.module";
import { APP_FILTER } from "@nestjs/core";
import { AllExceptionsFilter } from "utils/AllExceptionsFilter";
import { getPgConfig } from "./database/connection";

const ConfigurationModule = ConfigModule.forRoot({
  cache: true,
  isGlobal: true,
  validationSchema: Joi.object({
    DB_HOST: Joi.string().default("sw-db"),
    DB_NAME: Joi.string().default("sw-db"),
    DB_PASSWORD: Joi.string().default("postgres"),
    DB_PORT: Joi.number().default(5432),
    DB_USER: Joi.string().default("postgres"),
    GOOGLE_OAUTH_CLIENT_ID: Joi.string().default(""),
    GOOGLE_OAUTH_CLIENT_SECRET: Joi.string().default(""),
    GOOGLE_OAUTH_FRONTEND_CLIENT_ID: Joi.string().default(""),
    JWT_EXPIRATION_SECONDS: Joi.number().default(300),
    JWT_REFRESH_EXPIRATION_SECONDS: Joi.number().default(3600),
    JWT_SECRET: Joi.string().required(),
    PORT: Joi.number().default(3000),
    NODE_ENV: Joi.string().valid("development", "production").required(),
    S3_ACCESS_KEY: Joi.string().required(),
    S3_KEY_SECRET: Joi.string().required(),
    S3_BUCKET: Joi.string().required(),
    S3_REGION: Joi.string().default("ap-southeast-1"),
    DB_SSL: Joi.boolean().default(false),
    DB_CLIENT: Joi.string().optional(),
    IS_HEROKU: Joi.boolean().default(false),
    DATABASE_URL: Joi.string().allow("").optional(),
  }),
});

@Module({
  imports: [
    AdminsModule,
    AuthenticationModule,
    CentresModule,
    ClassesModule,
    ConfigurationModule,
    TeachersModule,
    StudentsModule,
    UsersModule,
    DatabaseModule,
    WordsModule,
    MediaModule,
    LessonsModule,
    LessonWordsModule,
    WordAttemptsModule,
    QuizAttemptsModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService): TypeOrmModuleOptions => {
        const pg = getPgConfig((key) => configService.get(key));
        return {
          type: "postgres" as const,
          url: pg.connectionString,
          host: pg.host,
          port: pg.port,
          username: pg.user,
          password: pg.password as string | undefined,
          database: pg.database,
          ssl: pg.ssl ? { rejectUnauthorized: false } : false,
          entities: [__dirname + "/entities/**/*.{js,ts}"],
          logging: true,
        };
      },
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
