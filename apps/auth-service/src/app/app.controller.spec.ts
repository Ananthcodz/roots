import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './app.controller';
import { AuthService } from './app.service';

<<<<<<< HEAD
describe('AuthController', () => {
=======
describe('AppController', () => {
>>>>>>> 89f0bad (implemented authentication service)
  let app: TestingModule;

  beforeAll(async () => {
    app = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [AuthService],
    }).compile();
  });
});
