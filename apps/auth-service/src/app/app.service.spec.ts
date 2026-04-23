import { Test } from '@nestjs/testing';
import { AuthService } from './app.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeAll(async () => {
    const app = await Test.createTestingModule({
      providers: [AuthService],
    }).compile();

    service = app.get<AuthService>(AuthService);
  });

  it('should throw if user not found', async () => {
  await expect(service.getCurrentUser(999)).rejects.toThrow();
});
});
