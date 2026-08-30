import jwt from 'jsonwebtoken';

export interface TokenPayload {
  userId: string;
  role: 'admin' | 'user' | 'developer';
}

export class JWTService {
  private secret: string;

  constructor(secret: string = process.env.JWT_SECRET || 'super-secret-key') {
    this.secret = secret;
  }

  public generateToken(payload: TokenPayload, expiresIn: string = '24h'): string {
    return jwt.sign(payload, this.secret, { expiresIn });
  }

  public verifyToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, this.secret) as TokenPayload;
    } catch (err) {
      throw new Error('Invalid or expired authentication token');
    }
  }
}
