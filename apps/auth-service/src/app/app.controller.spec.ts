import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './app.controller';
import { AuthService } from './app.service';

describe('AuthController', () => {
  let app: TestingModule;

  beforeAll(async () => {
    app = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [AuthService],
    }).compile();
  });
});
