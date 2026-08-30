import { JWTService, TokenPayload } from '../auth/jwt';
import { User, UserModel } from '../models/User';

export class UserService {
  private jwtService: JWTService;

  constructor() {
    this.jwtService = new JWTService();
  }

  public async authenticate(email: string, passwordHash: string): Promise<{ token: string; user: User }> {
    const user = await UserModel.findByEmail(email);
    if (!user || user.passwordHash !== passwordHash) {
      throw new Error('Invalid email or password credentials');
    }

    const payload: TokenPayload = {
      userId: user.id,
      role: user.role
    };

    const token = this.jwtService.generateToken(payload);
    return { token, user };
  }

  public async register(userData: Omit<User, 'id'>): Promise<User> {
    return await UserModel.create(userData);
  }
}
